"use client";
import { Skeleton } from "@/components/ui/skeleton";
import { useList } from "@/hooks/use-list";
import { DashboardSkeleton, ListSkeleton, StatCardsSkeleton, TableRowsSkeleton } from "@/components/ui/skeletons";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { useRef } from "react";
import NextLink from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import type { Project, Quotation } from "@/lib/data";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TrendsSection } from "@/components/dashboard/trends-section";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Briefcase,
  IndianRupee,
  CalendarDays,
  ListTodo,
  TrendingUp,
  User,
  Settings,
  CheckCircle2,
  TrendingDown,
  DollarSign,
  Building2,
  CreditCard,
  BarChart3,
} from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { navGroups, defaultStaffAllowed } from "@/lib/nav-config";
import { PageHeader } from "@/components/layout/page-header";
import { DashboardTasks } from "@/components/tasks/dashboard-calendar";
import { formatCurrencyWeb } from "@/lib/currency";
import { formatDate } from "@/lib/format-date";
import { getInvoicePaymentSummary } from "@/lib/invoice-payments";
import { getStatusPresentation } from "@/lib/status-presentation";
import { dueChanges, paidChanges, trendOfChanges } from "@/lib/trend";

function DashboardLoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Card className="border-2 border-black">
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl">Dashboard data unavailable</h1>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="w-fit border-2 border-black bg-white px-3 py-2 text-sm shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
        >
          Retry
        </button>
      </CardContent>
    </Card>
  );
}

function AttentionList({
  title,
  emptyText,
  href,
  items,
  loading,
}: {
  title: string;
  emptyText: string;
  href: string;
  loading?: boolean;
  items: Array<{
    id: string;
    title: string;
    detail: string;
    amount?: string;
    urgent?: boolean;
  }>;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm">{title}</h3>
        <NextLink className="text-xs underline underline-offset-2" href={href}>
          View all
        </NextLink>
      </div>
      {loading ? (
        <ListSkeleton count={3} className="p-0" />
      ) : items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-3 border-l-2 border-amber-500 pl-2 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate">{item.title}</p>
                <p className={item.urgent ? "text-red-700" : "text-muted-foreground"}>
                  {item.detail}
                </p>
              </div>
              {item.amount && (
                <span className="shrink-0 tabular-nums">{item.amount}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      )}
    </div>
  );
}

function formatCount(value: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value);
}

function formatCountOrDash(value: unknown) {
  const count = optionalNumber(value);
  return Number.isFinite(count) ? formatCount(count) : "—";
}

