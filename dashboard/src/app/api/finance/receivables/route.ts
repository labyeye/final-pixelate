import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "finance", "account_manager"]);
  if (auth.error) return auth.error;
  const invoices = await svc.getCollection("invoices");
  const now = new Date();
  const rows = await invoices.find({
    status: { $nin: ["PAID", "CANCELLED", "CANCELED"] },
  }).sort({ dueDate: 1 }).toArray();
  const ageing = { current: 0, overdue1_30: 0, overdue31_60: 0, overdue61_90: 0, overdue90Plus: 0 };
  let total = 0;
  const items = rows.map((invoice: any) => {
    const totalAmount = Number(invoice.amount || 0);
    const paid = Number(invoice.paidAmount || 0);
    const credit = Number(invoice.creditNoteAmount || 0);
    const balance = Math.max(0, totalAmount - paid - credit);
    total += balance;
    let daysPastDue = 0;
    if (invoice.dueDate) {
      const due = new Date(invoice.dueDate);
      daysPastDue = Math.max(0, Math.floor((now.getTime() - due.getTime()) / 86400000));
    }
    if (daysPastDue === 0) ageing.current += balance;
    else if (daysPastDue <= 30) ageing.overdue1_30 += balance;
    else if (daysPastDue <= 60) ageing.overdue31_60 += balance;
    else if (daysPastDue <= 90) ageing.overdue61_90 += balance;
    else ageing.overdue90Plus += balance;
    return {
      id: String(invoice._id),
      invoiceNo: invoice.invoiceNo || invoice.id,
      clientId: invoice.clientId || null,
      balance,
      dueDate: invoice.dueDate || null,
      daysPastDue,
      status: invoice.status,
    };
  });
  const monthAgo = new Date(now.getTime() - 30 * 86400000);
  const payments = await svc.getCollection("payments");
  const recentPayments = await payments.find({
    receivedAt: { $gte: monthAgo },
  }).toArray();
  const periodRevenue = recentPayments.reduce((sum: number, payment: any) => sum + Number(payment.amount || 0), 0);
  const dso = periodRevenue > 0 ? Math.round((total / periodRevenue) * 30) : 0;
  return NextResponse.json({ totalReceivable: total, ageing, dsoDays: dso, invoices: items });
}
