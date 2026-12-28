import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/require-auth";
import { isManager, progressOf, projectFilter, syncMilestoneProgress, TEMPLATES } from "@/lib/work-milestones";

type Ctx = { params: Promise<{ id: string }> };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function GET(request: Request, { params }: Ctx) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const { id } = await params;
  const db = await getDb();
  const project: any = await db.collection("projects").findOne(projectFilter(id));
  if (!project) return bad("Project not found", 404);
  const items = await db.collection("milestones").find({ projectId: id, kind: "work" }).sort({ order: 1 }).toArray();
  return NextResponse.json({
    items,
    progress: progressOf(items as any),
    startDate: project.startDate || project.createdAt || null,
    deliveryDate: project.deliveryDate || null,
    canManage: isManager(auth.decoded),
    me: String((auth.decoded as any).id),
  });
}

// { template: "full-stack" } | { title, weight, dueDate?, ownerId?, ownerName? } | { startDate, deliveryDate }
export async function POST(request: Request, { params }: Ctx) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  if (!isManager(auth.decoded)) return bad("Only an admin or project manager can set milestones", 403);
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const db = await getDb();
  const project: any = await db.collection("projects").findOne(projectFilter(id));
  if (!project) return bad("Project not found", 404);
  const col = db.collection("milestones");

  if (body.startDate !== undefined || body.deliveryDate !== undefined) {
    await db.collection("projects").updateOne(projectFilter(id), {
      $set: { startDate: String(body.startDate || ""), deliveryDate: String(body.deliveryDate || ""), updatedAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  }

  const count = await col.countDocuments({ projectId: id, kind: "work" });
  const base = { projectId: id, kind: "work", amount: 0, status: "planned", updates: [], link: "", createdAt: new Date(), createdBy: String((auth.decoded as any).id) };

  if (body.template) {
    const template = TEMPLATES[String(body.template)];
    if (!template) return bad("Unknown template");
    if (count) return bad("This project already has milestones", 409);
    // spread due dates between the start and delivery dates by weight
    const start = new Date(project.startDate || Date.now()).getTime();
    const end = project.deliveryDate ? new Date(project.deliveryDate).getTime() : NaN;
    let used = 0;
    await col.insertMany(
      template.steps.map(([title, weight], order) => {
        used += weight;
        const dueDate = end > start ? new Date(start + ((end - start) * used) / 100).toISOString().slice(0, 10) : "";
        return { ...base, title, weight, order, dueDate, ownerId: "", ownerName: "" };
      }),
    );
  } else {
    const title = String(body.title || "").trim().slice(0, 160);
    const weight = Number(body.weight);
    if (!title) return bad("Enter a milestone name");
    if (!(weight > 0 && weight <= 100)) return bad("Weight must be between 1 and 100");
    await col.insertOne({
      ...base, title, weight, order: count,
      dueDate: String(body.dueDate || ""), ownerId: String(body.ownerId || ""), ownerName: String(body.ownerName || ""),
    });
  }
  await syncMilestoneProgress(id);
  return NextResponse.json({ ok: true }, { status: 201 });
}
