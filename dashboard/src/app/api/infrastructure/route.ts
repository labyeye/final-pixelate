// Admin-only. GET -> live Proxmox data + customer plans. PUT -> save the plan of one VM. DELETE ?vmid= -> remove it.
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { getDb } from "@/lib/mongodb";
import { loadInfra } from "@/lib/proxmox";
import { planSchema, type VpsPlan } from "@/lib/vps-plan";

// The VM id is the _id, so a VM can never hold two plans.
const plans = async () => (await getDb()).collection<Omit<VpsPlan, "vmid"> & { _id: number; updatedAt: Date; updatedBy: string }>("vps_subscriptions");

export async function GET(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const [infra, saved] = await Promise.all([loadInfra(), plans().then((c) => c.find().toArray())]);
    return NextResponse.json({ ...infra, plans: saved.map(({ _id, ...p }) => ({ vmid: _id, ...p })) });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Could not reach Proxmox" }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const parsed = planSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const { vmid, ...plan } = parsed.data;
  const who = auth.decoded as any;
  try {
    await (await plans()).updateOne({ _id: vmid }, { $set: { ...plan, updatedAt: new Date(), updatedBy: String(who.email ?? who.id ?? "admin") } }, { upsert: true });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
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
