// Admin-only. GET -> live Proxmox data + customer plans. POST -> invoice the next period of a plan. PUT -> save a plan (see savePlan). DELETE ?vmid= -> remove it.
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { creator } from "@/lib/created-by";
import { loadInfra } from "@/lib/proxmox";
import { z } from "zod";
import { planSchema } from "@/lib/vps-plan";
import { HostingError, billPlan, invoicedAlready, listPlans, plans, redeem, savePlan } from "@/lib/hosting";

export async function GET(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const [infra, saved] = await Promise.allSettled([loadInfra(), listPlans()]);
  if (saved.status === "rejected") return NextResponse.json({ error: "Could not read the plans" }, { status: 503 });
  // The plans and bills are ours, so they stay visible while Proxmox is down.
  if (infra.status === "rejected") return NextResponse.json({ error: infra.reason?.message || "Could not reach Proxmox", plans: saved.value }, { status: 503 });
  return NextResponse.json({ ...infra.value, plans: saved.value });
}

export async function POST(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const body = await request.json().catch(() => null);
  if (!Number.isInteger(body?.vmid) || typeof body?.from !== "string") return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  try {
    return NextResponse.json(await billPlan(body.vmid, body.from, await creator(auth), body.force === true), { status: 201 });
  } catch (e: any) {
    if (e instanceof HostingError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("Hosting invoice failed:", e);
    return NextResponse.json({ error: "The invoice could not be made" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const parsed = planSchema.extend({ was: z.number().int().min(0).default(0) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const { vmid, was, ...plan } = parsed.data;
  const who = auth.decoded as any;
  try {
    // A form left open while the period was invoiced would otherwise move the date back.
    const done = await invoicedAlready(was || vmid, plan.renewsOn);
    if (done) return NextResponse.json({ error: `The period from ${done.from} is already on invoice ${done.invoiceNo}. Next bill date is ${done.to}.` }, { status: 409 });
    const couponPercent = await redeem(was || vmid, plan);
    const id = await savePlan(vmid, was, { ...plan, couponPercent, updatedAt: new Date(), updatedBy: String(who.email ?? who.id ?? "admin") });
    return NextResponse.json({ ok: true, vmid: id });
  } catch (e: any) {
    if (e instanceof HostingError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: e.message || "Could not save" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const vmid = Number(new URL(request.url).searchParams.get("vmid"));
  if (!Number.isInteger(vmid) || vmid <= 0) return NextResponse.json({ error: "Invalid VM id" }, { status: 400 });
  try {
    await (await plans()).deleteOne({ _id: vmid });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Could not remove" }, { status: 500 });
  }
}
