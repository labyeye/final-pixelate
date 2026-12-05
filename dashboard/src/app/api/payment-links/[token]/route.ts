import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";

type Context = { params: Promise<{ token: string }> };

export async function GET(_request: NextRequest, { params }: Context) {
  const { token } = await params;
  const links = await svc.getCollection("payment_links");
  const link = await links.findOne({ token, revokedAt: { $exists: false } });
  if (!link) return NextResponse.json({ error: "Payment link not found" }, { status: 404 });
  if (new Date(link.expiresAt) < new Date()) {
    return NextResponse.json({ error: "Payment link has expired" }, { status: 410 });
  }
  const invoice = await svc.findById("invoices", link.invoiceId);
  if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  return NextResponse.json({
    invoiceId: link.invoiceId,
    invoiceNo: invoice.invoiceNo || invoice.id,
    title: invoice.title || "Invoice",
    amount: Number(invoice.amount || 0),
    paidAmount: Number(invoice.paidAmount || 0),
    balance: Math.max(0, Number(invoice.amount || 0) - Number(invoice.paidAmount || 0) - Number(invoice.creditNoteAmount || 0)),
    status: invoice.status,
    dueDate: invoice.dueDate || null,
  });
}
