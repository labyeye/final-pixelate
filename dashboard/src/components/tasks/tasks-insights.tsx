"use client";

import { useMemo } from "react";
import { eachDayOfInterval, format, subDays, isSameDay } from "date-fns";
import type { Task } from "@/lib/task-models";
import { PRIORITIES, STATUSES, isClosed, isOverdue, taskId } from "./task-meta";

const Box = ({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) => (
  <div className={`border-2 border-black bg-card p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] ${className}`}>
    <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-muted-foreground">{title}</h3>
    {children}
  </div>
);
const Bar = ({ label, n, max, cls }: { label: string; n: number; max: number; cls: string }) => (
  <div className="mb-2">
    <div className="mb-0.5 flex justify-between text-xs font-bold"><span>{label}</span><span>{n}</span></div>
    <div className="h-3 border border-black bg-muted">
      <div className={`h-full transition-all duration-700 ${cls}`} style={{ width: `${max ? (n / max) * 100 : 0}%` }} />
    </div>
  </div>
);

/** Charts are plain divs: the data is a handful of counts, no chart library needed. */
export function TasksInsights({ tasks, onOpen }: { tasks: Task[]; onOpen: (t: Task) => void }) {
  const live = tasks.filter((t) => t.status !== "archived");
  const s = useMemo(() => {
    const done = live.filter((t) => t.status === "completed").length;
    const overdue = live.filter(isOverdue);
    const days = eachDayOfInterval({ start: subDays(new Date(), 13), end: new Date() });
    const trend = days.map((d) => ({
      d,
      made: live.filter((t) => t.createdAt && isSameDay(new Date(t.createdAt), d)).length,
      done: live.filter((t) => t.status === "completed" && (t.updates || []).some((u) => u.status === "completed" && isSameDay(new Date(u.at), d))).length,
    }));
    const load = new Map<string, { open: number; done: number }>();
    for (const t of live) {
      const k = t.assigneeName || "Unassigned";
      const c = load.get(k) ?? { open: 0, done: 0 };
      isClosed(t) ? c.done++ : c.open++;
      load.set(k, c);
    }
    return { done, overdue, trend, load: [...load.entries()].sort((a, b) => b[1].open - a[1].open).slice(0, 8) };
  }, [live]);

  const pct = live.length ? Math.round((s.done / live.length) * 100) : 0;
  const maxTrend = Math.max(1, ...s.trend.map((x) => Math.max(x.made, x.done)));
  const maxLoad = Math.max(1, ...s.load.map(([, c]) => c.open + c.done));

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Box title="Completion">
        <div className="text-5xl font-black">{pct}%</div>
        <div className="mt-2 h-4 border-2 border-black bg-muted"><div className="h-full bg-green-500 transition-all duration-700" style={{ width: `${pct}%` }} /></div>
        <p className="mt-2 text-xs font-bold text-muted-foreground">{s.done} of {live.length} tasks completed - {s.overdue.length} overdue</p>
      </Box>
      <Box title="By status">
        {STATUSES.map((st) => <Bar key={st.id} label={st.label} n={live.filter((t) => t.status === st.id).length} max={live.length} cls={st.bar} />)}
      </Box>
      <Box title="By priority">
        {PRIORITIES.map((p) => <Bar key={p.id} label={p.label} n={live.filter((t) => (t.priority || "medium") === p.id).length} max={live.length} cls={p.bar} />)}
      </Box>

      <Box title="Last 14 days: created vs completed" className="lg:col-span-2">
        <div className="flex h-36 items-end gap-1.5">
          {s.trend.map((x) => (
            <div key={x.d.toISOString()} className="flex flex-1 flex-col items-center gap-1" title={`${format(x.d, "d MMM")}: ${x.made} created, ${x.done} completed`}>
              <div className="flex h-28 w-full items-end gap-0.5">
                <div className="flex-1 border border-black bg-blue-500 transition-all duration-700" style={{ height: `${(x.made / maxTrend) * 100}%` }} />
                <div className="flex-1 border border-black bg-green-500 transition-all duration-700" style={{ height: `${(x.done / maxTrend) * 100}%` }} />
              </div>
              <span className="text-[9px] font-bold text-muted-foreground">{format(x.d, "d")}</span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-4 text-[11px] font-bold"><span><i className="mr-1 inline-block h-2 w-2 bg-blue-500" />Created</span><span><i className="mr-1 inline-block h-2 w-2 bg-green-500" />Completed</span></div>
      </Box>
      <Box title="Team workload">
        {s.load.length === 0 && <p className="text-xs text-muted-foreground">No assigned tasks yet.</p>}
        {s.load.map(([name, c]) => <Bar key={name} label={`${name} (${c.done} done)`} n={c.open} max={maxLoad} cls="bg-[#FF751F]" />)}
      </Box>

      <Box title={`Overdue (${s.overdue.length})`} className="lg:col-span-3">
        {s.overdue.length === 0 ? <p className="text-sm font-bold text-green-700">Nothing overdue. 🎉</p> : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {s.overdue.slice(0, 9).map((t) => (
              <button key={taskId(t)} onClick={() => onOpen(t)} className="border-2 border-red-600 bg-red-50 p-2 text-left text-sm font-bold text-black transition-transform hover:-translate-y-0.5">
                <div className="truncate">{t.title}</div>
                <div className="text-[11px] text-red-700">{t.assigneeName || "Unassigned"} - due {format(new Date(t.dueDate!), "d MMM")}</div>
              </button>
            ))}
          </div>
        )}
      </Box>
    </div>
  );
}
