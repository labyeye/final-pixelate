"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday,
  startOfMonth, startOfWeek,
} from "date-fns";
import { CalendarPlus, ChevronLeft, ChevronRight, ListChecks } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import type { Task } from "@/lib/task-models";
import { dayKey, dueOf, holidayOn, isClosed, isOverdue, priorityOf, statusOf, taskId } from "./task-meta";
import { cn } from "@/lib/utils";

const LEGEND = [
  { label: "Holiday", cls: "bg-[#FFDE00]" },
  { label: "Deadline", cls: "bg-red-500" },
  { label: "Done", cls: "bg-green-500" },
  { label: "Today", cls: "bg-[#024BAB]" },
];

/** Dashboard widgets: a small month calendar of task deadlines, and a "My tasks" list. Loads its own data. */
export function DashboardTasks({ userId }: { userId?: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [picked, setPicked] = useState<Date>(new Date());

  useEffect(() => {
    apiFetch("/api/tasks").then((r) => (r.ok ? r.json() : [])).then((d) => setTasks(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const live = tasks.filter((t) => t.status !== "archived");
  const days = useMemo(() => eachDayOfInterval({ start: startOfWeek(month), end: endOfWeek(endOfMonth(month)) }), [month]);
  const byDay = useMemo(() => {
    const m = new Map<string, Task[]>();
    for (const t of live) {
      const d = dueOf(t);
      if (d) m.set(dayKey(d), [...(m.get(dayKey(d)) ?? []), t]);
    }
    return m;
  }, [live]);
  const pickedTasks = byDay.get(dayKey(picked)) ?? [];
  const mine = live
    .filter((t) => !isClosed(t) && (!userId || String(t.assigneeId) === userId))
    .sort((a, b) => (dueOf(a)?.getTime() ?? Infinity) - (dueOf(b)?.getTime() ?? Infinity))
    .slice(0, 6);

  return (
    <section aria-label="Task calendar" className="grid gap-4 lg:grid-cols-2">
      <div className="nb-rise border-2 border-black bg-card shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <div className="flex items-center justify-between border-b-2 border-black bg-[#FFDE00] px-3 py-2 text-black">
          <h2 className="text-sm font-black uppercase">{format(month, "MMMM yyyy")}</h2>
          <div className="flex items-center gap-1">
            <button aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))} className="border-2 border-black bg-white p-1 transition-transform hover:-translate-y-0.5"><ChevronLeft className="h-3.5 w-3.5" /></button>
            <button aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))} className="border-2 border-black bg-white p-1 transition-transform hover:-translate-y-0.5"><ChevronRight className="h-3.5 w-3.5" /></button>
            <Link href={`/tasks?new=1&due=${format(picked, "yyyy-MM-dd")}`} className="ml-1 flex items-center gap-1 border-2 border-black bg-[#024BAB] px-2 py-1 text-xs font-black text-white transition-transform hover:-translate-y-0.5">
              <CalendarPlus className="h-3.5 w-3.5" />Add Task
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-black/30 text-center text-[10px] font-black uppercase">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <div key={i} className="py-1">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-px p-1.5">
          {days.map((day) => {
            const list = byDay.get(dayKey(day)) ?? [];
            const open = list.filter((t) => !isClosed(t));
            const holiday = holidayOn(day);
            const dot = open.length ? "bg-red-500" : list.length ? "bg-green-500" : "";
            return (
              <button
                key={dayKey(day)}
                onClick={() => setPicked(day)}
                title={[holiday, ...list.map((t) => t.title)].filter(Boolean).join("\n")}
                className={cn(
                  "relative flex h-9 items-center justify-center border-2 text-xs font-bold transition-transform hover:-translate-y-0.5",
                  isSameMonth(day, month) ? "border-transparent" : "border-transparent text-muted-foreground/50",
                  holiday && "bg-[#FFDE00]/50",
                  isToday(day) && "bg-[#024BAB] text-white",
                  isSameDay(day, picked) && "border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]",
                )}
              >
                {format(day, "d")}
                {dot && <span className={cn("absolute bottom-0.5 h-1.5 w-1.5 border border-black", dot)} />}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3 border-t-2 border-black px-3 py-2 text-[11px] font-bold">
          {LEGEND.map((l) => <span key={l.label} className="flex items-center gap-1"><i className={cn("h-2.5 w-2.5 border border-black", l.cls)} />{l.label}</span>)}
        </div>

        <div className="border-t-2 border-black px-3 py-2">
          <p className="mb-1 text-[11px] font-black uppercase text-muted-foreground">{format(picked, "EEE, d MMM")}{holidayOn(picked) ? ` - ${holidayOn(picked)}` : ""}</p>
          {pickedTasks.length === 0 ? <p className="text-xs text-muted-foreground">No deadlines.</p> : pickedTasks.slice(0, 4).map((t) => (
            <Link key={taskId(t)} href={`/tasks?open=${taskId(t)}`} className="flex items-center gap-2 py-0.5 text-xs font-bold hover:underline">
              <span className={cn("h-2 w-2 shrink-0 border border-black", priorityOf(t.priority).bar)} />
              <span className={cn("truncate", isClosed(t) && "line-through opacity-60")}>{t.title}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="nb-rise border-2 border-black bg-card shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <div className="flex items-center justify-between border-b-2 border-black bg-[#024BAB] px-3 py-2 text-white">
          <h2 className="flex items-center gap-2 text-sm font-black uppercase"><ListChecks className="h-4 w-4" />{userId ? "My Tasks" : "Upcoming Tasks"}</h2>
          <Link href="/tasks" className="text-xs font-black underline-offset-2 hover:underline">View all</Link>
        </div>
        <div className="divide-y divide-black/15">
          {mine.length === 0 && <p className="p-4 text-sm text-muted-foreground">Nothing pending. 🎉</p>}
          {mine.map((t) => (
            <Link key={taskId(t)} href={`/tasks?open=${taskId(t)}`} className="flex items-center gap-3 px-3 py-2 transition-colors hover:bg-muted/50">
              <span className={cn("h-8 w-1.5 shrink-0", priorityOf(t.priority).bar)} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{t.title}</p>
                <p className={cn("text-[11px]", isOverdue(t) ? "font-black text-red-600" : "text-muted-foreground")}>
                  {t.dueDate ? `${isOverdue(t) ? "Overdue - " : "Due "}${format(new Date(t.dueDate), "d MMM")}` : "No due date"}{t.assigneeName && !userId ? ` - ${t.assigneeName}` : ""}
                </p>
              </div>
              <span className={cn("shrink-0 px-1.5 py-0.5 text-[10px] font-black uppercase", statusOf(t.status).chip)}>{statusOf(t.status).label}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
