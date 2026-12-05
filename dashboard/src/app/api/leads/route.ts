import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";
import { writeAuditLog } from "@/lib/audit";

const LeadSchema = z.object({
  name: z.string().trim().min(1),
  company: z.string().trim().optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().trim().optional(),
  source: z.string().trim().optional(),
  budget: z.coerce.number().finite().nonnegative().optional(),
  serviceInterest: z.array(z.string()).optional(),
  stage: z.string().trim().default("new"),
  score: z.coerce.number().finite().min(0).max(100).optional(),
  ownerId: z.string().optional(),
  nextActionAt: z.union([z.string(), z.date()]).optional(),
  lostReason: z.string().optional(),
}).passthrough();

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "sales", "staff"]);
  if (auth.error) return auth.error;
  const stage = new URL(request.url).searchParams.get("stage");
  const col = await svc.getCollection("leads");
  const query = stage ? { stage } : {};
  const items = await col.find(query).sort({ createdAt: -1 }).toArray();
  return NextResponse.json(items);
}

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "sales", "staff"]);
  if (auth.error) return auth.error;
  const parsed = LeadSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid lead", details: parsed.error.flatten() }, { status: 400 });
  }
  const now = new Date();
  const data = parsed.data;
  const doc = {
    ...data,
    status: data.stage,
    ownerId: data.ownerId || String((auth.decoded as any).id),
    createdBy: String((auth.decoded as any).id),
    updatedBy: String((auth.decoded as any).id),
    createdAt: now,
    updatedAt: now,
  };
  const col = await svc.getCollection("leads");
  const result = await col.insertOne(doc);
  await writeAuditLog({
    actorId: String((auth.decoded as any).id),
    action: "create",
    entityType: "lead",
    entityId: String(result.insertedId),
    after: doc,
  });
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}
