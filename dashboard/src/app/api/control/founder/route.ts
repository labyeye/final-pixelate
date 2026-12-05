import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const now = new Date();
  const monthAgo = new Date(now.getTime() - 30 * 86400000);
  const payments = await svc.getCollection("payments");
  const expenses = await svc.getCollection("expenses");
  const retainers = await svc.getCollection("retainers");
  const deals = await svc.getCollection("deals");
  const invoices = await svc.getCollection("invoices");
  const projects = await svc.getCollection("projects");

  const [paymentRows, expenseRows, retainerRows, dealRows, invoiceRows, projectRows] = await Promise.all([
    payments.find({ receivedAt: { $gte: monthAgo } }).toArray(),
    expenses.find({ createdAt: { $gte: monthAgo } }).toArray(),
    retainers.find({ status: "active" }).toArray(),
    deals.find({}).toArray(),
    invoices.find({ status: { $nin: ["CANCELLED", "CANCELED"] } }).toArray(),
    projects.find({}).toArray(),
  ]);
  const revenue30d = paymentRows.reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0);
  const expenses30d = expenseRows.reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0);
  const receivable = invoiceRows.reduce((sum: number, invoice: any) => {
    if (["PAID"].includes(String(invoice.status).toUpperCase())) return sum;
    return sum + Math.max(0, Number(invoice.amount || 0) - Number(invoice.paidAmount || 0) - Number(invoice.creditNoteAmount || 0));
  }, 0);
  const mrr = retainerRows.reduce((sum: number, retainer: any) => sum + Number(retainer.monthlyFee || 0), 0);
  const won = dealRows.filter((deal: any) => String(deal.stage).toLowerCase() === "won").length;
  const lost = dealRows.filter((deal: any) => String(deal.stage).toLowerCase() === "lost").length;
  const winRate = won + lost > 0 ? (won / (won + lost)) * 100 : 0;
  const clientRevenue: Record<string, number> = {};
  paymentRows.forEach((payment: any) => {
    const clientId = String(payment.clientId || "unknown");
    clientRevenue[clientId] = (clientRevenue[clientId] || 0) + Number(payment.amount || 0);
  });
  const topClientRevenue = Math.max(0, ...Object.values(clientRevenue));
  const clientConcentration = revenue30d > 0 ? (topClientRevenue / revenue30d) * 100 : 0;
  const redProjects = projectRows.filter((project: any) => String(project.health).toLowerCase() === "red").length;
  const cashRunwayMonths = expenses30d > 0 ? revenue30d / expenses30d : 0;
  const dsoDays = revenue30d > 0 ? Math.round((receivable / revenue30d) * 30) : 0;
  const netMargin = revenue30d > 0 ? ((revenue30d - expenses30d) / revenue30d) * 100 : 0;

  return NextResponse.json({
    revenue30d,
    expenses30d,
    netMargin,
    cashRunwayMonths,
    receivable,
    dsoDays,
    mrr,
    winRate,
    clientConcentration,
    redProjects,
    pipelineValue: dealRows
      .filter((deal: any) => !["won", "lost"].includes(String(deal.stage).toLowerCase()))
      .reduce((sum: number, deal: any) => sum + Number(deal.value || 0), 0),
  });
}
