import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

const GoalSchema = z.object({
  period: z.string().min(1),
  ownerId: z.string().min(1),
  metric: z.string().min(1),
  target: z.coerce.number().finite(),
  actual: z.coerce.number().finite().optional(),
});

export async function GET(request: NextRequest) {
  const auth = requireAuthRole(request);
  if (auth.error) return auth.error;
  const period = new URL(request.url).searchParams.get("period");
  const col = await svc.getCollection("goals");
  return NextResponse.json(await col.find(period ? { period } : {}).sort({ createdAt: -1 }).toArray());
}

export async function POST(request: NextRequest) {
  const auth = requireAuthRole(request);
  if (auth.error) return auth.error;
  const parsed = GoalSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid goal", details: parsed.error.flatten() }, { status: 400 });
  const now = new Date();
  const doc = { ...parsed.data, actual: parsed.data.actual ?? 0, createdBy: String((auth.decoded as any).id), createdAt: now, updatedAt: now };
  const col = await svc.getCollection("goals");
  const result = await col.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}

function requireAuthRole(request: NextRequest) {
  return requireRole(request, ["admin", "staff"]);
}
