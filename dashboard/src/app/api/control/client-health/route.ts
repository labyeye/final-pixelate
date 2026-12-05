import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "account_manager", "sales", "staff"]);
  if (auth.error) return auth.error;
  const clientId = new URL(request.url).searchParams.get("clientId");
  const clients = await svc.getCollection("clients");
  const projects = await svc.getCollection("projects");
  const invoices = await svc.getCollection("invoices");
  const tickets = await svc.getCollection("supportTickets");
  const now = new Date();
  let rows;
  if (clientId) {
    const all = await clients.find({}).toArray();
    rows = all.filter((client: any) => String(client._id) === clientId || String(client.id) === clientId);
  } else {
    rows = await clients.find({}).toArray();
  }
  const result = [];
  for (const client of rows) {
    const id = String(client._id);
    const [projectRows, invoiceRows, ticketRows] = await Promise.all([
      projects.find({ clientId: { $in: [id, client._id] } }).toArray(),
      invoices.find({ clientId: { $in: [id, client._id] } }).toArray(),
      tickets.find({ clientId: { $in: [id, client._id] } }).toArray(),
    ]);
    let score = 100;
    const overdueBalance = invoiceRows.reduce((sum: number, invoice: any) => {
      if (!invoice.dueDate || !["PAID", "CANCELLED", "CANCELED"].includes(String(invoice.status).toUpperCase())) {
        if (invoice.dueDate && new Date(invoice.dueDate) < now) {
          return sum + Math.max(0, Number(invoice.amount || 0) - Number(invoice.paidAmount || 0));
        }
      }
      return sum;
    }, 0);
    const redProjects = projectRows.filter((project: any) => String(project.health).toLowerCase() === "red").length;
    const openTickets = ticketRows.filter((ticket: any) => !["resolved", "closed", "completed"].includes(String(ticket.status).toLowerCase())).length;
    if (overdueBalance > 0) score -= 35;
    if (redProjects > 0) score -= 25;
    if (openTickets > 3) score -= 20;
    else if (openTickets > 0) score -= 10;
    const health = score >= 80 ? "green" : score >= 50 ? "amber" : "red";
    result.push({ id, name: client.name || client.brandName || client.legalName, score, health, overdueBalance, redProjects, openTickets });
  }
  return NextResponse.json(result.sort((a, b) => a.score - b.score));
}
