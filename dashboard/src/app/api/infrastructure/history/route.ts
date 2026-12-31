// Admin-only. GET ?vmid= or ?node=, &timeframe= -> graphs from Proxmox; for a VM also our own daily disk readings.
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { TIMEFRAMES, loadHistory, loadNodeHistory, type Timeframe } from "@/lib/proxmox";
import { diskDays } from "@/lib/hosting";

export async function GET(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const params = new URL(request.url).searchParams;
  const timeframe = (params.get("timeframe") || "month") as Timeframe;
  if (!TIMEFRAMES.includes(timeframe)) return NextResponse.json({ error: "Invalid timeframe" }, { status: 400 });
  const node = params.get("node");
  if (node) {
    try {
      const points = await loadNodeHistory(node, timeframe);
      return points ? NextResponse.json({ points }) : NextResponse.json({ error: "No such host" }, { status: 404 });
    } catch (e: any) {
      return NextResponse.json({ error: e.message || "Could not reach Proxmox" }, { status: 503 });
    }
  }
  const vmid = Number(params.get("vmid"));
  if (!Number.isInteger(vmid) || vmid <= 0) return NextResponse.json({ error: "Invalid VM id" }, { status: 400 });
  try {
    const [points, days] = await Promise.all([loadHistory(vmid, timeframe), diskDays().then((c) => c.find({ vmid }).sort({ date: -1 }).limit(180).toArray())]);
    if (!points) return NextResponse.json({ error: "This VM is not on the server" }, { status: 404 });
    return NextResponse.json({ points, disk: days.reverse().map((d) => ({ date: d.date, usedGB: Math.round((d.used / 1024 ** 3) * 10) / 10 })) });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Could not reach Proxmox" }, { status: 503 });
  }
}
