import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { verifyToken } from "@/lib/auth";
import { clientInfo } from "@/lib/security";

// Sign-ins and client signatures have their own records; the rest is machine traffic, not a person editing data.
const SKIP = /^\/api\/(auth|telemetry|whatsapp-webhook|cron|ai|db-manager|card-history|sign|join|exit)(\/|$)/;
const SECRET = /pass|token|secret|otp|api_?key|credential|^(code|pin)$/i;

/** Drops secrets and shortens blobs (photos are base64) so the log stays small and safe. */
export function redact(value: any, depth = 0): any {
  if (typeof value === "string") return value.length > 300 ? `${value.slice(0, 80)}… (${value.length} chars)` : value;
  if (!value || typeof value !== "object") return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value.toHexString === "function") return value.toHexString();
  if (depth > 3) return "…";
  if (Array.isArray(value)) return value.slice(0, 50).map((v) => redact(v, depth + 1));
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, SECRET.test(k) ? "[hidden]" : redact(v, depth + 1)]));
}

export async function recordChange(request: Request) {
  const { method } = request;
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) return;
  const url = new URL(request.url);
  if (SKIP.test(url.pathname)) return;

  try {
    const db = await getDb();
    const parts = url.pathname.split("/").slice(2);
    const entity = parts[0] || "api";
    const recordId = parts.find((p) => p.length === 24 && ObjectId.isValid(p)) || url.searchParams.get("id") || "";
    const isId = recordId.length === 24 && ObjectId.isValid(recordId);

    const token = (request.headers.get("authorization") || "").replace("Bearer ", "");
    const who: any = token ? verifyToken(token) : null;
    const userId = String(who?.id || "");
    const user: any =
      userId.length === 24 && ObjectId.isValid(userId)
        ? await db.collection("users").findOne({ _id: new ObjectId(userId) }, { projection: { name: 1, email: 1 } })
        : null;

    let body: any = null;
    if ((request.headers.get("content-type") || "").includes("application/json")) body = await request.clone().json().catch(() => null);
    if (body?.preview === true && /^\/api\/(send-|quotations\/[^/]+\/welcome-letter$)/.test(url.pathname)) return; // only reads the message text

    const before: any = isId ? await db.collection(entity.replace(/-/g, "_")).findOne({ _id: new ObjectId(recordId) }) : null;

    // for an edit keep only the fields that really changed: old value -> new value
    const changes =
      before && body && method !== "DELETE"
        ? Object.keys(body)
            .filter((k) => k !== "_id" && JSON.stringify(redact(before[k]) ?? null) !== JSON.stringify(redact(body[k]) ?? null))
            .map((k) => ({
              field: k,
              from: SECRET.test(k) ? "[hidden]" : redact(before[k]) ?? null,
              to: SECRET.test(k) ? "[hidden]" : redact(body[k]),
            }))
        : [];

    await db.collection("data_changes").insertOne({
      at: new Date(),
      userId,
      userName: user?.name || user?.email || who?.email || "Not signed in",
      role: who?.role || "",
      ...clientInfo(request),
      method,
      path: url.pathname,
      entity,
      recordId,
      label: String(before?.title || before?.name || before?.invoiceNo || body?.title || body?.name || body?.invoiceNo || ""),
      changes,
      data: method === "DELETE" ? redact(before) : before ? null : redact(body),
    });
  } catch (e) {
    // logging must never stop the actual request
    console.error("[change-log]", e);
  }
}
