import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/mongodb";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";
import { creator } from "@/lib/created-by";
import { writeAuditLog } from "@/lib/audit";
import { getInvoicePaymentSummary } from "@/lib/invoice-payments";
import { HOUR_PACK_GST, HOUR_PACK_SERVICE, chargedHours, type HourAccount, type HourEntry } from "@/lib/hour-packs";

// One document per client: the balance and its ledger change in a single atomic update, so they cannot drift apart.
const accounts = async () => (await getDb()).collection<HourAccount>("hour_accounts");

// Quarter hours only, which floating point adds up exactly.
const hours = z.coerce.number().positive().max(1000).multipleOf(0.25);
const base = { requestId: z.string().uuid(), clientId: z.string().min(1) };
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const Body = z.discriminatedUnion("type", [
  z.object({ type: z.literal("pack"), ...base, hours, price: z.coerce.number().positive().max(10_000_000), dueDate: day }),
  z.object({ type: z.literal("work"), ...base, note: z.string().trim().min(1).max(500), committed: hours, actual: hours, date: day }),
]);

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const isCancelled = (status: unknown) => ["CANCELLED", "CANCELED"].includes(String(status).toUpperCase());

function invoiceStatus(invoice: any) {
  if (!invoice) return "DELETED";
  if (isCancelled(invoice.status)) return "CANCELLED";
  const { paid, due } = getInvoicePaymentSummary(invoice);
  return due <= 0 ? "PAID" : paid > 0 ? "PARTIAL" : "DUE";
}

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "finance", "client"]);
  if (auth.error) return auth.error;
  const me = auth.decoded as any;
  const isClient = String(me.role).toLowerCase() === "client";
  if (isClient && !me.clientId) return fail("Client account is not linked", 403);

  const rows = await (await accounts()).find(isClient ? { _id: String(me.clientId) } : {}).sort({ clientName: 1 }).toArray();
  const invoices = await svc.findManyByIds("invoices", rows.flatMap((r) => r.entries.map((e) => e.invoiceId || "")));
  return NextResponse.json(
    rows.map((r) => ({
      ...r,
      entries: r.entries
        .map((e) => (e.invoiceId ? { ...e, invoiceStatus: invoiceStatus(invoices.get(e.invoiceId)) } : e))
        .reverse(),
    })),
  );
}

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "finance"]);
  if (auth.error) return auth.error;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message || "Invalid request", 400);
  const body = parsed.data;
  const actorId = String((auth.decoded as any).id);

  const client: any = await svc.findById("clients", body.clientId);
  if (!client) return fail("Client not found", 404);
  const clientId = String(client._id);
  const col = await accounts();
  // The same request sent twice (double click, retry) must not count twice.
  if (await col.findOne({ _id: clientId, "entries.id": body.requestId })) return fail("This was already saved", 409);

  if (body.type === "work") {
    const charged = chargedHours(body.committed, body.actual);
    const entry: HourEntry = {
      id: body.requestId, type: "work", hours: charged, note: body.note, date: body.date, committed: body.committed, actual: body.actual,
    };
    const res = await col.updateOne(
      { _id: clientId, balance: { $gte: charged }, "entries.id": { $ne: entry.id } },
      { $inc: { balance: -charged }, $push: { entries: entry } },
    );
    if (!res.modifiedCount) {
      const now = await col.findOne({ _id: clientId });
      return fail(`Only ${now?.balance ?? 0} hours left. Allot a new pack first.`, 409);
    }
    await writeAuditLog({ actorId, action: "create", entityType: "hour_work", entityId: entry.id, after: { clientId, ...entry } });
    return NextResponse.json({ entry }, { status: 201 });
  }

  const title = `${HOUR_PACK_SERVICE.name} - ${body.hours} Hours Pack`;
  const entry: HourEntry = {
    id: body.requestId, type: "pack", hours: body.hours, note: `${body.hours} Hours Pack`, date: new Date().toISOString(), price: body.price,
  };
  // Credit first: this write is what stops a second copy of the request from making a second invoice.
  try {
    await col.updateOne(
      { _id: clientId, "entries.id": { $ne: entry.id } },
      { $inc: { balance: body.hours }, $push: { entries: entry }, $set: { clientName: String(client.name || "") } },
      { upsert: true },
    );
  } catch (error: any) {
    if (error?.code === 11000) return fail("This was already saved", 409);
    throw error;
  }

  let invoice: any;
  try {
    invoice = await svc.createInvoice({
      clientId,
      clientName: client.name || "",
      clientAddress: client.address || "",
      clientCity: client.city || "",
      clientState: client.state || "",
      clientPin: client.pin || "",
      clientGst: client.gst || client.gstin || client.gstNumber || "",
      title,
      lineItems: [{ description: title, hsnCode: HOUR_PACK_SERVICE.hsnCode, quantity: 1, price: body.price, unit: "Pack", discount: 0, amount: body.price }],
      amount: body.price,
      discount: 0,
      hsnCode: HOUR_PACK_SERVICE.hsnCode,
      applyGst: true,
      gstPercent: HOUR_PACK_GST,
      tax: Math.round(body.price * HOUR_PACK_GST) / 100,
      status: "DUE",
      issueDate: new Date(),
      dueDate: body.dueDate,
      hourPackId: entry.id,
      ...(await creator(auth)),
    });
  } catch (error) {
    console.error("Hour pack invoice failed:", error);
    await col.updateOne({ _id: clientId, "entries.id": entry.id }, { $inc: { balance: -body.hours }, $pull: { entries: { id: entry.id } } });
    return fail("The invoice could not be made, so no hours were added", 500);
  }

  const link = { invoiceId: String(invoice._id), invoiceNo: String(invoice.invoiceNo) };
  await col.updateOne({ _id: clientId, "entries.id": entry.id }, { $set: { "entries.$.invoiceId": link.invoiceId, "entries.$.invoiceNo": link.invoiceNo } });
  await writeAuditLog({ actorId, action: "create", entityType: "hour_pack", entityId: entry.id, after: { clientId, ...entry, ...link } });
  return NextResponse.json({ entry: { ...entry, ...link } }, { status: 201 });
}

