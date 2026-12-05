import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

const DealSchema = z.object({
  leadId: z.string().optional(),
  clientId: z.string().optional(),
  title: z.string().trim().min(1),
  value: z.coerce.number().finite().nonnegative().default(0),
  recurringValue: z.coerce.number().finite().nonnegative().default(0),
  probability: z.coerce.number().finite().min(0).max(100).default(0),
  stage: z.string().trim().default("qualification"),
  expectedCloseDate: z.union([z.string(), z.date()]).optional(),
  ownerId: z.string().optional(),
  quotationIds: z.array(z.string()).optional(),
  lostReason: z.string().optional(),
  competitor: z.string().optional(),
}).passthrough();

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "sales", "staff"]);
  if (auth.error) return auth.error;
  const stage = new URL(request.url).searchParams.get("stage");
  const col = await svc.getCollection("deals");
  const items = await col.find(stage ? { stage } : {}).sort({ createdAt: -1 }).toArray();
  return NextResponse.json(items);
}

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "sales", "staff"]);
  if (auth.error) return auth.error;
  const parsed = DealSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid deal", details: parsed.error.flatten() }, { status: 400 });
  }
  const now = new Date();
  const doc = {
    ...parsed.data,
    ownerId: parsed.data.ownerId || String((auth.decoded as any).id),
    status: parsed.data.stage,
    createdBy: String((auth.decoded as any).id),
    updatedBy: String((auth.decoded as any).id),
    createdAt: now,
    updatedAt: now,
  };
  const col = await svc.getCollection("deals");
  const result = await col.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}
