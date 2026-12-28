import { NextRequest, NextResponse } from "next/server";
import { runTaskAlerts } from "@/lib/task-alerts";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Run every 5 minutes from an external scheduler: GET this URL with ?secret=CRON_SECRET (or header x-cron-secret).
export async function GET(request: NextRequest) {
  const secret = request.headers.get("x-cron-secret") || request.nextUrl.searchParams.get("secret");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json({ success: true, ...(await runTaskAlerts()) });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
