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
  const all = await clients.find({}, { projection: { id: 1, name: 1, brandName: 1, legalName: 1 } }).toArray();
  const rows = clientId
    ? all.filter((client: any) => String(client._id) === clientId || String(client.id) === clientId)
    : all;

  // One query per collection for every client, then grouped here (not three queries per client).
  const byClient = { clientId: { $in: rows.flatMap((client: any) => [String(client._id), client._id]) } };
  const [allProjects, allInvoices, allTickets] = await Promise.all([
    projects.find(byClient, { projection: { clientId: 1, health: 1 } }).toArray(),
    invoices.find(byClient, { projection: { clientId: 1, dueDate: 1, status: 1, amount: 1, paidAmount: 1 } }).toArray(),
    tickets.find(byClient, { projection: { clientId: 1, status: 1 } }).toArray(),
  ]);
  const group = (docs: any[]) => {
    const map = new Map<string, any[]>();
    for (const doc of docs) {
      const key = String(doc.clientId);
      const list = map.get(key);
      if (list) list.push(doc);
      else map.set(key, [doc]);
    }
    return map;
  };
  const projectsOf = group(allProjects);
  const invoicesOf = group(allInvoices);
  const ticketsOf = group(allTickets);

  const result = [];
  for (const client of rows) {
    const id = String(client._id);
    const projectRows = projectsOf.get(id) ?? [];
    const invoiceRows = invoicesOf.get(id) ?? [];
    const ticketRows = ticketsOf.get(id) ?? [];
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
