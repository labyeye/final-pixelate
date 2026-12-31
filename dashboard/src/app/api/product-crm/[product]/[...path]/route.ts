import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { productConfig, backendRoot } from "@/lib/product-config";

// Proxy to <product backend>/api/crm/*: plan invoices, WhatsApp-credit bills and offer codes. Only these calls pass.
const ID = "[a-f0-9]{24}";
const ALLOWED = new RegExp(`^(GET (invoices|credit-bills|credit-bills/${ID}/html|offers)|POST offers|(PATCH|DELETE) offers/${ID})$`);

async function proxy(request: NextRequest, { params }: { params: Promise<{ product: string; path: string[] }> }) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const { product, path: parts } = await params;
  const path = parts.join("/");
  const p = productConfig(product);
  if (!p || !ALLOWED.test(`${request.method} ${path}`)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!p.url || !p.secret) return NextResponse.json({ error: `Not configured: add ${p.envHint} to .env` }, { status: 503 });
  try {
    const status = new URL(request.url).searchParams.get("status");
    const res = await fetch(`${backendRoot(p.url)}/api/crm/${path}${status ? `?status=${encodeURIComponent(status)}` : ""}`, {
      method: request.method,
      headers: { "x-api-key": p.secret, "Content-Type": "application/json" },
      body: ["POST", "PATCH"].includes(request.method) ? await request.text() : undefined,
      cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data)
      return NextResponse.json({ error: data?.errors?.[0]?.message ?? data?.message ?? `${p.label} returned ${res.status} (is its latest backend deployed?)` }, { status: res.status >= 400 ? res.status : 502 });
    return NextResponse.json(data, { status: res.status });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Request failed" }, { status: 502 });
  }
}

export { proxy as GET, proxy as POST, proxy as PATCH, proxy as DELETE };
