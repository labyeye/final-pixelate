import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

const MilestoneSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().trim().min(1),
  dueDate: z.union([z.string(), z.date()]).optional(),
  amount: z.coerce.number().finite().nonnegative().default(0),
  status: z.string().trim().default("planned"),
  approvedByClientAt: z.union([z.string(), z.date()]).optional(),
  invoiceId: z.string().optional(),
}).passthrough();

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "staff", "project_manager"]);
  if (auth.error) return auth.error;
  const projectId = new URL(request.url).searchParams.get("projectId");
  const col = await svc.getCollection("milestones");
  const items = await col.find(projectId ? { projectId } : {}).sort({ dueDate: 1 }).toArray();
  return NextResponse.json(items);
}

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "staff", "project_manager"]);
  if (auth.error) return auth.error;
  const parsed = MilestoneSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid milestone", details: parsed.error.flatten() }, { status: 400 });
  }
  const now = new Date();
  const doc = {
    ...parsed.data,
    createdBy: String((auth.decoded as any).id),
    updatedBy: String((auth.decoded as any).id),
    createdAt: now,
    updatedAt: now,
  };
  const col = await svc.getCollection("milestones");
  const result = await col.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}
