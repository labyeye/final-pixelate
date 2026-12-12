"use client";

import { useMemo, useState } from "react";
import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth,
  startOfMonth, startOfWeek, isToday,
} from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Task } from "@/lib/task-models";
import { dayKey, dueOf, holidayOn, priorityOf, statusOf, taskId, isOverdue } from "./task-meta";
import { cn } from "@/lib/utils";

/** Full-month calendar. Click a day to add a task, drag a task onto another day to reschedule it. */
export function TasksCalendar({
  tasks, onOpen, onCreate, onReschedule,
}: {
  tasks: Task[];
  onOpen: (t: Task) => void;
  onCreate: (day: Date) => void;
  onReschedule: (t: Task, day: Date) => void;
}) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [dragId, setDragId] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);

  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(month), end: endOfWeek(endOfMonth(month)) }),
    [month],
  );
  const byDay = useMemo(() => {
    const m = new Map<string, Task[]>();
    for (const t of tasks) {
      const d = dueOf(t);
      if (!d) continue;
      m.set(dayKey(d), [...(m.get(dayKey(d)) ?? []), t]);
    }
    return m;
  }, [tasks]);
  const undated = tasks.filter((t) => !t.dueDate && t.status !== "archived").length;

  return (
    <div className="border-2 border-black bg-card shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
      <div className="flex items-center justify-between border-b-2 border-black bg-[#FFDE00] px-4 py-3 text-black">
        <h2 className="text-lg font-black uppercase tracking-tight">{format(month, "MMMM yyyy")}</h2>
        <div className="flex items-center gap-2">
          {undated > 0 && <span className="hidden text-xs font-bold sm:inline">{undated} without a due date</span>}
          <Button size="icon" variant="outline" className="h-8 w-8 border-2 border-black bg-white" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft className="h-4 w-4" /></Button>
          <Button size="sm" variant="outline" className="h-8 border-2 border-black bg-white font-bold" onClick={() => setMonth(startOfMonth(new Date()))}>Today</Button>
          <Button size="icon" variant="outline" className="h-8 w-8 border-2 border-black bg-white" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b-2 border-black text-center text-[11px] font-black uppercase">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="py-1.5">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {days.map((day) => {
          const key = dayKey(day);
          const list = byDay.get(key) ?? [];
          const holiday = holidayOn(day);
          return (
            <div
              key={key}
              onClick={() => onCreate(day)}
              onDragOver={(e) => { e.preventDefault(); setOverKey(key); }}
              onDragLeave={() => setOverKey((k) => (k === key ? null : k))}
              onDrop={(e) => {
                e.preventDefault();
                setOverKey(null);
                const t = tasks.find((x) => taskId(x) === dragId);
                if (t && !(dueOf(t) && isSameDay(dueOf(t)!, day))) onReschedule(t, day);
                setDragId(null);
              }}
              className={cn(
                "group min-h-[104px] cursor-pointer border-b border-r border-black/20 p-1.5 transition-colors hover:bg-muted/40",
                !isSameMonth(day, month) && "bg-muted/30 text-muted-foreground",
                holiday && "bg-[#FFDE00]/20",
                overKey === key && "bg-primary/15 outline outline-2 -outline-offset-2 outline-black",
              )}
            >
              <div className="flex items-center justify-between">
                <span className={cn("flex h-6 min-w-6 items-center justify-center px-1 text-xs font-black", isToday(day) && "bg-[#024BAB] text-white")}>
                  {format(day, "d")}
                </span>
                <Plus className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-60" />
              </div>
              {holiday && <div className="truncate text-[10px] font-bold text-amber-700">{holiday}</div>}
              <div className="mt-1 space-y-1">
                {list.slice(0, 3).map((t) => (
                  <button
                    key={taskId(t)}
                    draggable
                    onDragStart={() => setDragId(taskId(t))}
                    onDragEnd={() => setDragId(null)}
                    onClick={(e) => { e.stopPropagation(); onOpen(t); }}
                    title={`${t.title} - ${statusOf(t.status).label}`}
                    className={cn(
                      "flex w-full items-center gap-1 border border-black bg-white px-1 py-0.5 text-left text-[10px] font-bold text-black transition-transform hover:-translate-y-0.5",
                      t.status === "completed" && "line-through opacity-60",
                      isOverdue(t) && "border-red-600 bg-red-50",
                    )}
                  >
                    <span className={cn("h-2 w-2 shrink-0", priorityOf(t.priority).bar)} />
                    <span className="truncate">{t.title}</span>
                  </button>
                ))}
                {list.length > 3 && <div className="px-1 text-[10px] font-black text-muted-foreground">+{list.length - 3} more</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
