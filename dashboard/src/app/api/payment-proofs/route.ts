import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import * as svc from "@/lib/services";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/require-auth";

// Payment screenshots are kept in the database, not in public/uploads: they show bank details.
const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX = 5 * 1024 * 1024;
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  const me = auth.decoded as any;
  const q = me.role === "client" ? { clientId: String(me.clientId || "-") } : {};
  const rows = await (await getDb()).collection("payment_proofs").find(q, { projection: { file: 0 } }).sort({ createdAt: -1 }).limit(100).toArray();
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  const me = auth.decoded as any;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const invoiceId = String(form?.get("invoiceId") || "");
  const amount = Number(form?.get("amount"));
  if (!(file instanceof File) || !invoiceId) return bad("Attach the payment screenshot");
  if (!TYPES.includes(file.type) || file.size > MAX) return bad("Upload a JPG, PNG, WEBP or PDF up to 5 MB");
  if (!(amount > 0)) return bad("Enter the amount you paid");

  const invoice: any = await svc.findById("invoices", invoiceId);
  if (!invoice || (me.role === "client" && String(invoice.clientId) !== String(me.clientId))) return bad("Invoice not found", 404);
  const col = (await getDb()).collection("payment_proofs");
  const id = String(invoice._id);
  if (await col.findOne({ invoiceId: id, status: "PENDING" })) return bad("A screenshot for this invoice is already waiting for checking", 409);

  await col.insertOne({
    _id: new ObjectId(),
    invoiceId: id,
    invoiceNo: invoice.invoiceNo || invoice.id || "",
    clientId: String(invoice.clientId || ""),
    clientName: invoice.clientName || "",
    amount,
    reference: String(form?.get("reference") || "").slice(0, 100),
    mime: file.type,
    file: Buffer.from(await file.arrayBuffer()),
    status: "PENDING",
    uploadedBy: String(me.id),
    createdAt: new Date(),
  });
  return NextResponse.json({ ok: true }, { status: 201 });
}
