import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const decoded = auth.decoded as any;
  const userId = String(decoded.id);
  const tasksCol = await svc.getCollection("tasks");
  const entriesCol = await svc.getCollection("time_entries");
  const deliverablesCol = await svc.getCollection("deliverables");
  const now = new Date();
  const [tasks, timeEntries, deliverables] = await Promise.all([
    tasksCol.find({ assigneeId: userId }).sort({ dueDate: 1 }).toArray(),
    entriesCol.find({ employeeId: userId }).sort({ date: -1 }).limit(100).toArray(),
    deliverablesCol.find({ createdBy: userId }).sort({ updatedAt: -1 }).limit(50).toArray(),
  ]);
  const overdue = tasks.filter((task: any) => task.dueDate && new Date(task.dueDate) < now && !["done", "completed", "archived"].includes(task.status));
  const weekStart = new Date(now);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekMinutes = timeEntries
    .filter((entry: any) => new Date(entry.date) >= weekStart)
    .reduce((sum: number, entry: any) => sum + Number(entry.minutes || 0), 0);
  return NextResponse.json({
    tasks,
    overdueTasks: overdue,
    timeEntries,
    weekMinutes,
    deliverables,
  });
}
