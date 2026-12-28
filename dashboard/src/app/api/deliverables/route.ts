import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as svc from "@/lib/services";
import { unpaidOnProject } from "@/lib/project-review";
import { requireAuth, requireRole } from "@/lib/require-auth";

const DeliverableSchema = z.object({
  projectId: z.string().min(1),
  taskId: z.string().optional(),
  title: z.string().trim().min(1),
  kind: z.enum(["proof", "final"]).default("proof"),
  version: z.coerce.number().int().positive().default(1),
  fileUrl: z.string().min(1),
  status: z.enum(["draft", "internal-review", "client-review", "approved", "revision"]).default("draft"),
  feedback: z.array(z.unknown()).optional(),
  revisionNo: z.coerce.number().int().nonnegative().default(0),
});

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  if (!projectId) return NextResponse.json({ error: "projectId is required" }, { status: 400 });
  const col = await svc.getCollection("deliverables");
  const me = auth.decoded as any;
  const filter: Record<string, any> = { projectId };
  let locked = false;
  if (me.role === "client") {
    const project: any = await svc.findById("projects", projectId);
    if (!project || String(project.clientId) !== String(me.clientId)) return NextResponse.json([]);
    filter.status = { $in: ["client-review", "approved"] };
    locked = (await unpaidOnProject(project)) > 0;
  }
  const rows = await col.find(filter).sort({ createdAt: -1 }).toArray();
  // final files stay hidden from the client until the project is fully paid
  return NextResponse.json(locked ? rows.map((d: any) => (d.kind === "final" ? { ...d, fileUrl: "", locked: true } : d)) : rows);
}

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "staff", "project_manager"]);
  if (auth.error) return auth.error;
  const parsed = DeliverableSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid deliverable", details: parsed.error.flatten() }, { status: 400 });
  }
  const now = new Date();
  const doc = {
    ...parsed.data,
    createdBy: String((auth.decoded as any).id),
    updatedBy: String((auth.decoded as any).id),
    createdAt: now,
    updatedAt: now,
  };
  const col = await svc.getCollection("deliverables");
  const result = await col.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}