function optionalNumber(value: unknown) {
  if (value === null || value === undefined || value === "") return Number.NaN;
  const number = Number(value);
  return Number.isFinite(number) ? number : Number.NaN;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function AnimatedNumber({
  value,
  duration = 800,
  currency = false,
}: {
  value: number;
  duration?: number;
  currency?: boolean;
}) {
  const ref = useRef<number | null>(null);
  const [display, setDisplay] = useState<number>(0);
  useEffect(() => {
    let start: number | null = null;
    const to = Number(value || 0);
    if (to === 0) {
      setDisplay(0);
      return;
    }
    const step = (ts: number) => {
      if (!start) start = ts;
      const elapsed = Math.min(duration, ts - start);
      const cur = Math.round((elapsed / duration) * to);
      setDisplay(cur);
      if (elapsed < duration) ref.current = requestAnimationFrame(step);
    };
    ref.current = requestAnimationFrame(step);
    return () => {
      if (ref.current) cancelAnimationFrame(ref.current as any);
    };
  }, [value, duration]);
  return (
    <>{currency ? formatCurrencyWeb(display, "summary") : display}</>
  );
}

const SectionHeader = ({ icon: Icon, title }: { icon: any; title: string }) => (
  <div className="bg-[#1a3a8f] text-white py-3 px-4 flex items-center gap-2">
    <Icon className="w-4 h-4" />
    <span className="text-sm font-black tracking-widest">{title}</span>
  </div>
);

function StatusBadge({
  status,
  className,
}: {
  status?: string | null;
  className: string;
}) {
  const presentation = getStatusPresentation(status);
  return (
    <span className={cn(className, presentation.className)}>
      {presentation.label}
    </span>
  );
}

// ─── Tab content components ───────────────────────────────────────────────────

function OverviewTab({
  user,
  myProjects,
  myTasks,
  earningsByProject,
  totalEarnings,
  projInProgress,
  projCompleted,
}: any) {
  const taskDone = myTasks.filter(
    (t: any) => t.status === "COMPLETED" || t.status === "DONE",
  ).length;
  const taskPending = myTasks.filter(
    (t: any) =>
      t.status === "PENDING" ||
      t.status === "TODO" ||
      t.status === "IN_PROGRESS" ||
      t.status === "IN PROGRESS",
  ).length;
  const taskOverdue = myTasks.filter((t: any) => {
    if (!t.dueDate) return false;
    return (
      new Date(t.dueDate) < new Date() &&
      t.status !== "COMPLETED" &&
      t.status !== "DONE"
    );
  }).length;

  const joinedDate = formatDate(user?.createdAt);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left col */}
      <div className="space-y-4">
        <Card className="border-2 border-black">
          <SectionHeader icon={User} title="Personal Information" />
          <CardContent className="p-0">
            {[
              { label: "Full Name", value: user?.name || "—" },
              { label: "Email", value: user?.email || "—" },
              {
                label: "Role",
                value: user?.role
                  ? user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase()
                  : "—",
              },
              { label: "Job Role", value: user?.jobRole || "—" },
              { label: "Joined", value: joinedDate },
            ].map(({ label, value }) => (
              <div
                key={label}
                className="px-4 py-3 border-b border-gray-100 last:border-0"
              >
                <p className="text-xs font-semibold text-muted-foreground tracking-wide">
                  {label}
                </p>
                <p className="font-bold text-sm mt-0.5">{value}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <SectionHeader icon={TrendingUp} title="Task Summary" />
          <CardContent className="p-0">
            {[
              {
                label: "Total Tasks",
                value: myTasks.length,
                color: "text-foreground",
              },
              {
                label: "Completed",
                value: taskDone,
                color: "text-green-600",
              },
              {
                label: "In Progress / Pending",
                value: taskPending,
                color: "text-blue-600",
              },
              {
                label: "Overdue",
                value: taskOverdue,
                color: "text-red-500",
              },
            ].map(({ label, value, color }) => (
              <div
                key={label}
                className="px-4 py-3 border-b border-gray-100 last:border-0 flex justify-between items-center"
              >
                <p className="text-xs font-semibold text-muted-foreground tracking-wide">
                  {label}
                </p>
                <p className={cn("font-black text-xl", color)}>{value}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Right col */}
      <div className="lg:col-span-2 space-y-6">
        <div className="grid grid-cols-3 gap-4">
          {[
            {
              label: "My Projects",
              value: myProjects.length,
              sub: `${projInProgress} in progress`,
              accent: "border-l-blue-500",
            },
            {
              label: "Completed",
              value: projCompleted,
              sub: `${myProjects.length - projCompleted} remaining`,
              accent: "border-l-green-500",
            },
            {
              label: "Total Earnings",
              value: formatCurrencyWeb(totalEarnings, "summary"),
              sub: `across ${earningsByProject.filter((e: any) => e.payout > 0).length} projects`,
              accent: "border-l-[#1a3a8f]",
            },
          ].map(({ label, value, sub, accent }) => (
            <Card
              key={label}
              className={cn("border-2 border-black border-l-4", accent)}
            >
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-muted-foreground tracking-wide mb-2">
                  {label}
                </p>
                <p className="text-3xl font-black">{value}</p>
                <p className="text-xs text-muted-foreground mt-1 font-bold">
                  {sub}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-2 border-black">
          <SectionHeader icon={Briefcase} title="My Assigned Projects" />
          <CardContent className="p-0">
            {myProjects.length === 0 ? (
              <p className="text-sm text-muted-foreground p-4">
                No projects assigned yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="text-xs font-bold tracking-wide">
                      Project
                    </TableHead>
                    <TableHead className="text-xs font-bold tracking-wide">
                      Client
                    </TableHead>
                    <TableHead className="text-xs font-bold tracking-wide">
                      Status
                    </TableHead>
                    <TableHead className="text-xs font-bold tracking-wide text-right">
                      Payout
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {earningsByProject.map((p: any, i: number) => (
                    <TableRow key={i}>
                      <TableCell className="font-bold text-sm">
                        {p.title}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {p.client}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={p.status}
                          className="text-[10px] font-black px-2 py-0.5 rounded border"
                        />
                      </TableCell>
                      <TableCell className="text-right font-black">
                        {p.payout > 0 ? formatCurrencyWeb(p.payout) : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <SectionHeader icon={ListTodo} title="Recent Tasks" />
          <CardContent className="p-0">
            {myTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground p-4">
                No tasks assigned yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="text-xs font-bold tracking-wide">
                      Task
                    </TableHead>
                    <TableHead className="text-xs font-bold tracking-wide">
                      Status
                    </TableHead>
                    <TableHead className="text-xs font-bold tracking-wide">
                      Priority
                    </TableHead>
                    <TableHead className="text-xs font-bold tracking-wide text-right">
                      Due Date
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {myTasks.slice(0, 8).map((t: any, i: number) => {
                    const isOverdue =
                      t.dueDate &&
                      new Date(t.dueDate) < new Date() &&
                      t.status !== "COMPLETED" &&
                      t.status !== "DONE";
                    return (
                      <TableRow key={i}>
                        <TableCell className="font-bold text-sm">
                          {t.title}
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            status={t.status || "TODO"}
                            className="text-xs font-bold px-2 py-0.5 rounded border"
                          />
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "text-xs font-bold px-2 py-0.5 rounded border",
                              t.priority === "HIGH"
                                ? "bg-red-100 text-red-700 border-red-300"
                                : t.priority === "MEDIUM"
                                  ? "bg-yellow-100 text-yellow-700 border-yellow-300"
                                  : "bg-gray-100 text-gray-600 border-gray-300",
                            )}
                          >
                            {getStatusPresentation(t.priority || "Low").label}
                          </span>
                        </TableCell>
                        <TableCell
                          className={cn(
                            "text-right text-sm font-bold",
                            isOverdue ? "text-red-500" : "",
                          )}
                        >
                          {formatDate(t.dueDate)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MyProjectsTab({ earningsByProject, myProjects }: any) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {(["BACKLOG", "IN PROGRESS", "IN REVIEW", "COMPLETED"] as string[]).map(
          (s) => {
            const count = myProjects.filter(
              (p: any) => (p.status || "BACKLOG") === s,
            ).length;
            return (
              <Card key={s} className="border-2 border-black">
                <CardContent className="p-4">
                  <p className="text-xs font-semibold text-muted-foreground tracking-wide mb-2">
                    {getStatusPresentation(s).label}
                  </p>
                  <p
                    className={cn(
                      "text-3xl font-black",
                      s === "COMPLETED"
                        ? "text-green-600"
                        : s === "IN PROGRESS"
                          ? "text-blue-600"
                          : s === "IN REVIEW"
                            ? "text-yellow-600"
                            : "text-gray-500",
                    )}
                  >
                    {count}
                  </p>
                </CardContent>
              </Card>
            );
          },
        )}
      </div>

      <Card className="border-2 border-black">
        <SectionHeader icon={Briefcase} title="All My Projects" />
        <CardContent className="p-0">
          {myProjects.length === 0 ? (
            <p className="text-sm text-muted-foreground p-6">
              No projects assigned to you yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-xs font-bold tracking-wide">
                    Project
                  </TableHead>
                  <TableHead className="text-xs font-bold tracking-wide">
                    Client
                  </TableHead>
                  <TableHead className="text-xs font-bold tracking-wide">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-bold tracking-wide">
                    Deadline
                  </TableHead>
                  <TableHead className="text-xs font-bold tracking-wide text-right">
                    Payout
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {earningsByProject.map((p: any, i: number) => (
                  <TableRow key={i}>
                    <TableCell className="font-bold">{p.title}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {p.client}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={p.status}
                        className="text-[10px] font-black px-2 py-0.5 rounded border"
                      />
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatDate(p.deadline)}
                    </TableCell>
                    <TableCell className="text-right font-black">
                      {p.payout > 0 ? formatCurrencyWeb(p.payout) : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MyTasksTab({ myTasks }: { myTasks: any[] }) {
  const [filter, setFilter] = useState("ALL");
  const statuses = [
    "ALL",
    "TODO",
    "IN PROGRESS",
    "IN_PROGRESS",
    "PENDING",
    "COMPLETED",
    "DONE",
  ];
  const displayStatuses = [
    "ALL",
    "TODO",
    "IN PROGRESS",
    "PENDING",
    "COMPLETED",
    "DONE",
  ];

  const filtered =
    filter === "ALL"
      ? myTasks
      : myTasks.filter(
          (t) =>
            t.status === filter ||
            (filter === "IN PROGRESS" && t.status === "IN_PROGRESS"),
        );

  const overdue = myTasks.filter(
    (t) =>
      t.dueDate &&
      new Date(t.dueDate) < new Date() &&
      t.status !== "COMPLETED" &&
      t.status !== "DONE",
  ).length;

  return (
    <div className="space-y-5">
      {/* Summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total", value: myTasks.length, color: "text-foreground" },
          {
            label: "Completed",
            value: myTasks.filter(
              (t) => t.status === "COMPLETED" || t.status === "DONE",
            ).length,
            color: "text-green-600",
          },
          {
            label: "Pending",
            value: myTasks.filter(
              (t) =>
                t.status === "PENDING" ||
                t.status === "TODO" ||
                t.status === "IN_PROGRESS" ||
                t.status === "IN PROGRESS",
            ).length,
            color: "text-blue-600",
          },
          { label: "Overdue", value: overdue, color: "text-red-500" },
        ].map(({ label, value, color }) => (
          <Card key={label} className="border-2 border-black">
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground tracking-wide mb-1">
                {label}
              </p>
              <p className={cn("text-3xl font-black", color)}>{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 flex-wrap">
        {displayStatuses.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={cn(
              "text-xs font-bold px-3 py-1.5 border-2 tracking-wide transition-colors",
              filter === s
                ? "bg-[#1a3a8f] text-white border-[#1a3a8f]"
                : "border-black text-muted-foreground hover:bg-muted",
            )}
          >
            {s === "ALL" ? "All" : getStatusPresentation(s).label}
          </button>
        ))}
      </div>

      <Card className="border-2 border-black">
        <SectionHeader icon={ListTodo} title="My Tasks" />
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground p-6">No tasks found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-xs font-bold tracking-wide">
                    Task
                  </TableHead>
                  <TableHead className="text-xs font-bold tracking-wide">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-bold tracking-wide">
                    Priority
                  </TableHead>
                  <TableHead className="text-xs font-bold tracking-wide text-right">
                    Due Date
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((t: any, i: number) => {
                  const isOverdue =
                    t.dueDate &&
                    new Date(t.dueDate) < new Date() &&
                    t.status !== "COMPLETED" &&
                    t.status !== "DONE";
                  return (
                    <TableRow key={i}>
                      <TableCell className="font-bold">{t.title}</TableCell>
                      <TableCell>
                        <StatusBadge
                          status={t.status || "TODO"}
                          className="text-xs font-bold px-2 py-0.5 rounded border"
                        />
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "text-xs font-bold px-2 py-0.5 rounded border",
                            t.priority === "HIGH"
                              ? "bg-red-100 text-red-700 border-red-300"
                              : t.priority === "MEDIUM"
                                ? "bg-yellow-100 text-yellow-700 border-yellow-300"
                                : "bg-gray-100 text-gray-600 border-gray-300",
                          )}
                        >
                          {getStatusPresentation(t.priority || "Low").label}
                        </span>
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right text-sm font-bold",
                          isOverdue ? "text-red-500" : "",
                        )}
                      >
                        {formatDate(t.dueDate)}
                        {isOverdue && (
                          <span className="ml-1 text-xs text-red-500 font-bold">
                            Overdue
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

const expenseStatusColor: Record<string, string> = {
  PAID: "bg-green-100 text-green-700 border-green-300",
  PENDING: "bg-yellow-100 text-yellow-700 border-yellow-300",
  CANCELLED: "bg-red-100 text-red-700 border-red-300",
};

function EarningsTab({
  salaryEntries,
  totalEarnings,
}: {
  salaryEntries: any[];
  totalEarnings: number;
}) {
  const paid = salaryEntries.filter(
    (p) => p.status === "paid" && p.payout > 0,
  );
  const pending = salaryEntries.filter(
    (p) => p.status === "pending" && p.payout > 0,
  );
  const paidTotal = paid.reduce((s, p) => s + p.payout, 0);
  const pendingTotal = pending.reduce((s, p) => s + p.payout, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Total Earnings",
            value: formatCurrencyWeb(totalEarnings, "summary"),
            color: "text-[#1a3a8f]",
            accent: "border-l-[#1a3a8f]",
          },
          {
            label: "Paid",
            value: formatCurrencyWeb(paidTotal, "summary"),
            color: "text-green-600",
            accent: "border-l-green-500",
          },
          {
            label: "Pending",
            value: formatCurrencyWeb(pendingTotal, "summary"),
            color: "text-yellow-600",
            accent: "border-l-yellow-500",
          },
        ].map(({ label, value, color, accent }) => (
          <Card
            key={label}
            className={cn("border-2 border-black border-l-4", accent)}
          >
            <CardContent className="p-5">
              <p className="text-xs font-semibold text-muted-foreground tracking-wide mb-2">
                {label}
              </p>
              <p className={cn("text-4xl font-black", color)}>{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-2 border-black">
        <SectionHeader
          icon={IndianRupee}
          title="Earnings Breakdown (From Expenses)"
        />
        <CardContent className="p-0">
          {salaryEntries.filter((e) => e.payout > 0).length === 0 ? (
            <p className="text-sm text-muted-foreground p-6">
              No salary entries recorded yet. Ask your admin to log your
              payouts via the Expenses section.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-xs font-bold tracking-wide">
                    Title
                  </TableHead>
                  <TableHead className="text-xs font-bold tracking-wide">
                    Linked Project
                  </TableHead>
                  <TableHead className="text-xs font-bold tracking-wide">
                    Date
                  </TableHead>
                  <TableHead className="text-xs font-bold tracking-wide">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-bold tracking-wide text-right">
                    Payout
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salaryEntries
                  .filter((e) => e.payout > 0)
                  .sort(
                    (a, b) =>
                      new Date(b.date || 0).getTime() -
                      new Date(a.date || 0).getTime(),
                  )
                  .map((p, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-bold">{p.title}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {p.linkedProjectTitle || "—"}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDate(p.date)}
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "text-xs font-bold px-2 py-0.5 rounded border",
                            expenseStatusColor[
                              String(p.status).toUpperCase()
                            ] || "bg-gray-100 text-gray-600 border-gray-300",
                          )}
                        >
                          {getStatusPresentation(p.status).label}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-black text-[#1a3a8f]">
                        {formatCurrencyWeb(p.payout)}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SettingsTab({ user }: { user: any }) {
  const allowedPages: string[] =
    Array.isArray(user?.allowedPages) && user.allowedPages.length > 0
      ? user.allowedPages
      : [];

  // Build a map of all nav items for quick lookup
  const allItems = navGroups.flatMap((g) =>
    g.items.map((item) => ({ ...item, group: g.title })),
  );

  // Filter to only those the user is allowed
  const allowed = allItems.filter((item) => allowedPages.includes(item.href));

  // Group them by nav group title
  const grouped = navGroups
    .map((g) => ({
      title: g.title,
      items: g.items.filter((item) => allowedPages.includes(item.href)),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6 max-w-2xl">
      <Card className="border-2 border-black">
        <SectionHeader icon={Settings} title="MY ACCESS & PERMISSIONS" />
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground mb-4">
            These are the pages and sections you have access to. Contact your
            admin to request additional access.
          </p>
          <div className="space-y-5">
            {grouped.map((group) => (
              <div key={group.title}>
                <p className="text-xs font-semibold tracking-wide text-muted-foreground mb-2">
                  {group.title}
                </p>
                <div className="space-y-1">
                  {group.items.map((item) => (
                    <div
                      key={item.href}
                      className="flex items-center gap-3 px-3 py-2 border border-gray-200 bg-green-50"
                    >
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      <item.icon className="w-4 h-4 text-muted-foreground shrink-0" />
                      <span className="font-bold text-sm">{item.label}</span>
                      <span className="ml-auto text-[10px] text-muted-foreground font-mono">
                        {item.href}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {allowed.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No specific pages assigned. Contact your admin.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="border-2 border-black">
        <SectionHeader icon={User} title="Account Settings" />
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground mb-3">
            To update your profile picture, name, email or password, visit your
            profile page.
          </p>
          <a
            href="/profile"
            className="inline-flex items-center gap-2 border-2 border-black bg-[#1a3a8f] text-white px-4 py-2 text-sm font-black hover:bg-[#152d6e] transition-colors"
          >
            <User className="w-4 h-4" />
            Go to Profile
          </a>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Staff Dashboard shell ────────────────────────────────────────────────────
function StaffDashboard({
  user,
  projects,
  tasks,
  clients,
  expenses,
}: {
  user: any;
  projects: any[];
  tasks: any[];
  clients: any[];
  expenses: any[];
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const uid = String(user?.id ?? user?._id ?? "");

  const myProjects = projects.filter((p) =>
    (p.assignees || []).some((a: any) => String(a.id ?? a._id ?? a) === uid),
  );

  const myTasks = tasks.filter(
    (t) => String(t.assigneeId ?? t.userId ?? "") === uid,
  );

  // Earnings are sourced from the Expenses collection ("salary" category
  // entries linked to this staff member), not from project payout fields.
  const mySalaryExpenses = expenses.filter(
    (e: any) =>
      e.category === "salary" && String(e.staffMemberId || "") === uid,
  );

  const salaryEntries = mySalaryExpenses.map((e: any) => ({
    title: e.title || "Salary",
    linkedProjectId: e.linkedProjectId || "",
    linkedProjectTitle: e.linkedProjectTitle || "",
    payout: Number(e.amount || 0),
    status: e.status || "pending",
    date: e.date || e.createdAt,
  }));

  const totalEarnings = salaryEntries
    .filter((e) => e.status !== "cancelled")
    .reduce((s, e) => s + e.payout, 0);

  const projectPayout = new Map<string, number>();
  for (const e of salaryEntries) {
    if (!e.linkedProjectId || e.status === "cancelled") continue;
    projectPayout.set(
      e.linkedProjectId,
      (projectPayout.get(e.linkedProjectId) || 0) + e.payout,
    );
  }

  const earningsByProject: {
    title: string;
    client: string;
    payout: number;
    status: string;
    deadline?: string;
  }[] = myProjects.map((p) => {
    const pid = String(p._id ?? p.id ?? "");
    const clientName =
      p.clientName ||
      clients.find(
        (c: any) => String(c._id ?? c.id) === String(p.clientId ?? p.client),
      )?.name ||
      "-";
    return {
      title: p.title || "Untitled",
      client: clientName,
      payout: projectPayout.get(pid) || 0,
      status: p.status || "BACKLOG",
      deadline: p.deadline || p.dueDate,
    };
  });

  const projInProgress = myProjects.filter(
    (p) => p.status === "IN PROGRESS",
  ).length;
  const projCompleted = myProjects.filter(
    (p) => p.status === "COMPLETED",
  ).length;

  const joinedDate = formatDate(user?.createdAt);

  const TABS = [
    { id: "overview", label: "Overview", icon: User },
    { id: "projects", label: "My Projects", icon: Briefcase },
    { id: "tasks", label: "My Tasks", icon: ListTodo },
    { id: "earnings", label: "Earnings", icon: IndianRupee },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="space-y-0 font-headline">
      {/* ── Hero Banner ── */}
      <div className="relative bg-[#1a3a8f] overflow-hidden">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg,transparent,transparent 10px,rgba(255,255,255,.15) 10px,rgba(255,255,255,.15) 11px)",
          }}
        />
        <div className="relative flex flex-col sm:flex-row items-center gap-5 px-6 py-5">
          <div className="shrink-0">
            <Avatar className="h-24 w-24 border-4 border-white shadow-xl">
              <AvatarImage
                src={user?.avatar || undefined}
                alt={user?.name}
                className="object-cover"
              />
              <AvatarFallback className="bg-white text-[#1a3a8f] text-4xl font-black">
                {user?.name?.charAt(0).toUpperCase() ?? "U"}
              </AvatarFallback>
            </Avatar>
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
              <h1 className="text-3xl font-black tracking-tight text-white">
                {user?.name || "Staff Member"}
              </h1>
              <span className="text-xs font-bold bg-green-400 text-green-900 px-2 py-0.5 tracking-wide">
                Active
              </span>
            </div>
            <p className="text-blue-200 text-sm font-bold mt-1 tracking-wide">
              {user?.jobRole || user?.role || "Staff"} ·{" "}
              {user?.role
                ? user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase()
                : "Staff"}
            </p>
          </div>

          <div className="flex gap-3 flex-wrap justify-center sm:justify-end">
            {[
              {
                icon: IndianRupee,
                label: "Earnings",
                value: formatCurrencyWeb(totalEarnings, "summary"),
                valueClass: "text-white",
              },
              {
                icon: CalendarDays,
                label: "Joined",
                value: joinedDate,
                valueClass: "text-white",
              },
              {
                icon: Briefcase,
                label: "Projects",
                value: myProjects.length,
                valueClass: "text-cyan-300",
              },
            ].map(({ icon: Icon, label, value, valueClass }) => (
              <div
                key={label}
                className="border-2 border-white/40 bg-white/10 text-white px-4 py-2 text-center min-w-[90px]"
              >
                <div className="flex items-center justify-center gap-1 text-blue-200 text-xs font-semibold mb-1 tracking-wide">
                  <Icon className="w-3 h-3" />
                  {label}
                </div>
                <p className={cn("text-base font-black", valueClass)}>
                  {value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Tab Bar ── */}
      <div className="flex border-b-2 border-black bg-white overflow-x-auto">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cn(
              "flex items-center gap-2 px-6 py-3 text-xs font-bold tracking-wide border-r-2 border-black whitespace-nowrap transition-colors",
              activeTab === id
                ? "bg-[#1a3a8f] text-white"
                : "text-muted-foreground hover:bg-muted",
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* ── Tab Content ── */}
      <div className="pt-6">
        {activeTab === "overview" && (
          <OverviewTab
            user={user}
            myProjects={myProjects}
            myTasks={myTasks}
            earningsByProject={earningsByProject}
            totalEarnings={totalEarnings}
            projInProgress={projInProgress}
            projCompleted={projCompleted}
          />
        )}
        {activeTab === "projects" && (
          <MyProjectsTab
            myProjects={myProjects}
            earningsByProject={earningsByProject}
          />
        )}
        {activeTab === "tasks" && <MyTasksTab myTasks={myTasks} />}
        {activeTab === "earnings" && (
          <EarningsTab
            salaryEntries={salaryEntries}
            totalEarnings={totalEarnings}
          />
        )}
        {activeTab === "settings" && <SettingsTab user={user} />}
      </div>
    </div>
  );
}

// ─── Admin Dashboard ──────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user } = useAuth();
  const isStaff = user?.role === "staff";

  // Each list fills its own part of the page as soon as it arrives.
  const lists = {
    projects: useList<Project>("/api/projects", { quiet: true }),
    invoices: useList<any>("/api/invoices", { quiet: true }),
    expenses: useList<any>("/api/expenses", { quiet: true }),
    quotations: useList<Quotation>("/api/quotations", { quiet: true }),
    team: useList<any>("/api/users/directory", { quiet: true }),
    tasks: useList<any>("/api/tasks", { quiet: true }),
    clients: useList<any>("/api/clients?slim=names", { quiet: true }),
  };
  const projects = lists.projects.rows;
  const invoices = lists.invoices.rows;
  const expenses = lists.expenses.rows;
  const quotations = lists.quotations.rows;
  const teamMembers = lists.team.rows;
  const tasks = lists.tasks.rows;
  const clients = lists.clients.rows;
  const all = Object.values(lists);
  const loading = all.some((l) => !l.complete);
  const dashboardError = all.find((l) => l.error)?.error ?? null;
  const reloadLists = useRef(() => {});
  reloadLists.current = () => all.forEach((l) => l.reload());
  const [nesthrStats, setNesthrStats] = useState<any>(null);
  const [nesthrLoading, setNesthrLoading] = useState(true);
  const [nesthrError, setNesthrError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    async function loadNestHrStats() {
      setNesthrLoading(true);
      setNesthrError(null);
      try {
        const response = await apiFetch("/api/nesthr-stats");
        const payload = await response.json();
        if (!response.ok || payload?.success === false) {
          throw new Error(
            payload?.error ||
              payload?.message ||
              `NestHR request failed (${response.status}).`,
          );
        }
        if (mounted) setNesthrStats(payload?.data ?? payload);
      } catch (error) {
        console.error("Failed to load NestHR dashboard data", error);
        if (mounted) {
          setNesthrStats(null);
          setNesthrError(
            error instanceof Error ? error.message : "Failed to load NestHR data.",
          );
        }
      } finally {
        if (mounted) setNesthrLoading(false);
      }
    }

    if (reloadKey) reloadLists.current();
    void loadNestHrStats();
    const handler = () => setReloadKey((key) => key + 1);
    window.addEventListener("data:changed", handler);
    return () => {
      mounted = false;
      window.removeEventListener("data:changed", handler);
    };
  }, [reloadKey]);

  const retry = () => setReloadKey((key) => key + 1);

  if (isStaff) {
    if (loading) {
      return <DashboardSkeleton />;
    }
    if (dashboardError) {
      return <DashboardLoadError message={dashboardError} onRetry={retry} />;
    }
    return (
      <StaffDashboard
        user={user}
        projects={projects}
        tasks={tasks}
        clients={clients}
        expenses={expenses}
      />
    );
  }

  if (dashboardError) {
    return <DashboardLoadError message={dashboardError} onRetry={retry} />;
  }

  const paidRevenue = invoices.reduce(
    (total, invoice) => total + getInvoicePaymentSummary(invoice).paid,
    0,
  );
  const activeInvoices = invoices.filter(
    (invoice) =>
      !["CANCELLED", "CANCELED"].includes(
        String(invoice.status).toUpperCase(),
      ),
  );
  const totalDue = activeInvoices.reduce(
    (total, invoice) => total + getInvoicePaymentSummary(invoice).due,
    0,
  );
  const totalExpense = expenses.reduce(
    (total, expense) => total + Number(expense.amount || 0),
    0,
  );
  const netProfit = paidRevenue - totalExpense;
  const revenueChanges = invoices.flatMap((i) => paidChanges(i, getInvoicePaymentSummary(i).paid));
  const expenseChanges = expenses.map((e: any) => ({ at: e.date || e.createdAt, by: Number(e.amount || 0) }));
  const activeProjectsCount = projects.filter(
    (project) => project.status === "IN PROGRESS",
  ).length;
  const openQuotationsCount = quotations.filter((quotation) =>
    ["PENDING", "SENT"].includes(String(quotation.status).toUpperCase()),
  ).length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const getTimestamp = (value: string | Date | undefined) => {
    if (!value) return Number.POSITIVE_INFINITY;
    const timestamp = new Date(value).getTime();
    return Number.isFinite(timestamp) ? timestamp : Number.POSITIVE_INFINITY;
  };
  const dueInvoices = activeInvoices
    .filter((invoice) => getInvoicePaymentSummary(invoice).due > 0)
    .sort((a, b) => getTimestamp(a.dueDate) - getTimestamp(b.dueDate));
  const overdueTasks = tasks
    .filter((task) => {
      const status = String(task.status || "")
        .toLowerCase()
        .replace(/[\s_-]+/g, "");
      return (
        !["completed", "done", "cancelled", "canceled", "archived"].includes(status) &&
        getTimestamp(task.dueDate) < today.getTime()
      );
    })
    .sort((a, b) => getTimestamp(a.dueDate) - getTimestamp(b.dueDate));
  const expiringSoon = Number(nesthrStats?.subscriptions?.expiringSoon);
  const hasExpiryData =
    nesthrStats?.subscriptions?.expiringSoon != null &&
    Number.isFinite(expiringSoon);
  const sortedInvoices = [...invoices].sort((a, b) => {
    const aTimestamp = getTimestamp(a.createdAt);
    const bTimestamp = getTimestamp(b.createdAt);
    if (!Number.isFinite(aTimestamp)) return Number.isFinite(bTimestamp) ? 1 : 0;
    if (!Number.isFinite(bTimestamp)) return -1;
    return bTimestamp - aTimestamp;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Financial position and follow-up items."
        actions={
          <button
            type="button"
            onClick={retry}
            className="border-2 border-black bg-white px-3 py-2 text-sm shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
          >
            Refresh
          </button>
        }
      />

      <section aria-labelledby="needs-attention-title" className="space-y-3">
        <h2 id="needs-attention-title" className="text-xl tracking-tight">
          Needs attention
        </h2>
        <Card className="border-2 border-black">
          <CardContent className="grid gap-4 p-4 md:grid-cols-3">
            <AttentionList
              title="Invoices due"
              loading={!lists.invoices.complete}
              emptyText="No outstanding invoices."
              href="/invoicing"
              items={dueInvoices.slice(0, 3).map((invoice) => {
                const isOverdue = getTimestamp(invoice.dueDate) < today.getTime();
                return {
                  id: String(invoice.id ?? invoice._id ?? invoice.invoiceNumber),
                  title:
                    invoice.invoiceNumber ??
                    invoice.id ??
                    invoice._id ??
                    "Invoice",
                  detail: `${isOverdue ? "Overdue" : "Due"} ${formatDate(invoice.dueDate)}`,
                  amount: formatCurrencyWeb(
                    getInvoicePaymentSummary(invoice).due,
                    "summary",
                  ),
                  urgent: isOverdue,
                };
              })}
            />
            <AttentionList
              title="Overdue tasks"
              loading={!lists.tasks.complete}
              emptyText="No overdue tasks."
              href="/tasks"
              items={overdueTasks.slice(0, 3).map((task) => ({
                id: String(task.id ?? task._id ?? task.title),
                title: task.title || "Untitled task",
                detail: `Due ${formatDate(task.dueDate)}`,
                urgent: true,
              }))}
            />
            <div className="space-y-2">
              <h3 className="text-sm">Subscriptions expiring</h3>
              {nesthrLoading ? (
                <ListSkeleton count={3} className="p-0" />
              ) : nesthrError ? (
                <div className="space-y-2">
                  <p className="text-sm text-red-700">
                    Expiry data could not be loaded.
                  </p>
                  <button
                    type="button"
                    onClick={retry}
                    className="text-sm underline underline-offset-2"
                  >
                    Retry
                  </button>
                </div>
              ) : hasExpiryData ? (
                expiringSoon > 0 ? (
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span>{formatCount(expiringSoon)} expiring within 30 days</span>
                    <NextLink
                      className="shrink-0 underline underline-offset-2"
                      href="/nest-hr"
                    >
                      View
                    </NextLink>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    None expiring within 30 days.
                  </p>
                )
              ) : (
                <p className="text-sm text-amber-800">
                  Expiry count is unavailable.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      <section
        aria-label="Financial summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard loading={!lists.invoices.complete}
          icon={IndianRupee}
          label="Revenue"
          value={formatCurrencyWeb(paidRevenue, "summary")}
          trend={trendOfChanges(revenueChanges)}
          sub="Payments received"
          color="#024BAB"
          className="bg-blue-50"
        />
        <StatCard loading={!lists.expenses.complete}
          icon={TrendingDown}
          label="Expense"
          value={formatCurrencyWeb(totalExpense, "summary")}
          trend={trendOfChanges(expenseChanges)}
          upIsBad
          sub="Recorded expenses"
          color="#FA731C"
        />
        <StatCard loading={!lists.invoices.complete || !lists.expenses.complete}
          icon={DollarSign}
          label="Net Profit"
          value={formatCurrencyWeb(netProfit, "summary")}
          trend={trendOfChanges([...revenueChanges, ...expenseChanges.map((c) => ({ ...c, by: -c.by }))])}
          sub="Received revenue less expenses"
          valueClassName={netProfit < 0 ? "text-red-600" : "text-green-700"}
        />
        <StatCard loading={!lists.invoices.complete}
          icon={CreditCard}
          label="Due"
          value={formatCurrencyWeb(totalDue, "summary")}
          trend={trendOfChanges(activeInvoices.flatMap((i) => { const { paid, due } = getInvoicePaymentSummary(i); return dueChanges(i, paid, due); }))}
          upIsBad
          sub="Outstanding invoice balances"
          color={totalDue > 0 ? "#DC2626" : "#024BAB"}
        />
      </section>

      <DashboardTasks />

      <section
        aria-label="Business counts"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {[
          { label: "Clients", value: clients.length, list: lists.clients },
          { label: "Projects", value: projects.length, list: lists.projects },
          { label: "Active projects", value: activeProjectsCount, list: lists.projects },
          { label: "Open quotes", value: openQuotationsCount, list: lists.quotations },
        ].map((item) => (
          <div key={item.label} className="border-2 border-black bg-white p-3">
            <p className="text-xs tracking-wide text-muted-foreground">
              {item.label}
            </p>
            <div className="mt-1 text-xl tabular-nums">{!item.list.complete ? <Skeleton className="h-7 w-12" /> : formatCount(item.value)}</div>
          </div>
        ))}
      </section>

      {nesthrError ? (
        <Card className="border-2 border-black">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg">NestHR overview unavailable</h2>
              <p className="text-sm text-muted-foreground">{nesthrError}</p>
            </div>
            <button
              type="button"
              onClick={retry}
              className="w-fit border-2 border-black bg-white px-3 py-2 text-sm shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
            >
              Retry
            </button>
          </CardContent>
        </Card>
      ) : nesthrLoading ? (
        <StatCardsSkeleton />
      ) : nesthrStats ? (
        <section className="space-y-3">
          <h2 className="text-xl tracking-tight">NestHR overview</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={Building2}
              label="Total tenants"
              value={formatCountOrDash(nesthrStats.companies?.total)}
              history={["nesthr-tenants", nesthrStats.companies?.total]}
              sub={`${formatCountOrDash(nesthrStats.companies?.newThisMonth)} new this month`}
            />
            <StatCard
              icon={CreditCard}
              label="Active subscriptions"
              value={formatCountOrDash(nesthrStats.subscriptions?.active)}
              history={["nesthr-active-subscriptions", nesthrStats.subscriptions?.active]}
              sub={
                hasExpiryData
                  ? `${formatCount(expiringSoon)} expiring within 30 days`
                  : "Expiry count unavailable"
              }
            />
            <StatCard
              icon={BarChart3}
              label="MRR"
              history={["nesthr-mrr", optionalNumber(nesthrStats.revenue?.mrr)]}
              value={formatCurrencyWeb(
                optionalNumber(nesthrStats.revenue?.mrr),
                "summary",
              )}
              sub="Monthly recurring revenue"
            />
            <StatCard
              icon={IndianRupee}
              label="Total revenue"
              history={["nesthr-revenue", optionalNumber(nesthrStats.revenue?.total)]}
              value={formatCurrencyWeb(
                optionalNumber(nesthrStats.revenue?.total),
                "summary",
              )}
              sub={`${formatCurrencyWeb(
                optionalNumber(nesthrStats.revenue?.thisMonth),
                "summary",
              )} this month`}
            />
          </div>
        </section>
      ) : null}

      {lists.invoices.complete && lists.clients.complete ? (
        <TrendsSection invoices={invoices} clients={clients} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
      )}

      <Card className="border-2 border-black">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg">Team</h2>
            <p className="text-sm text-muted-foreground">
              {lists.team.complete ? formatCount(teamMembers.length) : "..."} team members
            </p>
          </div>
          <NextLink
            href="/about-us-team"
            className="w-fit border-2 border-black bg-white px-3 py-2 text-sm shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
          >
            View team
          </NextLink>
        </CardContent>
      </Card>

      <Card className="border-2 border-black">
        <CardHeader>
          <CardTitle className="text-xl tracking-tight">Recent invoices</CardTitle>
          <CardDescription>
            Newest invoices and their outstanding status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice ID</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedInvoices.slice(0, 6).map((invoice) => {
                const payment = getInvoicePaymentSummary(invoice);
                const isCancelled = ["CANCELLED", "CANCELED"].includes(
                  String(invoice.status).toUpperCase(),
                );
                const displayStatus = isCancelled
                  ? "Cancelled"
                  : payment.due === 0
                    ? "Paid"
                    : payment.paid > 0
                      ? "Partial"
                      : getTimestamp(invoice.dueDate) < today.getTime()
                        ? "Overdue"
                        : "Due";
                const status = getStatusPresentation(displayStatus);
                return (
                  <TableRow key={invoice.id ?? invoice._id}>
                    <TableCell>
                      {invoice.invoiceNumber ?? invoice.id ?? invoice._id}
                    </TableCell>
                    <TableCell>
                      {invoice.clientName ||
                        invoice.client ||
                        clients.find(
                          (client) =>
                            String(client.id ?? client._id) ===
                            String(invoice.clientId),
                        )?.name ||
                        "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrencyWeb(payment.total)}
                    </TableCell>
                    <TableCell className="text-right">
                      <span
                        className={`inline-flex border px-2 py-0.5 text-xs ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!lists.invoices.ready && <TableRowsSkeleton cols={4} />}
              {lists.invoices.ready && sortedInvoices.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    No invoices yet. Create an invoice to see billing activity here.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
