import * as svc from "@/lib/services";
import { getInvoicePaymentSummary } from "@/lib/invoice-payments";
import { syncClientSubscription } from "@/lib/product-sync";
import { writeAuditLog } from "@/lib/audit";

export class PaymentError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** Add a payment to an invoice: balance + status, payments ledger, subscription sync, audit. */
export async function recordPayment(
  { invoiceId, amount, date, mode, remarks }: { invoiceId: string; amount: number; date?: string | Date; mode?: string; remarks?: string },
  actorId: string,
) {
    const invoice = await svc.findById("invoices", invoiceId);

    if (!invoice) throw new PaymentError("Invoice not found", 404);

    const currentPaid = Number(invoice.paidAmount || 0);
    const totalAmount = getInvoicePaymentSummary(invoice as any).total;
    const due = Math.max(0, totalAmount - currentPaid);
    if (!(amount > 0) || amount > due) throw new PaymentError(`Payment exceeds invoice balance (Rs.${due})`, 400);
    const newPaid = currentPaid + amount;

    let newStatus = invoice.status;
    if (newPaid >= totalAmount) {
      newStatus = "PAID";
    } else if (newPaid > 0) {
      newStatus = "PARTIAL";
    }

    const invoicesCol = await svc.getCollection("invoices");
    const res = await invoicesCol.updateOne(
      // only if nobody else recorded a payment since we read it
      { _id: invoice._id, paidAmount: invoice.paidAmount ?? null } as any,
      {
        $set: {
          paidAmount: newPaid,
          balance: Math.max(0, totalAmount - newPaid),
          status: newStatus,
          updatedAt: new Date(),
        },
        $push: {
          paymentHistory: {
            amount,
            date: date ? new Date(date) : new Date(),
            mode: mode || "OTHER",
            remarks: remarks || "",
          },
        } as any,
      },
    );
    if (!res.modifiedCount) throw new PaymentError("Invoice changed, please try again", 409);
    const paymentsCol = await svc.getCollection("payments");
    await paymentsCol.insertOne({
      invoiceId: String(invoice._id),
      clientId: invoice.clientId ? String(invoice.clientId) : null,
      amount,
      mode: mode || "OTHER",
      reference: remarks || null,
      receivedAt: date ? new Date(date) : new Date(),
      recordedBy: actorId,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    if (newStatus === "PAID" && invoice.clientId) {
      await syncClientSubscription(
        String(invoice.clientId),
        "activate",
        invoice.renewalDate ?? null,
      );
    }

    await writeAuditLog({
      actorId: actorId,
      action: "payment",
      entityType: "invoice",
      entityId: String(invoice._id),
      before: { paidAmount: currentPaid, status: invoice.status },
      after: { paidAmount: newPaid, status: newStatus, amount },
    });

    return { newStatus, newPaid, invoice };
}
