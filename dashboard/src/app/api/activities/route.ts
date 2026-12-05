import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

const ActivitySchema = z.object({
  entityType: z.enum(["lead", "deal", "client", "quotation"]),
  entityId: z.string().min(1),
  type: z.enum(["call", "meeting", "note", "whatsapp", "email"]),
  summary: z.string().trim().min(1),
  outcome: z.string().optional(),
  at: z.union([z.string(), z.date()]).optional(),
  followUpAt: z.union([z.string(), z.date()]).optional(),
}).passthrough();

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "sales", "staff"]);
  if (auth.error) return auth.error;
  const { searchParams } = new URL(request.url);
  const entityType = searchParams.get("entityType");
  const entityId = searchParams.get("entityId");
  const query: Record<string, string> = {};
  if (entityType) query.entityType = entityType;
  if (entityId) query.entityId = entityId;
  const col = await svc.getCollection("activities");
  return NextResponse.json(await col.find(query).sort({ at: -1 }).toArray());
}

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "sales", "staff"]);
  if (auth.error) return auth.error;
  const parsed = ActivitySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid activity", details: parsed.error.flatten() }, { status: 400 });
  }
  const now = new Date();
  const doc = {
    ...parsed.data,
    byId: String((auth.decoded as any).id),
    at: parsed.data.at ? new Date(parsed.data.at) : now,
    followUpAt: parsed.data.followUpAt ? new Date(parsed.data.followUpAt) : undefined,
    createdAt: now,
  };
  const col = await svc.getCollection("activities");
  const result = await col.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}
