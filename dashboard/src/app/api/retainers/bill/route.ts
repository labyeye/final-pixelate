import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "finance"]);
  if (auth.error) return auth.error;
  const body = await request.json().catch(() => ({}));
  const now = body.date ? new Date(body.date) : new Date();
  if (Number.isNaN(now.getTime())) {
    return NextResponse.json({ error: "Invalid billing date" }, { status: 400 });
  }
  const retainers = await svc.getCollection("retainers");
  const invoices = await svc.getCollection("invoices");
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const active = await retainers.find({
    status: "active",
    billingDay: now.getDate(),
  }).toArray();
  const created: any[] = [];
  for (const retainer of active) {
    if (retainer.endDate && new Date(retainer.endDate) < now) continue;
    if (new Date(retainer.startDate) > now) continue;
    const existing = await invoices.findOne({
      retainerId: String(retainer._id),
      billingPeriod: monthKey,
    });
    if (existing) continue;
    const invoice = await svc.createInvoice({
      clientId: retainer.clientId,
      retainerId: String(retainer._id),
      billingPeriod: monthKey,
      title: `Retainer Billing - ${monthKey}`,
      amount: Number(retainer.monthlyFee || 0),
      status: "PENDING",
      issueDate: now,
      dueDate: new Date(now.getFullYear(), now.getMonth(), Math.min(30, now.getDate() + 7)),
      createdBy: String((auth.decoded as any).id),
    });
    await retainers.updateOne(
      { _id: retainer._id },
      { $set: { lastBilledAt: now, updatedBy: String((auth.decoded as any).id), updatedAt: now } },
    );
    created.push(invoice);
  }
  return NextResponse.json({ month: monthKey, createdCount: created.length, invoices: created });
}
