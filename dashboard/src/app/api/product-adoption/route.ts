import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/require-auth";
import { productConfig, backendRoot } from "@/lib/product-config";

// GET /api/product-adoption?report=overview   totals and who to contact
// GET /api/product-adoption?report=features&plan=&location=&end=   12 months of accounts and feature use
// GET /api/product-adoption?platform=all|web|app&plan=&location=&company=&end=YYYY-MM-DD  (Nest HR only for now)
export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  const p = productConfig("hrms")!;
  if (!p.url || !p.secret)
    return NextResponse.json({ success: false, error: `Not configured: add ${p.envHint} to .env` }, { status: 503 });

  try {
    const { searchParams } = new URL(request.url);
    const qs = new URLSearchParams();
    const report = ["overview", "features"].includes(searchParams.get("report") ?? "") ? `/${searchParams.get("report")}` : "";
    for (const k of ["platform", "plan", "location", "company", "end"]) {
      const v = searchParams.get(k);
      if (v) qs.set(k, v);
    }
    const res = await fetch(`${backendRoot(p.url)}/api/crm/adoption${report}?${qs}`, {
      headers: { "x-api-key": p.secret },
      cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    if (res.status === 404) throw new Error("The Nest HR backend does not have this report yet. Deploy the latest backend.");
    if (!res.ok || !data) throw new Error(data?.message ?? `Backend returned ${res.status}`);
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message ?? "Failed to load usage" }, { status: 502 });
  }
}
