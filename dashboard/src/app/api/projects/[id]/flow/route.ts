import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/require-auth";
import { unpaidOnProject } from "@/lib/project-review";
import {
  PROJECT_FLOW_STAGES,
  PROJECT_FLOW_STEPS,
  syncProjectFlow,
} from "@/lib/project-flow";
import { logProjectAction, resolveActor } from "@/lib/action-logger";

export const dynamic = "force-dynamic";

function projectQuery(id: string) {
  return ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id as any };
}

async function enrichProject(db: any, project: any) {
  if (!project) return null;
  const enriched = { ...project };
  const clientId = project.clientId || project.client;
  if (clientId && !enriched.clientName) {
    try {
      const cq = ObjectId.isValid(String(clientId))
        ? { _id: new ObjectId(String(clientId)) }
        : { _id: String(clientId) as any };
      const c = await db.collection("clients").findOne(cq, { projection: { name: 1, businessName: 1 } });
      if (c) enriched.clientName = c.businessName || c.name;
    } catch {
      // ignore
    }
  }
  return enriched;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const db = await getDb();
    const raw = await db.collection("projects").findOne(projectQuery(id));
    if (!raw) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    const project = await enrichProject(db, raw);
    const actor = await resolveActor(db, auth.decoded);
    const flow = await syncProjectFlow(db, project, actor, true);
    const logs = await db
      .collection("project_action_logs")
      .find({ projectId: String(project._id ?? id) })
      .sort({ createdAt: -1 })
      .limit(200)
      .toArray();

    return NextResponse.json({
      project,
      stages: PROJECT_FLOW_STAGES,
      ...flow,
      logs,
    });
  } catch (e: any) {
    console.error("GET /api/projects/[id]/flow error:", e);
    return NextResponse.json({ error: e.message || "Failed to load project flow" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const body = await request.json();
    const db = await getDb();
    const raw = await db.collection("projects").findOne(projectQuery(id));
    if (!raw) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    const project = await enrichProject(db, raw);
    const projectId = String(project._id ?? id);
    const actor = await resolveActor(db, auth.decoded);

    const { stepKey, completed, note, status, syncOnly } = body;

    // no delivery before full payment (projects made from a quotation)
    const delivering = String(status || "").trim().toUpperCase() === "COMPLETED" || (stepKey === "final_delivery_handover" && completed === true);
    if (delivering && (raw as any).quotationId) {
      const due = await unpaidOnProject(raw);
      if (due > 0) return NextResponse.json({ error: `Rs.${due.toLocaleString("en-IN")} is still unpaid. Record the payment before marking this delivered.` }, { status: 409 });
    }

    if (syncOnly) {
      const flow = await syncProjectFlow(db, project, actor, true);
      const logs = await db
        .collection("project_action_logs")
        .find({ projectId })
        .sort({ createdAt: -1 })
        .limit(200)
        .toArray();
      return NextResponse.json({ project, stages: PROJECT_FLOW_STAGES, ...flow, logs });
    }

    const updateFields: Record<string, any> = { updatedAt: new Date() };
    const workflowSteps: Record<string, any> = { ...(project.workflowSteps || {}) };

    if (typeof stepKey === "string" && stepKey) {
      const def = PROJECT_FLOW_STEPS.find((s) => s.key === stepKey);
      if (!def) {
        return NextResponse.json({ error: `Unknown stepKey "${stepKey}"` }, { status: 400 });
      }
      const prev = workflowSteps[stepKey] || { completed: false, mode: "manual" };
      const nextCompleted = typeof completed === "boolean" ? completed : prev.completed;
      const nowIso = new Date().toISOString();

      workflowSteps[stepKey] = {
        completed: nextCompleted,
        mode: "manual",
        manualOverride: !nextCompleted,
        completedAt: nextCompleted ? (prev.completedAt || nowIso) : undefined,
        completedBy: nextCompleted ? actor.id : undefined,
        completedByName: nextCompleted ? actor.name : undefined,
        note: typeof note === "string" ? note : prev.note,
      };

      const completedCount = PROJECT_FLOW_STEPS.filter(
        (s) => workflowSteps[s.key]?.completed,
      ).length;
      const flowProgress = Math.round((completedCount / PROJECT_FLOW_STEPS.length) * 100);

      updateFields.workflowSteps = workflowSteps;
      updateFields.flowProgress = flowProgress;
      if (!project.hasMilestones) updateFields.progress = flowProgress;

      // Auto-advance project status based on lifecycle progress unless CANCELLED or explicitly provided
      const curStatus = String(project.status || "BACKLOG").toUpperCase();
      if (!status && curStatus !== "CANCELLED") {
        if (
          stepKey === "final_delivery_handover" &&
          nextCompleted &&
          completedCount === PROJECT_FLOW_STEPS.length
        ) {
          updateFields.status = "COMPLETED";
        } else if (completedCount > 0 && curStatus === "BACKLOG") {
          updateFields.status = "IN PROGRESS";
        }
      }

      await db.collection("projects").updateOne(projectQuery(id), { $set: updateFields });

      const actionName =
        typeof completed === "boolean"
          ? completed
            ? "step_checked"
            : "step_unchecked"
          : "step_note_updated";
      const detailsText =
        actionName === "step_checked"
          ? `Ticked "${def.label}" (${def.stage})`
          : actionName === "step_unchecked"
            ? `Unchecked "${def.label}" (${def.stage})`
            : `Updated note on "${def.label}"`;

      await logProjectAction(db, {
        projectId,
        projectTitle: project.title,
        clientId: String(project.clientId ?? project.client ?? ""),
        clientName: project.clientName,
        action: actionName,
        stage: def.stage,
        stepKey: def.key,
        stepLabel: def.label,
        mode: "manual",
        actor,
        details: detailsText,
        note: typeof note === "string" ? note : undefined,
        before: prev,
        after: workflowSteps[stepKey],
      });
    }

    if (typeof status === "string" && status.trim()) {
      const nextStatus = status.trim().toUpperCase();
      const prevStatus = String(project.status || "BACKLOG").toUpperCase();
      if (nextStatus !== prevStatus) {
        await db.collection("projects").updateOne(projectQuery(id), {
          $set: { status: nextStatus, updatedAt: new Date() },
        });
        await logProjectAction(db, {
          projectId,
          projectTitle: project.title,
          clientId: String(project.clientId ?? project.client ?? ""),
          clientName: project.clientName,
          action: "status_changed",
          mode: "manual",
          actor,
          details: `Project status changed from ${prevStatus} to ${nextStatus}`,
          before: { status: prevStatus },
          after: { status: nextStatus },
        });
      }
    }

    const refreshed = await enrichProject(
      db,
      await db.collection("projects").findOne(projectQuery(id)),
    );
    const flow = await syncProjectFlow(db, refreshed, actor, false);
    const logs = await db
      .collection("project_action_logs")
      .find({ projectId })
      .sort({ createdAt: -1 })
      .limit(200)
      .toArray();

    return NextResponse.json({
      project: refreshed,
      stages: PROJECT_FLOW_STAGES,
      ...flow,
      logs,
    });
  } catch (e: any) {
    console.error("PATCH /api/projects/[id]/flow error:", e);
    return NextResponse.json({ error: e.message || "Failed to update project flow" }, { status: 500 });
  }
}
