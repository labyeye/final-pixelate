import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import * as svc from "@/lib/services";
import { getDb } from "@/lib/mongodb";
import { requireAuth, requireRole } from "@/lib/require-auth";
import { recordPayment, PaymentError } from "@/lib/payments";
import { tellClient } from "@/lib/wa-text";
import { askFeedback } from "@/lib/client-feedback";

type Ctx = { params: Promise<{ id: string }> };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function load(params: Ctx["params"]) {
  const { id } = await params;
  if (!ObjectId.isValid(id)) return null;
  return (await getDb()).collection("payment_proofs").findOne({ _id: new ObjectId(id) });
}

/** The screenshot itself (staff, or the client it belongs to). */
export async function GET(req: NextRequest, { params }: Ctx) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  const me = auth.decoded as any;
  const p: any = await load(params);
  if (!p || (me.role === "client" && p.clientId !== String(me.clientId))) return bad("Not found", 404);
  return new NextResponse(p.file.buffer ?? p.file, { headers: { "Content-Type": p.mime, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" } });
}

// PATCH { action: "approve", amount? } | { action: "reject", reason }
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const auth = requireRole(req, ["admin", "finance"]);
  if (auth.error) return auth.error;
  const { action, amount, reason } = await req.json().catch(() => ({}));
  if (action !== "approve" && action !== "reject") return bad("action must be approve or reject");
  const p: any = await load(params);
  if (!p) return bad("Not found", 404);
  const col = (await getDb()).collection("payment_proofs");
  const actor = String((auth.decoded as any).id);
  const value = Number(amount || p.amount);
  const status = action === "approve" ? "APPROVED" : "REJECTED";

  // claim first, so two clicks can't record the money twice
  const claim = await col.updateOne({ _id: p._id, status: "PENDING" }, { $set: { status, reviewedBy: actor, reviewedAt: new Date(), ...(action === "reject" ? { reason: String(reason || "") } : { amount: value }) } });
  if (!claim.modifiedCount) return bad("Already checked", 409);

  let message: string;
  if (action === "approve") {
    try {
      await recordPayment({ invoiceId: p.invoiceId, amount: value, mode: "UPI", remarks: p.reference || "Screenshot verified" }, actor);
    } catch (e: any) {
      await col.updateOne({ _id: p._id }, { $set: { status: "PENDING" } });
      return bad(e.message, e instanceof PaymentError ? e.status : 500);
    }
    message = `Payment received ✅\n\nWe have verified your payment of Rs.${value.toLocaleString("en-IN")} for invoice ${p.invoiceNo}. Thank you!\n\n— Pixelate Nest`;
  } else {
    message = `We could not verify your payment for invoice ${p.invoiceNo}.${reason ? `\nReason: ${reason}` : ""}\n\nPlease upload the screenshot again.\n\n— Pixelate Nest`;
  }
  const notified = await tellClient(
    p.clientId,
    message,
    action === "approve" ? "payment_verified" : "payment_rejected",
    action === "approve" ? [value.toLocaleString("en-IN"), p.invoiceNo] : [p.invoiceNo],
  ).catch(() => false);
  if (action === "approve")
    await askFeedback({ kind: "payment", refId: String(p.invoiceId), about: `our work so far (invoice ${p.invoiceNo})`, clientId: String(p.clientId || "") });
  return NextResponse.json({ ok: true, status, notified });
}
