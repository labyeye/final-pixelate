// Google Calendar + Meet over plain fetch. One company account is connected once from the Meetings page.
import { createHmac, randomUUID, timingSafeEqual } from "crypto";
import { getCollection } from "@/lib/services";
import { seal, unseal } from "@/lib/security";

const SCOPES = "openid email https://www.googleapis.com/auth/calendar.events";
const EVENTS = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
export const TIME_ZONE = "Asia/Kolkata";

export class GoogleError extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

export const googleConfigured = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function originOf(request: Request) {
  const h = request.headers;
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : new URL(request.url).origin;
}
export const redirectUri = (request: Request) =>
  process.env.GOOGLE_REDIRECT_URI || `${originOf(request)}/api/google/callback`;

// The callback arrives without a login header, so the state proves an admin started it (10 minutes).
const sign = (v: string) => createHmac("sha256", "google:" + process.env.JWT_SECRET).update(v).digest("base64url");
export function makeState(userId: string) {
  const v = `${userId}.${Date.now() + 10 * 60_000}`;
  return `${v}.${sign(v)}`;
}
export function readState(state: string): string | null {
  const [userId, expires, mac] = state.split(".");
  if (!userId || !expires || !mac || !process.env.JWT_SECRET) return null;
  const good = Buffer.from(sign(`${userId}.${expires}`));
  const got = Buffer.from(mac);
  return good.length === got.length && timingSafeEqual(good, got) && Number(expires) > Date.now() ? userId : null;
}

export function consentUrl(request: Request, userId: string) {
  return (
    "https://accounts.google.com/o/oauth2/v2/auth?" +
    new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      redirect_uri: redirectUri(request),
      response_type: "code",
      scope: SCOPES,
      access_type: "offline",
      prompt: "consent",
      state: makeState(userId),
    })
  );
}

async function token(params: Record<string, string>) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      ...params,
    }),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new GoogleError(
      data.error === "invalid_grant"
        ? "Google sign-in has expired. Connect the Google account again."
        : data.error_description || data.error || "Google sign-in failed",
      data.error === "invalid_grant" ? 409 : 502,
    );
  }
  return data;
}

const integrations = () => getCollection("integrations");

export async function connection(): Promise<any> {
  return (await integrations()).findOne({ _id: "google" } as any);
}

export async function connect(request: Request, code: string, userId: string) {
  const data = await token({ code, grant_type: "authorization_code", redirect_uri: redirectUri(request) });
  if (!data.refresh_token) throw new GoogleError("Google did not return a refresh token. Try connecting again.");
  if (!String(data.scope || "").includes("calendar.events"))
    throw new GoogleError("Calendar permission was not ticked. Connect again and allow calendar access.");
  let email = "";
  try {
    email = JSON.parse(Buffer.from(String(data.id_token).split(".")[1], "base64url").toString()).email || "";
  } catch {}
  await (await integrations()).updateOne(
    { _id: "google" } as any,
    { $set: { refreshToken: seal(data.refresh_token), email, connectedBy: userId, connectedAt: new Date() } },
    { upsert: true },
  );
}

export async function disconnect() {
  await (await integrations()).deleteOne({ _id: "google" } as any);
}

async function calendar(method: string, path = "", body?: unknown) {
  if (!googleConfigured()) throw new GoogleError("GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are not set.", 503);
  const c = await connection();
  if (!c) throw new GoogleError("Connect a Google account first.", 409);
  const { access_token } = await token({ grant_type: "refresh_token", refresh_token: unseal(c.refreshToken) });
  const res = await fetch(EVENTS + path, {
    method,
    headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (method === "DELETE" && (res.ok || res.status === 404 || res.status === 410)) return null;
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new GoogleError(data?.error?.message || `Google Calendar error ${res.status}`);
  return data;
}

type EventInput = { title: string; agenda: string; startAt: Date; endAt: Date; emails: string[] };

const eventBody = (m: EventInput) => ({
  summary: m.title,
  description: m.agenda,
  start: { dateTime: m.startAt.toISOString(), timeZone: TIME_ZONE },
  end: { dateTime: m.endAt.toISOString(), timeZone: TIME_ZONE },
});

/** Creates the event with a Meet link; Google emails the invite to every attendee. */
export function createEvent(m: EventInput) {
  return calendar("POST", "?conferenceDataVersion=1&sendUpdates=all", {
    ...eventBody(m),
    attendees: m.emails.map((email) => ({ email })),
    conferenceData: { createRequest: { requestId: randomUUID(), conferenceSolutionKey: { type: "hangoutsMeet" } } },
  });
}

export async function updateEvent(eventId: string, m: EventInput) {
  // keep the replies people have already given
  const old = await calendar("GET", `/${eventId}`);
  const byEmail = new Map((old.attendees || []).map((a: any) => [String(a.email).toLowerCase(), a]));
  return calendar("PATCH", `/${eventId}?sendUpdates=all`, {
    ...eventBody(m),
    attendees: m.emails.map((email) => byEmail.get(email) || { email }),
  });
}

export const getEvent = (eventId: string) => calendar("GET", `/${eventId}`);
export const deleteEvent = (eventId: string) => calendar("DELETE", `/${eventId}?sendUpdates=all`);
