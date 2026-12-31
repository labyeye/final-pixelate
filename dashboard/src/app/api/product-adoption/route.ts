import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/require-auth";
import { productConfig, backendRoot } from "@/lib/product-config";
import { WORDS } from "@/lib/product-words";

// These reports read a whole year of records, so an answer is reused: up to 1 minute as it is, up to 10 minutes while
// a fresh one is fetched in the background. Failures are never kept.
const FRESH_MS = 60_000;
const KEEP_MS = 10 * 60_000;
const kept = new Map<string, { at: number; data: any }>();
const running = new Map<string, Promise<any>>();

function read(url: string, secret: string, label: string) {
  const old = running.get(url);
  if (old) return old;
  const job = (async () => {
    const res = await fetch(url, { headers: { "x-api-key": secret }, cache: "no-store" });
    const data = await res.json().catch(() => null);
    if (res.status === 404) throw new Error(`The ${label} backend does not have this report yet. Deploy the latest backend.`);
    if (!res.ok || !data) throw new Error(data?.message ?? `Backend returned ${res.status}`);
    if (data.success !== false) {
      if (kept.size >= 50) kept.delete(kept.keys().next().value!);
      kept.set(url, { at: Date.now(), data });
    }
    return data;
  })().finally(() => running.delete(url));
  running.set(url, job);
  return job;
}

// Every call takes product=hrms|leads|gym|play|care|transport (default hrms).
// GET /api/product-adoption?report=overview   totals and who to contact
// GET /api/product-adoption?report=features&plan=&location=&end=   12 months of accounts and feature use
// GET /api/product-adoption?platform=all|web|app&plan=&location=&company=&end=YYYY-MM-DD
export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const product = searchParams.get("product") ?? "hrms";
  const p = product in WORDS ? productConfig(product) : null;
  if (!p) return NextResponse.json({ success: false, error: "This product has no usage reports" }, { status: 400 });
  if (!p.url || !p.secret)
    return NextResponse.json({ success: false, error: `Not configured: add ${p.envHint} to .env` }, { status: 503 });

  try {
    const qs = new URLSearchParams();
    const report = ["overview", "features"].includes(searchParams.get("report") ?? "") ? `/${searchParams.get("report")}` : "";
    for (const k of ["platform", "plan", "location", "company", "end"]) {
      const v = searchParams.get(k);
      if (v) qs.set(k, v);
    }
    const url = `${backendRoot(p.url)}/api/crm/adoption${report}?${qs}`;
    const old = kept.get(url);
    const age = old ? Date.now() - old.at : Infinity;
    if (old && age < KEEP_MS) {
      if (age > FRESH_MS) read(url, p.secret, p.label).catch((e) => console.error(`Could not refresh the ${p.label} report`, e));
      return NextResponse.json(old.data);
    }
    const data = await read(url, p.secret, p.label);
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message ?? "Failed to load usage" }, { status: 502 });
  }
}
