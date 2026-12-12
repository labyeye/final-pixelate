import { isBefore, startOfDay, format } from "date-fns";
import type { Task, TaskStatus } from "@/lib/task-models";

export const STATUSES: { id: TaskStatus; label: string; chip: string; bar: string }[] = [
  { id: "not-started", label: "Not Started", chip: "bg-gray-200 text-gray-800", bar: "bg-gray-400" },
  { id: "in-progress", label: "In Progress", chip: "bg-blue-200 text-blue-800", bar: "bg-blue-500" },
  { id: "done", label: "Awaiting Review", chip: "bg-amber-200 text-amber-800", bar: "bg-amber-500" },
  { id: "issues", label: "Issues", chip: "bg-red-200 text-red-800", bar: "bg-red-500" },
  { id: "completed", label: "Completed", chip: "bg-green-200 text-green-800", bar: "bg-green-500" },
];
export const statusOf = (s: string) => STATUSES.find((x) => x.id === s) ?? STATUSES[0];

export const PRIORITIES = [
  { id: "low", label: "Low", chip: "bg-gray-100 text-gray-700 border-gray-300", bar: "bg-gray-400" },
  { id: "medium", label: "Medium", chip: "bg-blue-100 text-blue-700 border-blue-300", bar: "bg-blue-500" },
  { id: "high", label: "High", chip: "bg-red-100 text-red-700 border-red-300", bar: "bg-red-500" },
] as const;
export const priorityOf = (p?: string) => PRIORITIES.find((x) => x.id === p) ?? PRIORITIES[1];

export const taskId = (t: Task) => String(t.id ?? t._id ?? "");
export const isClosed = (t: Task) => t.status === "completed" || t.status === "archived";
export const dueOf = (t: Task) => (t.dueDate ? new Date(t.dueDate) : null);
export const isOverdue = (t: Task) => {
  const d = dueOf(t);
  return !!d && !isClosed(t) && isBefore(d, startOfDay(new Date()));
};
export const dayKey = (d: Date) => format(d, "yyyy-MM-dd");

// Fixed-date national holidays only; moving festivals (Diwali, Holi, Eid) change every year so they are not guessed.
export const HOLIDAYS: Record<string, string> = {
  "01-01": "New Year", "01-26": "Republic Day", "05-01": "Labour Day",
  "08-15": "Independence Day", "10-02": "Gandhi Jayanti", "12-25": "Christmas",
};
export const holidayOn = (d: Date) => HOLIDAYS[format(d, "MM-dd")];
