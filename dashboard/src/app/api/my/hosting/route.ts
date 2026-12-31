import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { listPlans } from "@/lib/hosting";
import { loadInfra } from "@/lib/proxmox";
import { hasServer, payState, planUsage } from "@/lib/vps-plan";

/** A client's own hosting. No internal notes, server ids or what was given above the plan. */
export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["client"]);
  if (auth.error) return auth.error;
  const clientId = String((auth.decoded as any).clientId || "");
  if (!clientId) return NextResponse.json({ plans: [] });
  try {
    const mine = (await listPlans()).filter((p) => p.clientId === clientId);
    // Live usage is extra: the plan and bills still show when the server cannot be read.
    const guests = mine.some((p) => hasServer(p.vmid)) && process.env.PROXMOX_URL ? await loadInfra().then((d) => d.guests, () => []) : [];
    const plans = mine.map((p) => {
      const g = guests.find((x) => x.vmid === p.vmid && x.name === p.vmName);
      return {
        id: p.vmid, name: p.vmName, plan: p.plan, website: p.website, price: p.price, cycle: p.cycle,
        startedOn: p.startedOn, renewsOn: p.renewsOn, state: payState(p),
        vcpu: p.vcpu, ramGB: p.ramGB, diskGB: p.diskGB, transferGB: p.transferGB,
        usage: g ? planUsage(p, g).rows : [],
        bills: (p.bills ?? []).map(({ from, to, due, invoiceNo, status, total, paid }) => ({ from, to, due, invoiceNo, status, total, paid })),
      };
    });
    return NextResponse.json({ plans }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/my/hosting failed:", error);
    return NextResponse.json({ error: "Your hosting could not be loaded" }, { status: 500 });
  }
}
