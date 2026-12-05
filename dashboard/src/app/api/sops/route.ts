import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as svc from "@/lib/services";
import { requireRole, requireAuth } from "@/lib/require-auth";

const SopSchema = z.object({
  title: z.string().trim().min(1),
  departmentId: z.string().optional(),
  body: z.string().trim().min(1),
  ownerId: z.string().optional(),
});

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const col = await svc.getCollection("sops");
  return NextResponse.json(await col.find({ deletedAt: { $exists: false } }).sort({ updatedAt: -1 }).toArray());
}

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "staff"]);
  if (auth.error) return auth.error;
  const parsed = SopSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid SOP", details: parsed.error.flatten() }, { status: 400 });
  const now = new Date();
  const doc = {
    ...parsed.data,
    version: 1,
    ownerId: parsed.data.ownerId || String((auth.decoded as any).id),
    createdBy: String((auth.decoded as any).id),
    updatedBy: String((auth.decoded as any).id),
    createdAt: now,
    updatedAt: now,
  };
  const col = await svc.getCollection("sops");
  const result = await col.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}
