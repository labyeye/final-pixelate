import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "staff", "support"]);
  if (auth.error) return auth.error;
  const now = new Date();
  const col = await svc.getCollection("supportTickets");
  const tickets = await col.find({ status: { $nin: ["resolved", "closed", "completed"] } }).toArray();
  const breached = tickets.filter((ticket: any) => {
    const firstDue = ticket.firstResponseDueAt ? new Date(ticket.firstResponseDueAt) : null;
    const resolveDue = ticket.resolveDueAt ? new Date(ticket.resolveDueAt) : null;
    return (firstDue && !ticket.firstResponseAt && firstDue < now) || (resolveDue && resolveDue < now);
  });
  const atRisk = tickets.filter((ticket: any) => {
    const due = ticket.resolveDueAt ? new Date(ticket.resolveDueAt) : ticket.firstResponseDueAt ? new Date(ticket.firstResponseDueAt) : null;
    if (!due) return false;
    const hours = (due.getTime() - now.getTime()) / 3600000;
    return hours >= 0 && hours <= 4;
  });
  return NextResponse.json({ open: tickets.length, breached: breached.length, atRisk: atRisk.length, breachedTickets: breached, atRiskTickets: atRisk });
}
