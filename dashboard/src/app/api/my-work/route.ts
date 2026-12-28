import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/require-auth";

// The signed-in person's milestones. Project titles only: no prices or payouts.
export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const db = await getDb();
  const items = await db
    .collection("milestones")
    .find({ kind: "work", ownerId: String((auth.decoded as any).id) })
    .sort({ dueDate: 1 })
    .toArray();
  const ids = items.map((m: any) => m.projectId).filter((x: string) => ObjectId.isValid(x)).map((x: string) => new ObjectId(x));
  const projects = await db.collection("projects").find({ _id: { $in: ids } }, { projection: { title: 1, deletedAt: 1 } }).toArray();
  const titles = new Map(projects.filter((p: any) => !p.deletedAt).map((p: any) => [String(p._id), p.title]));
  return NextResponse.json(items.filter((m: any) => titles.has(m.projectId)).map((m: any) => ({ ...m, projectTitle: titles.get(m.projectId) })));
}
