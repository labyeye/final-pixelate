import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";
import { writeAuditLog } from "@/lib/audit";

const CreditNoteSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.coerce.number().finite().positive(),
  reason: z.string().trim().min(1),
  approvedBy: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "finance"]);
  if (auth.error) return auth.error;
  const parsed = CreditNoteSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid credit note", details: parsed.error.flatten() }, { status: 400 });
  }
  const invoice = await svc.findById("invoices", parsed.data.invoiceId);
  if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  const creditTotal = Number(invoice.creditNoteAmount || 0);
  const balance = Math.max(0, Number(invoice.amount || 0) - Number(invoice.paidAmount || 0) - creditTotal);
  if (parsed.data.amount > balance) {
    return NextResponse.json({ error: "Credit note exceeds invoice balance", balance }, { status: 400 });
  }
  const now = new Date();
  const doc = {
    ...parsed.data,
    invoiceId: String(invoice._id),
    clientId: invoice.clientId ? String(invoice.clientId) : null,
    approvedBy: parsed.data.approvedBy || String((auth.decoded as any).id),
    status: "issued",
    createdBy: String((auth.decoded as any).id),
    createdAt: now,
  };
  const col = await svc.getCollection("credit_notes");
  const result = await col.insertOne(doc);
  const newCreditTotal = creditTotal + parsed.data.amount;
  await svc.getCollection("invoices").then((invoices) =>
    invoices.updateOne(
      { _id: invoice._id },
      { $set: { creditNoteAmount: newCreditTotal, balance: Math.max(0, Number(invoice.amount || 0) - Number(invoice.paidAmount || 0) - newCreditTotal), updatedAt: now } },
    ),
  );
  await writeAuditLog({
    actorId: String((auth.decoded as any).id),
    action: "credit_note",
    entityType: "invoice",
    entityId: String(invoice._id),
    before: { creditNoteAmount: creditTotal },
    after: { creditNoteAmount: newCreditTotal },
  });
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}
