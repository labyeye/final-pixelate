import { depositMissing } from "@/lib/project-review";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { requireAuth } from "@/lib/require-auth";
import { fireTaskEvent, sanitizeAlerts } from "@/lib/task-alerts";
import { sanitizeReferences } from "@/lib/task-references";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await req.json();
    const db = await getDb();

    const decoded = auth.decoded as any;
    const role = String(decoded.role).toLowerCase();
    const userId = String(decoded.id);
    const canManage = ["admin", "staff", "project_manager", "manager"].includes(role);

    const task = await db
      .collection("tasks")
      .findOne({ _id: new ObjectId(id) });

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    if (!canManage && String(task.assigneeId) !== userId) {
      return NextResponse.json(
        { error: "You can only update your own tasks" },
        { status: 403 },
      );
    }

    const { remark, byId, byName, logUpdate, isFullEdit, requesterId, ...rest } =
      body;

    if (
      isFullEdit &&
      task.createdBy &&
      String(task.createdBy) !== String(requesterId)
    ) {
      return NextResponse.json(
        { error: "Only the task owner can edit this task" },
        { status: 403 },
      );
    }

    if (rest.projectId && String(rest.projectId) !== String(task.projectId || "") && (await depositMissing(String(rest.projectId)))) {
      return NextResponse.json({ error: "The advance for this project is not received yet." }, { status: 409 });
    }

    const updateData: any = {
      ...rest,
      updatedAt: new Date(),
    };
    delete updateData._id;
    delete updateData.id;
    delete updateData.alertLog;
    if ("alerts" in updateData) updateData.alerts = sanitizeAlerts(updateData.alerts, task.alerts || []);
    if ("references" in updateData) updateData.references = sanitizeReferences(updateData.references);

    const updateOps: any = { $set: updateData };

    if (logUpdate || remark) {
      updateOps.$push = {
        updates: {
          id: new ObjectId().toString(),
          status: updateData.status ?? task.status,
          remark: remark || "",
          completedLink: updateData.completedLink || null,
          byId: byId ?? userId ?? null,
          byName: byName ?? null,
          at: new Date(),
        },
      };
    }

    const result = await db
      .collection("tasks")
      .findOneAndUpdate({ _id: new ObjectId(id) }, updateOps, {
        returnDocument: "after",
      });

    if (!result) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    if (updateData.status && updateData.status !== task.status) {
      fireTaskEvent(result._id, "status_changed", { comment: remark || "" });
      if (updateData.status === "completed") fireTaskEvent(result._id, "completed");
    }
    if (updateData.assigneeId && String(updateData.assigneeId) !== String(task.assigneeId ?? "")) {
      fireTaskEvent(result._id, "assigned");
    }
    if (remark && !(updateData.status && updateData.status !== task.status)) {
      fireTaskEvent(result._id, "comment_added", { comment: remark });
    }

    return NextResponse.json({ ...result, id: result._id.toString() });
  } catch (error) {
    console.error("Failed to update task", error);
    return NextResponse.json(
      { error: "Failed to update task" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const { softDeleteById } = await import("@/lib/services");
    const ok = await softDeleteById("tasks", id);
    if (!ok)
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete task", error);
    return NextResponse.json(
      { error: "Failed to delete task" },
      { status: 500 },
    );
  }
}
