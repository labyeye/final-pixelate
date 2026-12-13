import { NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { productDb } from "@/lib/account-delete";
import { HEALTH, loadHealth } from "@/lib/product-health";

export async function GET(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const product = new URL(request.url).searchParams.get("product") || "hrms";
  const spec = HEALTH[product];
  if (!spec) return NextResponse.json({ error: "Unknown product" }, { status: 400 });
  try {
    const accounts = await loadHealth(await productDb(product), spec);
    return NextResponse.json({ accounts, recordLabel: spec.records.label, attendance: !!spec.marks });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Could not read the product database" }, { status: 503 });
  }
}
