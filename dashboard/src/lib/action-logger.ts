import { Db, ObjectId } from "mongodb";
import { writeAuditLog } from "@/lib/audit";

export interface ActionActor {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
}

export async function resolveActor(db: Db, decoded: any): Promise<ActionActor> {
  if (!decoded) return { name: "System", role: "system" };
  const id = decoded.id ? String(decoded.id) : undefined;
  let name = decoded.name ? String(decoded.name) : undefined;
  const email = decoded.email ? String(decoded.email) : undefined;
  const role = decoded.role ? String(decoded.role) : undefined;

  if (!name && id) {
    try {
      const q = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id as any };
      const user = await db.collection("users").findOne(q, { projection: { name: 1, email: 1 } });
      if (user?.name) name = String(user.name);
    } catch {
      // ignore lookup failure
    }
  }

  return {
    id,
    name: name || email || "Admin",
    email,
    role: role || "staff",
  };
}

export async function logProjectAction(
  db: Db,
  input: {
    projectId: string;
    projectTitle?: string;
    clientId?: string;
    clientName?: string;
    action: string;
    stage?: string;
    stepKey?: string;
    stepLabel?: string;
    mode?: "manual" | "auto" | "system";
    actor?: ActionActor;
    details?: string;
    note?: string;
    before?: unknown;
    after?: unknown;
  },
) {
  const now = new Date();
  const doc = {
    projectId: input.projectId,
    projectTitle: input.projectTitle || "",
    clientId: input.clientId || "",
    clientName: input.clientName || "",
    action: input.action,
    stage: input.stage || null,
    stepKey: input.stepKey || null,
    stepLabel: input.stepLabel || null,
    mode: input.mode || "manual",
    actorId: input.actor?.id || null,
    actorName: input.actor?.name || (input.mode === "auto" ? "System Auto-Sync" : "Admin"),
    actorEmail: input.actor?.email || null,
    actorRole: input.actor?.role || (input.mode === "auto" ? "system" : null),
    details: input.details || "",
    note: input.note || null,
    before: input.before ?? null,
    after: input.after ?? null,
    createdAt: now,
  };

  try {
    await db.collection("project_action_logs").insertOne(doc);
  } catch (e) {
    console.error("[project-action-log] insert failed:", e);
  }

  try {
    await writeAuditLog({
      actorId: input.actor?.id,
      action: input.action,
      entityType: "project",
      entityId: input.projectId,
      before: input.before,
      after: input.after ?? { stepKey: input.stepKey, mode: input.mode, details: input.details },
    });
  } catch (e) {
    console.error("[audit-log] write failed:", e);
  }
}
