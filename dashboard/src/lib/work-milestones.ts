// Delivery milestones: each has a weight; only an approved one counts towards project progress.
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
export { TEMPLATES } from "@/lib/milestone-templates";

export const isManager = (me: any) => ["admin", "project_manager"].includes(String(me.role).toLowerCase());

export function progressOf(rows: { weight?: number; status?: string }[]) {
  const total = rows.reduce((s, m) => s + Number(m.weight || 0), 0);
  const done = rows.reduce((s, m) => s + (m.status === "approved" ? Number(m.weight || 0) : 0), 0);
  return total > 0 ? Math.round((done / total) * 100) : 0;
}

export const projectFilter = (id: string) => ({ _id: ObjectId.isValid(id) ? new ObjectId(id) : (id as any) });

/** Writes the milestone percentage onto the project. */
export async function syncMilestoneProgress(projectId: string) {
  const db = await getDb();
  const rows = await db.collection("milestones").find({ projectId, kind: "work" }).toArray();
  await db.collection("projects").updateOne(projectFilter(projectId), {
    $set: { hasMilestones: rows.length > 0, progress: progressOf(rows as any), updatedAt: new Date() },
  });
}
