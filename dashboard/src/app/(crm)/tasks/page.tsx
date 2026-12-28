"use client";

import { LoadingMore } from "@/components/ui/skeletons";
import { useList } from "@/hooks/use-list";
import { searchText, useSearch } from "@/hooks/use-search";
import { TableRowsSkeleton, CardListSkeleton } from "@/components/ui/skeletons";
import { apiFetch } from "@/lib/api-fetch";
import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Task } from "@/lib/task-models";
import {
  Search, Calendar as CalendarIcon, ListTodo, CheckCircle2, Activity, AlertTriangle,
  Columns3, Table2, CalendarDays, BarChart3, Paperclip, Bell,
} from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TaskCreationModal } from "@/components/dashboard/task-creation-modal";
import { TaskDetailModal } from "@/components/dashboard/task-detail-modal";
import { TasksCalendar } from "@/components/tasks/tasks-calendar";
import { TasksInsights } from "@/components/tasks/tasks-insights";
import { PRIORITIES, STATUSES, isOverdue, priorityOf, statusOf, taskId } from "@/components/tasks/task-meta";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { trendOf } from "@/lib/trend";

type View = "board" | "list" | "calendar" | "insights";
const VIEWS: { id: View; label: string; icon: typeof Columns3 }[] = [
  { id: "board", label: "Board", icon: Columns3 },
  { id: "list", label: "List", icon: Table2 },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "insights", label: "Insights", icon: BarChart3 },
];

