import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { getDb } from "@/lib/mongodb";
import {
  createProjectJourneyEvent,
  parseJourneyOccurredAt,
} from "@/lib/journey-helpers";
import { requireAuth } from "@/lib/require-auth";
import { unpaidOnProject } from "@/lib/project-review";
import { logProjectAction, resolveActor } from "@/lib/action-logger";
import { syncProjectFlow } from "@/lib/project-flow";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const item = await svc.findById("projects", id);
    if (!item)
      return NextResponse.json({ error: "Not found" }, { status: 404 });

    const [clientCol, usersCol] = await Promise.all([
      svc.getCollection("clients"),
      svc.getCollection("users"),
    ]);
    const [clients, teamMembers] = await Promise.all([
      clientCol.find({}, { projection: { name: 1 } }).toArray(),
      usersCol.find({ jobRole: { $exists: true } }, { projection: { name: 1 } }).toArray(),
    ]);

    let enriched: any = { ...item };

    if (item.clientId || item.client) {
      const clientIdStr = String(item.clientId || item.client);
      const clientDoc = clients.find((c: any) => {
        const cId = String(c._id || c.id || "");
        return cId === clientIdStr;
      });
      if (clientDoc) enriched.clientName = clientDoc.name;
    }

    if (Array.isArray(item.assignees) && item.assignees.length > 0) {
      enriched.assignees = item.assignees.map((assignee: any) => {
        const assigneeId = String(assignee.id ?? assignee);
        const teamMember = teamMembers.find((t: any) => {
          const tId = String(t._id || t.id || "");
          return tId === assigneeId;
        });
        return {
          ...assignee,
          name: teamMember?.name || assignee.name || "—",
        };
      });
    }

    return NextResponse.json(enriched);
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await request.json();
    const before = await svc.findById("projects", id);
    delete body.quotationId; // set only when the quotation is converted
    delete body.hasMilestones;
    if ((before as any)?.hasMilestones) delete body.progress; // worked out from milestones
    const canPrice = ["admin", "finance"].includes(String((auth.decoded as any).role).toLowerCase());
    if (!canPrice) delete body.extraRevisions;
    if (!canPrice && (before as any)?.quotationId && body.amount !== undefined && Number(body.amount) !== Number((before as any).amount)) {
      return NextResponse.json({ error: "Only admin or finance can change the price of a quoted project." }, { status: 403 });
    }
    if (String(body.status).toUpperCase() === "COMPLETED" && (before as any)?.quotationId) {
      const due = await unpaidOnProject(before);
      if (due > 0) return NextResponse.json({ error: `Rs.${due.toLocaleString("en-IN")} is still unpaid. Record the payment before marking this delivered.` }, { status: 409 });
    }
    const updated = await svc.updateById("projects", id, {
      ...body,
      updatedAt: new Date(),
    });
    if (updated) {
      try {
        const db = await getDb();
        const actor = await resolveActor(db, auth.decoded);
        const projectId = String(updated._id ?? updated.id ?? id);
        const prevStatus = String(before?.status || "").toUpperCase();
        const nextStatus = String(updated.status || "").toUpperCase();
        await logProjectAction(db, {
          projectId,
          projectTitle: updated.title,
          clientId: String(updated.clientId ?? updated.client ?? ""),
          clientName: updated.clientName,
          action: prevStatus !== nextStatus && body.status ? "status_changed" : "project_updated",
          mode: "manual",
          actor,
          details:
            prevStatus !== nextStatus && body.status
              ? `Project status changed from ${prevStatus || "NONE"} to ${nextStatus}`
              : `Updated project details (${Object.keys(body).filter((k) => k !== "updatedAt").join(", ") || "fields"})`,
          before: before ? { title: before.title, status: before.status, progress: before.progress, amount: before.amount } : null,
          after: { title: updated.title, status: updated.status, progress: updated.progress, amount: updated.amount },
        });
        await syncProjectFlow(db, updated as Record<string, any>, actor, true);
      } catch (logErr) {
        console.error("Failed to log project update:", logErr);
      }
    }
    if (updated && (updated.clientId || updated.client)) {
      try {
        const db = await getDb();
        const projectId = String(updated._id ?? updated.id ?? id);
        const existing = await db.collection("journey_events").findOne({
          "metadata.projectId": projectId,
          type: "project_update",
        });

        if (existing?._id) {
          const rawClientId = updated.clientId ?? updated.client;
          const serviceNames = Array.isArray(updated.services)
            ? updated.services
                .map((s: any) => s?.name)
                .filter(
                  (name: any) =>
                    typeof name === "string" && name.trim().length > 0,
                )
            : [];

          const descriptionParts: string[] = [
            `📁 Project: ${updated.title ?? existing.projectName ?? "Project"}`,
          ];

          if (updated.amount != null) {
            descriptionParts.push(
              `💰 Amount: ₹${Number(updated.amount || 0).toLocaleString("en-IN")}`,
            );
          }
          if (updated.deliveryDate) {
            descriptionParts.push(`📅 Delivery Date: ${updated.deliveryDate}`);
          }
          if (serviceNames.length > 0) {
            descriptionParts.push(`🧩 Services: ${serviceNames.join(", ")}`);
          }

          await db.collection("journey_events").updateOne(
            { _id: existing._id },
            {
              $set: {
                clientId: String(rawClientId),
                clientName: updated.clientName ?? existing.clientName ?? "",
                projectId,
                projectName: updated.title ?? existing.projectName ?? null,
                title: `Project Updated – ${updated.title ?? existing.projectName ?? "Project"}`,
                description: descriptionParts.join("\n\n"),
                status: "Completed",
                occurredAt: parseJourneyOccurredAt(
                  updated.updatedAt,
                  new Date(),
                ),
                updatedAt: new Date(),
                metadata: {
                  ...(existing.metadata ?? {}),
                  projectId,
                  eventMode: "updated",
                  amount: updated.amount ?? null,
                  servicesCount: Array.isArray(updated.services)
                    ? updated.services.length
                    : 0,
                },
              },
            },
          );
        } else {
          await createProjectJourneyEvent(
            db,
            projectId,
            updated as Record<string, any>,
            "updated",
          );
        }
      } catch (journeyErr) {
        console.error("Failed to sync project update to journey:", journeyErr);
      }
    }

    return NextResponse.json(updated);
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const before = await svc.findById("projects", id);
    const ok = await svc.softDeleteById("projects", id);
    if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
    try {
      const db = await getDb();
      const actor = await resolveActor(db, auth.decoded);
      await logProjectAction(db, {
        projectId: String(before?._id ?? id),
        projectTitle: before?.title,
        clientId: String(before?.clientId ?? before?.client ?? ""),
        clientName: before?.clientName,
        action: "project_deleted",
        mode: "manual",
        actor,
        details: `Deleted project "${before?.title || id}"`,
        before: before ? { title: before.title, status: before.status, amount: before.amount } : null,
      });
    } catch (logErr) {
      console.error("Failed to log project delete:", logErr);
    }
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}
