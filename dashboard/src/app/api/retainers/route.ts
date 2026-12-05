import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

const RetainerSchema = z.object({
  clientId: z.string().min(1),
  serviceIds: z.array(z.string()).default([]),
  monthlyFee: z.coerce.number().finite().nonnegative(),
  includedHours: z.coerce.number().finite().nonnegative().default(0),
  deliverablesPerMonth: z.array(z.string()).default([]),
  billingDay: z.coerce.number().int().min(1).max(28).default(1),
  startDate: z.union([z.string(), z.date()]),
  endDate: z.union([z.string(), z.date()]).optional(),
  status: z.enum(["active", "paused", "ended"]).default("active"),
}).passthrough();

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "finance", "sales", "staff"]);
  if (auth.error) return auth.error;
  const clientId = new URL(request.url).searchParams.get("clientId");
  const col = await svc.getCollection("retainers");
  const items = await col.find(clientId ? { clientId } : {}).sort({ createdAt: -1 }).toArray();
  return NextResponse.json(items);
}

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "finance"]);
  if (auth.error) return auth.error;
  const parsed = RetainerSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid retainer", details: parsed.error.flatten() }, { status: 400 });
  }
  const now = new Date();
  const doc = {
    ...parsed.data,
    startDate: new Date(parsed.data.startDate),
    endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
    createdBy: String((auth.decoded as any).id),
    updatedBy: String((auth.decoded as any).id),
    createdAt: now,
    updatedAt: now,
  };
  const col = await svc.getCollection("retainers");
  const result = await col.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}
