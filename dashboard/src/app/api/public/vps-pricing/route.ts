import { NextResponse } from "next/server";
import { getPricing } from "@/lib/hosting";

export const dynamic = "force-dynamic";

/** For the website's pricing page. Never the coupons. CORS and caching are set in proxy.ts. */
export async function GET() {
  const { banner, plans } = await getPricing();
  return NextResponse.json({ banner, plans });
}
