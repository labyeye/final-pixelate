import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { requireRole } from "@/lib/require-auth";
import { sendRuleNow } from "@/lib/task-alerts";

// "Send now" for one alert rule on a task, ignoring its trigger and conditions.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(req, ["admin", "staff", "manager", "project_manager"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const { ruleId } = await req.json();
    if (!ObjectId.isValid(id) || !ruleId) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const db = await getDb();
    const task = await db.collection("tasks").findOne({ _id: new ObjectId(id) }, { projection: { createdBy: 1, assigneeId: 1 } });
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });
    const d = auth.decoded as any;
    const privileged = ["admin", "manager", "project_manager"].includes(String(d.role).toLowerCase());
    if (!privileged && ![task.createdBy, task.assigneeId].map(String).includes(String(d.id)))
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    const sent = await sendRuleNow(id, String(ruleId));
    return NextResponse.json({ success: true, sent });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to send" }, { status: 400 });
  }
}