/** Undo one entry. Work gives its hours back; a pack also cancels its unpaid invoice. */
export async function DELETE(request: NextRequest) {
  const auth = requireRole(request, ["admin", "finance"]);
  if (auth.error) return auth.error;
  const sp = new URL(request.url).searchParams;
  const clientId = sp.get("clientId") || "";
  const entryId = sp.get("entryId") || "";
  const col = await accounts();
  const entry = (await col.findOne({ _id: clientId }))?.entries.find((e) => e.id === entryId);
  if (!entry) return fail("Entry not found", 404);

  const isPack = entry.type === "pack";
  const invoice: any = isPack && entry.invoiceId ? await svc.findById("invoices", entry.invoiceId) : null;
  if (invoice && !isCancelled(invoice.status) && getInvoicePaymentSummary(invoice).paid > 0) {
    return fail(`Invoice ${entry.invoiceNo} already has a payment, so this pack cannot be removed`, 409);
  }
  const res = await col.updateOne(
    { _id: clientId, "entries.id": entryId, ...(isPack ? { balance: { $gte: entry.hours } } : {}) },
    { $inc: { balance: isPack ? -entry.hours : entry.hours }, $pull: { entries: { id: entryId } } },
  );
  if (!res.modifiedCount) return fail("Hours from this pack are already used. Remove that work first.", 409);
  if (invoice) await svc.updateById("invoices", String(invoice._id), { status: "CANCELLED", updatedAt: new Date() });
  await writeAuditLog({ actorId: String((auth.decoded as any).id), action: "delete", entityType: `hour_${entry.type}`, entityId: entryId, before: { clientId, ...entry } });
  return NextResponse.json({ success: true });
}
