import { NextRequest, NextResponse } from "next/server";
import { getCollection } from "@/lib/services";
import { ObjectId } from "mongodb";
import { requireAuth } from "@/lib/require-auth";
import { requireRole } from "@/lib/require-auth";
import { getInvoicePaymentSummary } from "@/lib/invoice-payments";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireRole(req, ["admin", "finance"]);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(req.url);
    const invoiceId = searchParams.get("invoiceId");
    const paymentIndex = searchParams.get("index");

    if (!invoiceId || paymentIndex === null) {
      return NextResponse.json(
        { error: "Invoice ID and payment index are required" },
        { status: 400 },
      );
    }

    const invoicesCol = await getCollection("invoices");

    let invoice = await invoicesCol.findOne({ _id: invoiceId } as any);
    if (!invoice) {
      try {
        invoice = await invoicesCol.findOne({ _id: new ObjectId(invoiceId) });
      } catch (e) {}
    }

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const paymentHistory = invoice.paymentHistory || [];
    const idx = parseInt(paymentIndex);

    if (idx < 0 || idx >= paymentHistory.length) {
      return NextResponse.json(
        { error: "Invalid payment index" },
        { status: 400 },
      );
    }

    const deletedPayment = paymentHistory[idx];
    const deletedAmount = Number(deletedPayment.amount || 0);

    paymentHistory.splice(idx, 1);

    const newPaidAmount = paymentHistory.reduce(
      (sum: number, p: any) => sum + Number(p.amount || 0),
      0,
    );

    const totalAmount = getInvoicePaymentSummary(invoice as any).total;
    let newStatus = "PENDING";
    if (newPaidAmount >= totalAmount) {
      newStatus = "PAID";
    } else if (newPaidAmount > 0) {
      newStatus = "PARTIAL";
    }

    await invoicesCol.updateOne(
      { _id: invoice._id },
      {
        $set: {
          paymentHistory,
          paidAmount: newPaidAmount,
          status: newStatus,
          updatedAt: new Date().toISOString(),
        },
      },
    );

    return NextResponse.json({
      message: "Payment deleted successfully",
      paidAmount: newPaidAmount,
      status: newStatus,
    });
  } catch (error: any) {
    console.error("Error deleting payment:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete payment" },
      { status: 500 },
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireRole(req, ["admin", "finance"]);
  if (auth.error) return auth.error;
  try {
    const { invoiceId, index, amount, date, mode, remarks } = await req.json();

    if (!invoiceId || index === undefined || !amount) {
      return NextResponse.json(
        { error: "Invoice ID, payment index, and amount are required" },
        { status: 400 },
      );
    }

    const invoicesCol = await getCollection("invoices");

    let invoice = await invoicesCol.findOne({ _id: invoiceId } as any);
    if (!invoice) {
      try {
        invoice = await invoicesCol.findOne({ _id: new ObjectId(invoiceId) });
      } catch (e) {}
    }

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const paymentHistory = invoice.paymentHistory || [];
    const idx = parseInt(index);

    if (idx < 0 || idx >= paymentHistory.length) {
      return NextResponse.json(
        { error: "Invalid payment index" },
        { status: 400 },
      );
    }

    paymentHistory[idx] = {
      amount: Number(amount),
      date: date || paymentHistory[idx].date,
      mode: mode || paymentHistory[idx].mode,
      remarks: remarks || paymentHistory[idx].remarks || "",
    };

    const newPaidAmount = paymentHistory.reduce(
      (sum: number, p: any) => sum + Number(p.amount || 0),
      0,
    );

    const totalAmount = getInvoicePaymentSummary(invoice as any).total;
    if (newPaidAmount > totalAmount) {
      return NextResponse.json(
        { error: "Payment history exceeds invoice balance", balance: Math.max(0, totalAmount) },
        { status: 400 },
      );
    }
    let newStatus = "PENDING";
    if (newPaidAmount >= totalAmount) {
      newStatus = "PAID";
    } else if (newPaidAmount > 0) {
      newStatus = "PARTIAL";
    }

    await invoicesCol.updateOne(
      { _id: invoice._id },
      {
        $set: {
          paymentHistory,
          paidAmount: newPaidAmount,
          status: newStatus,
          updatedAt: new Date().toISOString(),
        },
      },
    );

    return NextResponse.json({
      message: "Payment updated successfully",
      paidAmount: newPaidAmount,
      status: newStatus,
    });
  } catch (error: any) {
    console.error("Error updating payment:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update payment" },
      { status: 500 },
    );
  }
}
