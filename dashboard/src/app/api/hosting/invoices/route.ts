// Admin-only. GET ?vmid= -> the customer's hosting invoices; without vmid, invoiced customers who have no plan. POST -> count one on the plan instead of making a new one.
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/require-auth";
import { writeAuditLog } from "@/lib/audit";
import { HostingError, hostingInvoices, invoicedWithoutPlan, linkInvoice, plans } from "@/lib/hosting";

const body = z.object({ vmid: z.number().int().positive(), invoiceId: z.string().min(1).max(50), from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => !Number.isNaN(Date.parse(d))) });

export async function GET(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const param = new URL(request.url).searchParams.get("vmid");
  if (param === null) return NextResponse.json(await invoicedWithoutPlan());
  const vmid = Number(param);
  const plan = Number.isInteger(vmid) ? await (await plans()).findOne({ _id: vmid }) : null;
  return plan ? NextResponse.json(await hostingInvoices(plan.clientId)) : NextResponse.json({ error: "This plan was not found" }, { status: 404 });
}

export async function POST(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose the date the period started" }, { status: 400 });
  const { vmid, invoiceId, from } = parsed.data;
  try {
    const bill = await linkInvoice(vmid, invoiceId, from);
    await writeAuditLog({ actorId: String((auth.decoded as any).id ?? ""), action: "update", entityType: "hosting_invoice", entityId: invoiceId, after: { vmid, ...bill } });
    return NextResponse.json(bill);
  } catch (e: any) {
    if (e instanceof HostingError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("Linking a hosting invoice failed:", e);
    return NextResponse.json({ error: "The invoice could not be linked" }, { status: 500 });
  }
}
