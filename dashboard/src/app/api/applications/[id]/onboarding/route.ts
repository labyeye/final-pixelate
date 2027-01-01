import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import {
  fileResponse, findOnboarding, joinState, JoinError, joinUrl, makeLetter, OfferSchema, reviewDocument, saveOffer, sendJoinLink,
} from "@/lib/application-onboarding";

// Salaries, ID proofs and bank papers: admins only.
type Ctx = { params: Promise<{ id: string }> };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function view(id: string, extra = {}) {
  const r = await findOnboarding(id);
  if (!r) return NextResponse.json({ onboarding: null });
  return NextResponse.json({
    onboarding: { ...(await joinState(r)), asked: r.docs, url: joinUrl(r), email: r.email, sentAt: r.sentAt ?? null, declineReason: r.declineReason ?? "", linkExpired: r.expiresAt < new Date() },
    ...extra,
  });
}

function failed(e: unknown) {
  if (e instanceof JoinError) return bad(e.message, e.status);
  console.error("[onboarding]", e);
  return bad("Something went wrong. Please try again.", 500);
}

export async function GET(request: NextRequest, { params }: Ctx) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  try {
    return await view((await params).id);
  } catch (e) {
    return failed(e);
  }
}

// POST { offer, docs } saves and mails | { offer, docs, preview: true } -> PDF | { resend: true }
export async function POST(request: NextRequest, { params }: Ctx) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = (await request.json().catch(() => null)) ?? {};
    let record = await findOnboarding(id);
    if (!body.resend) {
      const parsed = OfferSchema.safeParse(body);
      if (!parsed.success) return bad(`Please check: ${parsed.error.issues[0]?.path.at(-1) ?? "form"}`);
      if (body.preview) {
        const today = new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);
        return fileResponse(await makeLetter({ offer: parsed.data.offer, refNo: record?.refNo ?? "KTSLLP/OFFER/DRAFT", date: today }, "offer"), "inline");
      }
      record = await saveOffer(id, parsed.data);
    }
    if (!record) return bad("Create the offer first.", 404);
    try {
      await sendJoinLink(record);
    } catch (e: any) {
      if (e instanceof JoinError) throw e;
      // the offer is saved and its link works, so HR can still send it by hand
      console.error("[onboarding] mail failed:", e.message);
      return await view(id, { mailError: `The email was not sent: ${e.message}` });
    }
    return await view(id);
  } catch (e) {
    return failed(e);
  }
}

// PATCH { key, action: "approve" } | { key, action: "reject", reason }
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const { key, action, reason } = (await request.json().catch(() => null)) ?? {};
    if (action !== "approve" && action !== "reject") return bad("action must be approve or reject");
    const why = String(reason ?? "").trim().slice(0, 300);
    if (action === "reject" && !why) return bad("Please write what is wrong with the document.");
    const record = await findOnboarding(id);
    if (!record) return bad("Not found", 404);
    try {
      await reviewDocument(record, String(key), action === "approve", why);
    } catch (e: any) {
      if (e instanceof JoinError) throw e;
      return await view(id, { mailError: `Saved, but the email was not sent: ${e.message}` });
    }
    return await view(id);
  } catch (e) {
    return failed(e);
  }
}
