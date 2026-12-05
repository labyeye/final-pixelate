import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";

const TimeEntrySchema = z.object({
  employeeId: z.string().min(1).optional(),
  projectId: z.string().min(1),
  taskId: z.string().optional(),
  date: z.union([z.string(), z.date()]).default(new Date().toISOString()),
  minutes: z.coerce.number().finite().int().positive().max(24 * 60),
  billable: z.boolean().default(true),
  note: z.string().optional(),
  approvedBy: z.string().optional(),
  costSnapshot: z.number().finite().nonnegative().optional(),
});

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const decoded = auth.decoded as any;
  const { searchParams } = new URL(request.url);
  const employeeId = searchParams.get("employeeId");
  const projectId = searchParams.get("projectId");
  const query: Record<string, any> = {};
  if (["admin", "staff", "project_manager"].includes(String(decoded.role))) {
    if (employeeId) query.employeeId = employeeId;
  } else {
    query.employeeId = String(decoded.id);
  }
  if (projectId) query.projectId = projectId;
  const col = await svc.getCollection("time_entries");
  return NextResponse.json(await col.find(query).sort({ date: -1 }).toArray());
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const parsed = TimeEntrySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid time entry", details: parsed.error.flatten() }, { status: 400 });
  }
  const decoded = auth.decoded as any;
  const now = new Date();
  const doc = {
    ...parsed.data,
    employeeId: String(decoded.id),
    date: new Date(parsed.data.date),
    createdBy: String(decoded.id),
    updatedBy: String(decoded.id),
    createdAt: now,
    updatedAt: now,
  };
  const col = await svc.getCollection("time_entries");
  const result = await col.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}
