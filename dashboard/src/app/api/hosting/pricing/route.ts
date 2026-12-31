import { NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { writeAuditLog } from "@/lib/audit";
import { getPricing, savePricing } from "@/lib/hosting";
import { pricingSchema } from "@/lib/vps-plan";

export async function GET(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  return NextResponse.json(await getPricing());
}

export async function PUT(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const parsed = pricingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const who = auth.decoded as any;
  await savePricing(parsed.data);
  await writeAuditLog({ actorId: String(who.id ?? ""), action: "update", entityType: "vps_pricing", entityId: "current", after: parsed.data });
  return NextResponse.json(parsed.data);
}
