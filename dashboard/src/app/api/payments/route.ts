import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";
import { syncClientSubscription } from "@/lib/product-sync";
import { requireRole } from "@/lib/require-auth";
import { z } from "zod";
import { writeAuditLog } from "@/lib/audit";

const PaymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.coerce.number().finite().positive(),
  date: z.union([z.string(), z.date()]).optional(),
  mode: z.string().optional(),
  remarks: z.string().optional(),
}).passthrough();

export async function POST(req: NextRequest) {
  const auth = requireRole(req, ["admin", "finance"]);
  if (auth.error) return auth.error;
  try {
    const parsed = PaymentSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const { invoiceId, amount, date, mode, remarks } = parsed.data;

    const invoice = await svc.findById("invoices", invoiceId);

    if (!invoice) {
      return NextResponse.json(
        {
          error: "Invoice not found in database",
          searchedId: invoiceId,
          help: "The API route exists, but this specific invoice record was not found.",
        },
        { status: 404 },
      );
    }

    const currentPaid = Number(invoice.paidAmount || 0);
    const totalAmount = Number(invoice.amount || 0) + Number(invoice.tax || 0);
    const due = Math.max(0, totalAmount - currentPaid);
    if (amount > due) {
      return NextResponse.json(
        { error: "Payment exceeds invoice balance", balance: due },
        { status: 400 },
      );
    }
    const newPaid = currentPaid + amount;

    let newStatus = invoice.status;
    if (newPaid >= totalAmount) {
      newStatus = "PAID";
    } else if (newPaid > 0) {
      newStatus = "PARTIAL";
    }

    const invoicesCol = await svc.getCollection("invoices");
    await invoicesCol.updateOne(
      { _id: invoice._id },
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
    const paymentsCol = await svc.getCollection("payments");
    await paymentsCol.insertOne({
      invoiceId: String(invoice._id),
      clientId: invoice.clientId ? String(invoice.clientId) : null,
      amount,
      mode: mode || "OTHER",
      reference: remarks || null,
      receivedAt: date ? new Date(date) : new Date(),
      recordedBy: String((auth.decoded as any).id),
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
      actorId: String((auth.decoded as any).id),
      action: "payment",
      entityType: "invoice",
      entityId: String(invoice._id),
      before: { paidAmount: currentPaid, status: invoice.status },
      after: { paidAmount: newPaid, status: newStatus, amount },
    });

    return NextResponse.json({ success: true, newStatus, newPaid });
  } catch (error: any) {
    console.error("Payment error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process payment" },
      { status: 500 },
    );
  }
}
