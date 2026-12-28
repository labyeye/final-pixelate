(async () => {})();
import { pageOf, withMore } from "@/lib/page-of";
import { creator } from "@/lib/created-by";
import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { createProjectJourneyEvent } from "@/lib/journey-helpers";
import { requireAuth } from "@/lib/require-auth";
import { logProjectAction, resolveActor } from "@/lib/action-logger";
import { syncProjectFlow } from "@/lib/project-flow";

export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const me = auth.decoded as any;
    // a client login sees only its own rows, picked below, so it reads in one part
    const { skip, limit } = me.role === "client" ? { skip: 0, limit: 0 } : pageOf(request);
    const [col, clientCol, usersCol] = await Promise.all([
      svc.getCollection("projects"),
      svc.getCollection("clients"),
      svc.getCollection("users"),
    ]);
    const [items, clients, teamMembers] = await Promise.all([
      // brandLogo is base64 (MBs per project): the list never shows it, edit loads it via /api/projects/[id]
      col.find({}, { projection: { brandLogo: 0 } }).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).toArray(),
      clientCol.find({}, { projection: { name: 1 } }).toArray(),
      usersCol.find({ jobRole: { $exists: true } }, { projection: { name: 1 } }).toArray(),
    ]);

    const enrichedItems = items.map((project) => {
      let enriched = { ...project };

      if (project.clientId || project.client) {
        const clientId = project.clientId || project.client;
        const clientIdStr = String(clientId);
        const clientDoc = clients.find((c: any) => {
          const cId = String(c._id || c.id || "");
          return cId === clientIdStr;
        });
        if (clientDoc) {
          enriched.clientName = clientDoc.name;
        }
      }

      if (Array.isArray(project.assignees) && project.assignees.length > 0) {
        enriched.assignees = project.assignees.map((assignee: any) => {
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

      return enriched;
    });

    const visible = me.role === "client"
      ? enrichedItems
          .filter((p: any) => me.clientId && String(p.clientId) === String(me.clientId))
          // team, payouts and internal notes are not for the client
          .map(({ assignees, workflowSteps, createdBy, ...p }: any) => p)
      : enrichedItems;

    return withMore(NextResponse.json(visible, {
      headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" },
    }), items.length, limit);
  } catch (e: any) {
    console.error("GET /api/projects error:", e);
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const col = await svc.getCollection("projects");
    const toInsert = { ...body, createdAt: new Date(), ...(await creator(auth)) };
    const res = await col.insertOne(toInsert);
    const created = { ...toInsert, _id: res.insertedId };


    try {
      const db = await getDb();
      const projectId = String(res.insertedId);
      const actor = await resolveActor(db, auth.decoded);
      await logProjectAction(db, {
        projectId,
        projectTitle: created.title,
        clientId: String(created.clientId ?? created.client ?? ""),
        clientName: created.clientName,
        action: "project_created",
        stage: "Intake",
        stepKey: "project_created",
        stepLabel: "Project Intake & Brief Recorded",
        mode: "manual",
        actor,
        details: `Created project "${created.title || "Untitled"}"`,
        after: { status: created.status || "BACKLOG", amount: created.amount ?? 0 },
      });
      await syncProjectFlow(db, created as Record<string, any>, actor, true);
      const existing = await db.collection("journey_events").findOne({
        "metadata.projectId": projectId,
        type: "project_update",
      });
      if (!existing) {
        await createProjectJourneyEvent(
          db,
          projectId,
          created as Record<string, any>,
          "created",
        );
      }
    } catch (journeyErr) {
      console.error(
        "Failed to auto-create journey event for project:",
        journeyErr,
      );
    }

    const db = await getDb();
    const latest = await db.collection("projects").findOne({ _id: res.insertedId });
    return NextResponse.json(latest || created, { status: 201 });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}
