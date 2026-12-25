import { pageOf, withMore } from "@/lib/page-of";
import { depositMissing } from "@/lib/project-review";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { Task } from "@/lib/task-models";
import { requireAuth } from "@/lib/require-auth";
import { z } from "zod";
import { fireTaskEvent, sanitizeAlerts } from "@/lib/task-alerts";
import { sanitizeReferences } from "@/lib/task-references";

const TaskSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().optional(),
  status: z.enum(["not-started", "in-progress", "done", "issues", "completed", "archived"]).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  projectId: z.string().nullable().optional(),
  projectTitle: z.string().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
  assigneeName: z.string().nullable().optional(),
  assigneeAvatar: z.string().nullable().optional(),
  dueDate: z.union([z.string(), z.date()]).nullable().optional(),
  milestoneId: z.string().optional(),
  estimateHrs: z.coerce.number().finite().nonnegative().optional(),
  reviewerId: z.string().optional(),
  dependsOn: z.array(z.string()).optional(),
  checklist: z.array(z.unknown()).optional(),
  billable: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  assetLink: z.string().nullable().optional(),
  startDate: z.union([z.string(), z.date()]).nullable().optional(),
  references: z.array(z.unknown()).optional(),
  alerts: z.array(z.unknown()).optional(),
}).passthrough();

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  try {
    const db = await getDb();

    const decoded = auth.decoded as any;
    const role = String(decoded.role).toLowerCase();
    const requestedUserId = req.nextUrl.searchParams.get("userId");
    const query =
      ["admin", "staff", "project_manager", "manager"].includes(role)
        ? requestedUserId
          ? { assigneeId: requestedUserId }
          : {}
        : { assigneeId: String(decoded.id) };

    const { skip, limit } = pageOf(req);
    const tasks = await db
      .collection("tasks")
      .find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    // Optional ?from=&to= (ISO) for calendar loads. dueDate is stored as a string or a Date, so filter here.
    const from = req.nextUrl.searchParams.get("from");
    const to = req.nextUrl.searchParams.get("to");
    const lo = from ? new Date(from).getTime() : -Infinity;
    const hi = to ? new Date(to).getTime() : Infinity;
    const inRange = (t: any) => {
      if (!from && !to) return true;
      const d = t.dueDate ? new Date(t.dueDate).getTime() : NaN;
      return d >= lo && d <= hi;
    };

    const mappedTasks = tasks.filter(inRange).map((t) => ({
      ...t,
      id: t._id.toString(),
    }));

    return withMore(NextResponse.json(mappedTasks), tasks.length, limit);
  } catch (error) {
    console.error("Failed to fetch tasks", error);
    return NextResponse.json(
      { error: "Failed to fetch tasks" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  try {
    const parsed = TaskSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid task", details: parsed.error.flatten() }, { status: 400 });
    }
    const body = parsed.data;
    const db = await getDb();

    if (!body.title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    if (body.projectId && (await depositMissing(String(body.projectId)))) {
      return NextResponse.json({ error: "The advance for this project is not received yet." }, { status: 409 });
    }

    const newTask: Omit<Task, "id" | "_id"> = {
      title: body.title,
      description: body.description || "",
      status: body.status || "not-started",
      priority: body.priority || "medium",
      projectId: body.projectId ?? undefined,
      projectTitle: body.projectTitle ?? undefined,
      assigneeId: body.assigneeId ?? undefined,
      assigneeName: body.assigneeName ?? undefined,
      assigneeAvatar: body.assigneeAvatar ?? undefined,
      dueDate: body.dueDate ?? undefined,
      assetLink: body.assetLink ?? undefined,
      updates: [],
      tags: body.tags || [],
      startDate: body.startDate ?? undefined,
      checklist: (body.checklist as any) || [],
      references: sanitizeReferences(body.references),
      alerts: sanitizeAlerts(body.alerts),
      requesterId: String((auth.decoded as any).id),
      createdBy: String((auth.decoded as any).id),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("tasks").insertOne(newTask);

    if (newTask.assigneeId) fireTaskEvent(result.insertedId, "assigned");

    return NextResponse.json(
      {
        ...newTask,
        id: result.insertedId.toString(),
        _id: result.insertedId,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to create task", error);
    return NextResponse.json(
      { error: "Failed to create task" },
      { status: 500 },
    );
  }
}
