import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/require-auth";
import { isManager, syncMilestoneProgress } from "@/lib/work-milestones";

type Ctx = { params: Promise<{ id: string }> };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function load(request: Request, params: Ctx["params"]) {
  const auth = requireAuth(request);
  if (auth.error) return { error: auth.error };
  const { id } = await params;
  const col = (await getDb()).collection("milestones");
  const m: any = ObjectId.isValid(id) ? await col.findOne({ _id: new ObjectId(id), kind: "work" }) : null;
  if (!m) return { error: bad("Milestone not found", 404) };
  return { col, m, me: auth.decoded as any };
}

// owner: start | note | submit      manager: approve | reject | edit
export async function PATCH(request: Request, { params }: Ctx) {
  const found = await load(request, params);
  if (found.error) return found.error;
  const { col, m, me } = found;
  const body = await request.json().catch(() => ({}));
  const action = String(body.action || "");
  const manager = isManager(me);
  const owner = m.ownerId && m.ownerId === String(me.id);
  const note = String(body.note || "").trim().slice(0, 2000);
  const set: Record<string, any> = { updatedAt: new Date() };
  let logged = note;

  if (action === "start" || action === "note" || action === "submit") {
    if (!owner && !manager) return bad("This milestone is assigned to someone else", 403);
    if (m.status === "approved") return bad("Already approved", 409);
    if (action === "start") { set.status = "in-progress"; logged = note || "Started work"; }
    if (action === "note" && !note) return bad("Write the update");
    if (action === "submit") {
      const link = String(body.link || "").trim();
      if (link && !/^https?:\/\/\S+$/i.test(link)) return bad("The link must start with https://");
      set.status = "submitted";
      set.link = link;
      logged = note || "Submitted for checking";
    }
  } else if (action === "approve" || action === "reject") {
    if (!manager) return bad("Only an admin or project manager can check work", 403);
    if (action === "approve") {
      if (m.status !== "submitted") return bad("Only submitted work can be approved", 409);
      set.status = "approved";
      set.approvedAt = new Date();
      logged = note || "Approved";
    } else {
      if (!note) return bad("Write what needs to change");
      set.status = "revision";
    }
  } else if (action === "edit") {
    if (!manager) return bad("Only an admin or project manager can edit milestones", 403);
    if (body.weight !== undefined) {
      const weight = Number(body.weight);
      if (!(weight > 0 && weight <= 100)) return bad("Weight must be between 1 and 100");
      set.weight = weight;
    }
    if (body.ownerId !== undefined) { set.ownerId = String(body.ownerId); set.ownerName = String(body.ownerName || ""); }
    if (body.dueDate !== undefined) set.dueDate = String(body.dueDate);
  } else {
    return bad("Unknown action");
  }

  const update: any = { $set: set };
  if (logged) update.$push = { updates: { note: logged, byName: String(me.email || ""), at: new Date() } };
  await col.updateOne({ _id: m._id }, update);
  await syncMilestoneProgress(m.projectId);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, { params }: Ctx) {
  const found = await load(request, params);
  if (found.error) return found.error;
  if (!isManager(found.me)) return bad("Only an admin or project manager can delete milestones", 403);
  await found.col.deleteOne({ _id: found.m._id });
  await syncMilestoneProgress(found.m.projectId);
  return NextResponse.json({ ok: true });
}