export default function TasksPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [view, setView] = useState<View>("board");
  const [selected, setSelected] = useState<Task | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createDue, setCreateDue] = useState<Date | undefined>();
  const [error, setError] = useState("");

  const userId = user && user.role !== "admin" ? String(user.id ?? (user as any)._id ?? "") : null;
  const { rows: tasks, setRows: setTasks, reload: load, ready, complete, loadingMore } = useList<Task>(
    !user ? null : userId ? `/api/tasks?userId=${encodeURIComponent(userId)}` : "/api/tasks",
  );

  // Remember the last view; ?open=<id> opens a task, ?new=1[&due=yyyy-mm-dd] opens the create form.
  useEffect(() => {
    const v = localStorage.getItem("tasks-view") as View | null;
    if (v && VIEWS.some((x) => x.id === v)) setView(v);
  }, []);
  const changeView = (v: View) => {
    setView(v);
    localStorage.setItem("tasks-view", v);
  };

  useEffect(() => {
    window.addEventListener("task:created", load);
    return () => window.removeEventListener("task:created", load);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  useEffect(() => {
    if (!tasks.length && !new URLSearchParams(location.search).get("new")) return;
    const q = new URLSearchParams(location.search);
    const open = q.get("open");
    if (open) {
      const t = tasks.find((x) => taskId(x) === open);
      if (t) {
        setSelected(t);
        setDetailOpen(true);
        history.replaceState(null, "", "/tasks");
      }
    }
    if (q.get("new")) {
      const due = q.get("due");
      setCreateDue(due ? new Date(`${due}T09:00:00`) : undefined);
      setCreateOpen(true);
      history.replaceState(null, "", "/tasks");
    }
  }, [tasks]);

  const live = tasks.filter((t) => t.status !== "archived");
  const found = useSearch(tasks, (t) => searchText(t.title, t.projectTitle, t.assigneeName, ...(t.tags || [])), search);
  const shown = useMemo(
    () =>
      found.filter(
        (t) =>
          t.status !== "archived" &&
          (priority === "all" || (t.priority || "medium") === priority) &&
          (status === "all" || t.status === status),
      ),
    [found, priority, status],
  );

  const open = (t: Task) => {
    setSelected(t);
    setDetailOpen(true);
  };
  const actor = user ? { id: String(user.id ?? (user as any)._id ?? ""), name: user.name ?? "", role: user.role ?? "staff" } : null;

  // Optimistic: move the card now, roll back if the server refuses.
  const reschedule = async (t: Task, day: Date) => {
    const prev = tasks;
    const due = t.dueDate ? new Date(t.dueDate) : new Date(day);
    const next = new Date(day);
    next.setHours(due.getHours() || 9, due.getMinutes(), 0, 0);
    setTasks((p) => p.map((x) => (taskId(x) === taskId(t) ? { ...x, dueDate: next.toISOString() } : x)));
    const res = await apiFetch(`/api/tasks/${taskId(t)}`, {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dueDate: next.toISOString() }),
    });
    if (!res.ok) {
      setTasks(prev);
      setError("You can only reschedule your own tasks.");
      setTimeout(() => setError(""), 3000);
    }
  };

  const count = (s: string) => live.filter((t) => t.status === s).length;

  return (
    <div className="flex flex-col gap-5 font-sans text-foreground">
      <div className="flex items-center gap-3">
        <span className="text-4xl">☑️</span>
        <h1 className="text-4xl font-black tracking-tight">Tasks</h1>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard loading={!complete} icon={ListTodo} label="TOTAL TASKS" trend={trendOf(live)} value={live.length} sub={`${shown.length} matching`} iconVariant="primary" />
        <StatCard loading={!complete} icon={Activity} label="IN PROGRESS" trend={trendOf(live.filter((t) => t.status === "in-progress"))} value={count("in-progress")} sub="active" iconVariant="primary" />
        <StatCard loading={!complete} icon={CheckCircle2} label="COMPLETED" trend={trendOf(live.filter((t) => t.status === "completed"), undefined, (t: any) => t.completedAt ?? t.updatedAt ?? t.createdAt)} value={count("completed")} sub={`${count("done")} awaiting review`} color="#16A34A" />
        <StatCard loading={!complete} icon={AlertTriangle} label="OVERDUE" trend={trendOf(live.filter(isOverdue), undefined, (t) => new Date(t.dueDate!).getTime() + 86_400_000)} upIsBad value={live.filter(isOverdue).length} sub="need attention" color="#DC2626" />
      </div>

      <LoadingMore show={loadingMore} />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 border-2 border-black pl-8" />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-9 w-[150px] border-2 border-black font-bold"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger className="h-9 w-[140px] border-2 border-black font-bold"><SelectValue placeholder="Priority" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              {PRIORITIES.map((p) => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex border-2 border-black bg-card shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                onClick={() => changeView(v.id)}
                className={cn("flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase transition-colors", view === v.id ? "bg-[#024BAB] text-white" : "hover:bg-muted")}
              >
                <v.icon className="h-3.5 w-3.5" /><span className="hidden sm:inline">{v.label}</span>
              </button>
            ))}
          </div>
          <TaskCreationModal actor={actor} open={createOpen} onOpenChange={(v) => { setCreateOpen(v); if (!v) setCreateDue(undefined); }} defaultDue={createDue} />
        </div>
      </div>

      {error && <p className="border-2 border-red-600 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{error}</p>}

      {view === "board" && (
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-[900px] gap-4">
            {STATUSES.map((s) => {
              const col = shown.filter((t) => t.status === s.id);
              return (
                <div key={s.id} className="nb-rise flex w-[280px] shrink-0 flex-col">
                  <div className="mb-2 flex items-center gap-2 px-1">
                    <span className={cn("border border-black px-2 py-0.5 text-xs font-black uppercase", s.chip)}>{s.label}</span>
                    <span className="text-xs font-bold text-muted-foreground">{col.length}</span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {col.map((t) => <TaskCard key={taskId(t)} task={t} onOpen={open} />)}
                    {!ready && <CardListSkeleton count={2} />}
                    {ready && col.length === 0 && <div className="border-2 border-dashed border-black/30 p-4 text-center text-xs text-muted-foreground">No tasks</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "list" && (
        <div className="nb-rise overflow-x-auto border-2 border-black bg-card shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <table className="app-table w-full min-w-[720px] text-sm">
            <thead className="border-b-2 border-black bg-muted/60 text-left text-[11px] font-black uppercase">
              <tr>{["Task", "Status", "Priority", "Assignee", "Project", "Due"].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
            </thead>
            <tbody>
              {!ready && <TableRowsSkeleton cols={6} />}
              {ready && shown.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No tasks match.</td></tr>}
              {shown.map((t) => (
                <tr key={taskId(t)} onClick={() => open(t)} className="cursor-pointer border-b border-black/10 transition-colors hover:bg-muted/50">
                  <td className="px-3 py-2 font-bold">
                    {t.title}
                    {(t.references?.length ?? 0) > 0 && <Paperclip className="ml-1 inline h-3 w-3 text-muted-foreground" />}
                    {(t.alerts?.length ?? 0) > 0 && <Bell className="ml-1 inline h-3 w-3 text-muted-foreground" />}
                  </td>
                  <td className="px-3 py-2"><span className={cn("px-1.5 py-0.5 text-[10px] font-black uppercase", statusOf(t.status).chip)}>{statusOf(t.status).label}</span></td>
                  <td className="px-3 py-2"><span className={cn("border px-1.5 py-0.5 text-[10px] font-bold", priorityOf(t.priority).chip)}>{priorityOf(t.priority).label}</span></td>
                  <td className="px-3 py-2">{t.assigneeName || "-"}</td>
                  <td className="px-3 py-2">{t.projectTitle || "-"}</td>
                  <td className={cn("px-3 py-2 font-bold", isOverdue(t) && "text-red-600")}>{t.dueDate ? format(new Date(t.dueDate), "d MMM yyyy") : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view === "calendar" && (
        <TasksCalendar
          tasks={shown}
          onOpen={open}
          onCreate={(d) => { setCreateDue(d); setCreateOpen(true); }}
          onReschedule={reschedule}
        />
      )}

      {view === "insights" && <TasksInsights tasks={live} onOpen={open} />}

      <TaskDetailModal
        task={selected}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        actor={actor}
        onUpdated={(u) => {
          setTasks((p) => p.map((t) => (taskId(t) === taskId(u) ? { ...t, ...u } : t)));
          setSelected(u);
        }}
      />
    </div>
  );
}

function TaskCard({ task, onOpen }: { task: Task; onOpen: (t: Task) => void }) {
  const overdue = isOverdue(task);
  return (
    <button
      onClick={() => onOpen(task)}
      className={cn(
        "nb-rise flex flex-col gap-2 border-2 border-black bg-card p-3 text-left shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] transition-all hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]",
        overdue && "border-red-600",
      )}
    >
      <span className="text-sm font-bold">{task.title}</span>
      <div className="flex flex-wrap gap-1.5">
        {task.projectTitle && <span className="max-w-[120px] truncate border border-blue-200 bg-blue-100 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">{task.projectTitle}</span>}
        <span className={cn("border px-1.5 py-0.5 text-[10px] font-bold", priorityOf(task.priority).chip)}>{priorityOf(task.priority).label}</span>
        {task.tags?.map((tag) => <span key={tag} className="border border-purple-200 bg-purple-100 px-1.5 py-0.5 text-[10px] font-medium text-purple-700">{tag}</span>)}
      </div>
      <div className="flex items-center justify-between border-t border-black/10 pt-2 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          {task.assigneeName && (
            <Avatar className="h-4 w-4"><AvatarImage src={task.assigneeAvatar} /><AvatarFallback className="bg-orange-200 text-[8px] text-orange-800">{task.assigneeName[0]}</AvatarFallback></Avatar>
          )}
          {task.dueDate && <span className={cn("flex items-center gap-1", overdue && "font-black text-red-600")}><CalendarIcon className="h-3 w-3" />{format(new Date(task.dueDate), "MMM d")}</span>}
        </span>
        <span className="flex items-center gap-1.5">
          {(task.references?.length ?? 0) > 0 && <span className="flex items-center gap-0.5"><Paperclip className="h-3 w-3" />{task.references!.length}</span>}
          {(task.alerts?.length ?? 0) > 0 && <Bell className="h-3 w-3" />}
        </span>
      </div>
    </button>
  );
}
