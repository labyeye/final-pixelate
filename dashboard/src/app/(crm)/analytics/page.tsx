"use client";

import { apiFetch } from "@/lib/api-fetch";
import { useEffect, useMemo, useState } from "react";
import { useRef } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import { getInvoicePaymentSummary } from "@/lib/invoice-payments";
import { formatCurrencyWeb } from "@/lib/currency";
import { formatDate } from "@/lib/format-date";
import { getStatusPresentation } from "@/lib/status-presentation";
import { PageHeader } from "@/components/layout/page-header";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export default function AnalyticsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [team, setTeam] = useState<any[]>([]);
  const [servicesList, setServicesList] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const responses = await Promise.all([
          apiFetch("/api/projects"),
          apiFetch("/api/invoices"),
          apiFetch("/api/clients"),
          apiFetch("/api/team-members"),
          apiFetch("/api/services"),
          apiFetch("/api/expenses"),
        ]);
        const failedResponse = responses.find((response) => !response.ok);
        if (failedResponse) {
          const payload = await failedResponse.json();
          throw new Error(
            payload?.error ||
              `Analytics request failed (${failedResponse.status}).`,
          );
        }
        const datasets = await Promise.all(
          responses.map((response) => response.json()),
        );
        if (!mounted) return;
        if (!datasets.every(Array.isArray)) {
          throw new Error("Analytics data response was not a list.");
        }
        const [pJson, iJson, cJson, tJson, sJson, eJson] = datasets;
        setProjects(pJson);
        setInvoices(iJson);
        setClients(cJson);
        setTeam(tJson);
        setServicesList(sJson);
        setExpenses(eJson);
      } catch (error) {
        console.error("Failed to load analytics data", error);
        if (mounted) {
          setLoadError(
            error instanceof Error ? error.message : "Failed to load analytics data.",
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void load();
    return () => {
      mounted = false;
    };
  }, [reloadKey]);

  const totalProjects = projects.length;
  const totalInvoices = invoices.length;
  const billableInvoices = invoices.filter(
    (invoice) =>
      !["CANCELLED", "CANCELED"].includes(
        String(invoice.status).toUpperCase(),
      ),
  );
  const totalInvoiced = billableInvoices.reduce(
    (total, invoice) => total + getInvoicePaymentSummary(invoice).total,
    0,
  );
  const collected = invoices.reduce(
    (total, invoice) => total + getInvoicePaymentSummary(invoice).paid,
    0,
  );
  const pending = invoices
    .filter(
      (invoice) =>
        !["CANCELLED", "CANCELED"].includes(
          String(invoice.status).toUpperCase(),
        ),
    )
    .reduce(
      (total, invoice) => total + getInvoicePaymentSummary(invoice).due,
      0,
    );

  const totalExpenses = expenses.reduce(
    (s, ex) => s + Number(ex.amount || 0),
    0,
  );
  const expensesByCategory = expenses.reduce(
    (acc: Record<string, number>, ex) => {
      const cat = ex.category || "Uncategorized";
      acc[cat] = (acc[cat] || 0) + Number(ex.amount || 0);
      return acc;
    },
    {},
  );

  const staffCount = team.length;
  const serviceCategories = servicesList.length;
  const assignedCount = projects.reduce(
    (s, p) => s + ((p.assignees || []).length || 0),
    0,
  );

  const devEditorEarnings = useMemo(() => {
    const earnings: { developers: number; editors: number } = {
      developers: 0,
      editors: 0,
    };
    const byId: Record<string, any> = {};
    for (const member of team || [])
      byId[String(member._id ?? member.id)] = member;
    for (const p of projects || []) {
      for (const a of p.assignees || []) {
        const member = byId[String(a.id)];
        const payout = Number(a.payout || 0);
        if (!member) continue;
        const role = (member.role || "").toLowerCase();
        if (role.includes("developer")) earnings.developers += payout;
        if (role.includes("editor")) earnings.editors += payout;
      }
    }
    return earnings;
  }, [projects, team]);
  const monthlyRevenue = useMemo(() => {
    const now = new Date();
    const months: { month: string; invoiced: number; collected: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        month: `${MONTH_NAMES[d.getMonth()]} ${d
          .getFullYear()
          .toString()
          .slice(-2)}`,
        invoiced: 0,
        collected: 0,
      });
    }
    const monthIndexFor = (date: Date) => {
      const monthsAgo =
        (now.getFullYear() - date.getFullYear()) * 12 +
        (now.getMonth() - date.getMonth());
      return monthsAgo >= 0 && monthsAgo < 12 ? 11 - monthsAgo : -1;
    };
    for (const inv of invoices || []) {
      const invoiceDate = inv.createdAt ? new Date(inv.createdAt) : null;
      const isCancelled = ["CANCELLED", "CANCELED"].includes(
        String(inv.status).toUpperCase(),
      );
      if (
        !isCancelled &&
        invoiceDate &&
        !Number.isNaN(invoiceDate.getTime())
      ) {
        const idx = monthIndexFor(invoiceDate);
        if (idx >= 0) {
          months[idx].invoiced += getInvoicePaymentSummary(inv).total;
        }
      }

      if (Array.isArray(inv.paymentHistory) && inv.paymentHistory.length > 0) {
        for (const payment of inv.paymentHistory) {
          const paymentDate = payment.date ? new Date(payment.date) : null;
          if (!paymentDate || Number.isNaN(paymentDate.getTime())) continue;
          const idx = monthIndexFor(paymentDate);
          if (idx >= 0) {
            months[idx].collected += Number(payment.amount || 0);
          }
        }
      } else if (invoiceDate && !Number.isNaN(invoiceDate.getTime())) {
        const idx = monthIndexFor(invoiceDate);
        if (idx >= 0) {
          months[idx].collected += getInvoicePaymentSummary(inv).paid;
        }
      }
    }
    return months;
  }, [invoices]);
  const monthlyExpenses = useMemo(() => {
    const now = new Date();
    const months: { month: string; expense: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        month: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`,
        expense: 0,
      });
    }
    for (const ex of expenses || []) {
      const created = ex.createdAt ? new Date(ex.createdAt) : null;
      if (!created || Number.isNaN(created.getTime())) continue;
      const monthsAgo =
        (now.getFullYear() - created.getFullYear()) * 12 +
        (now.getMonth() - created.getMonth());
      if (monthsAgo >= 0 && monthsAgo < 12) {
        const idx = 11 - monthsAgo;
        months[idx].expense += Number(ex.amount || 0);
      }
    }
    return months;
  }, [expenses]);
  const comparableRevenueMonths = monthlyRevenue.filter(
    (month) => month.invoiced > 0 || month.collected > 0,
  ).length;
  const periodInvoiced = monthlyRevenue.reduce(
    (total, month) => total + month.invoiced,
    0,
  );
  const periodCollected = monthlyRevenue.reduce(
    (total, month) => total + month.collected,
    0,
  );
  const comparableExpenseMonths = monthlyExpenses.filter(
    (month) => month.expense > 0,
  ).length;
  const expensePeriodTotal = monthlyExpenses.reduce(
    (total, month) => total + month.expense,
    0,
  );

  const projectsByStatus = useMemo(() => {
    const acc: Record<string, number> = {};
    for (const p of projects || []) {
      const s = (p.status || "BACKLOG").toUpperCase();
      acc[s] = (acc[s] || 0) + 1;
    }
    return Object.entries(acc).map(([status, count]) => ({ status, count }));
  }, [projects]);

  const topClients = useMemo(() => {
    const map: Record<string, number> = {};
    for (const inv of invoices || []) {
      const id = inv.clientId ?? inv.client ?? inv.clientName ?? "Unknown";
      map[id] =
        (map[id] || 0) + getInvoicePaymentSummary(inv).paid;
    }
    const rows = Object.entries(map).map(([id, amt]) => ({
      id,
      amt,
      name:
        clients.find((c) => String(c._id ?? c.id) === String(id))?.name || id,
    }));
    return rows.sort((a, b) => b.amt - a.amt).slice(0, 10);
  }, [invoices, clients]);

  const recentPayments = useMemo(() => {
    const latestPaymentTimestamp = (invoice: any) => {
      const historyDates = (Array.isArray(invoice.paymentHistory)
        ? invoice.paymentHistory
        : []
      )
        .map((payment: any) => new Date(payment.date).getTime())
        .filter((timestamp: number) => Number.isFinite(timestamp));
      if (historyDates.length > 0) return Math.max(...historyDates);
      const createdAt = new Date(invoice.createdAt || 0).getTime();
      return Number.isFinite(createdAt) ? createdAt : 0;
    };
    return (invoices || [])
      .filter((invoice) => getInvoicePaymentSummary(invoice).paid > 0)
      .slice()
      .sort((a, b) => latestPaymentTimestamp(b) - latestPaymentTimestamp(a))
      .slice(0, 8);
  }, [invoices]);
  const earningsByStaff = useMemo(() => {
    const byId: Record<string, any> = {};
    for (const m of team || []) {
      const id = String(m._id ?? m.id);
      byId[id] = {
        id,
        name: m.name || id,
        role: m.role || "",
        total: 0,
        clients: {} as Record<string, number>,
      };
    }

    const getClientName = (proj: any) => {
      const cid = proj.clientId ?? proj.client ?? proj.clientName ?? "";
      return (
        clients.find((c) => String(c._id ?? c.id) === String(cid))?.name ||
        proj.clientName ||
        proj.client ||
        "Unknown"
      );
    };

    for (const p of projects || []) {
      const clientName = getClientName(p);
      for (const a of p.assignees || []) {
        const mid = String(a.id ?? "unknown");
        const payout = Number(a.payout || 0);
        if (!byId[mid]) {
          byId[mid] = {
            id: mid,
            name: String(mid),
            role: "",
            total: 0,
            clients: {} as Record<string, number>,
          };
        }
        byId[mid].total += payout;
        byId[mid].clients[clientName] =
          (byId[mid].clients[clientName] || 0) + payout;
      }
    }

    return Object.values(byId).sort((a, b) => b.total - a.total);
  }, [projects, team, clients]);

  const colors = [
    "#8884d8",
    "#82ca9d",
    "#ffc658",
    "#ff7f50",
    "#a0d3ff",
    "#d0a0ff",
  ];
  const useCountUp = (value: number, duration = 800) => {
    const ref = useRef<number>(0);
    const [display, setDisplay] = useState<number>(0);
    useEffect(() => {
      let start: number | null = null;
      const from = 0;
      const to = Number(value || 0);
      if (to === from) {
        setDisplay(to);
        return;
      }
      const step = (ts: number) => {
        if (!start) start = ts;
        const elapsed = Math.min(duration, ts - start);
        const pct = elapsed / duration;
        const cur = Math.round(from + (to - from) * pct);
        setDisplay(cur);
        if (elapsed < duration) {
          ref.current = requestAnimationFrame(step);
        }
      };
      ref.current = requestAnimationFrame(step);
      return () => {
        if (ref.current) cancelAnimationFrame(ref.current as any);
      };
    }, [value, duration]);
    return display;
  };

  const animatedTotalProjects = useCountUp(totalProjects, 900);
  const animatedTotalInvoices = useCountUp(totalInvoices, 900);
  const animatedTotalInvoiced = useCountUp(totalInvoiced, 1000);
  const animatedCollected = useCountUp(collected, 1000);
  const animatedPending = useCountUp(pending, 1000);
  const animatedTotalExpenses = useCountUp(totalExpenses, 1000);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading analytics…</p>;
  }
  if (loadError) {
    return (
      <Card className="border-2 border-black">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl">Analytics data unavailable</h1>
            <p className="text-sm text-muted-foreground">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="w-fit border-2 border-black bg-white px-3 py-2 text-sm shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
          >
            Retry
          </button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8 font-headline">
      <PageHeader
        title="Analytics"
        description="Projects, invoices, expenses, and payments."
        actions={
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="border-2 border-black bg-white px-3 py-2 text-sm shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
          >
            Refresh
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Service Categories</CardTitle>
            <CardDescription>Distinct services offered</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black">
              {serviceCategories}
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Dev / Editor Earnings</CardTitle>
            <CardDescription>
              Sum of payouts to developers and editors
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-sm">
              Developers: {formatCurrencyWeb(devEditorEarnings.developers, "summary")}
            </div>
            <div className="text-sm">
              Editors: {formatCurrencyWeb(devEditorEarnings.editors, "summary")}
            </div>
          </CardContent>
        </Card>
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Total Projects</CardTitle>
            <CardDescription>Projects created</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black">{totalProjects}</div>
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Total Invoices</CardTitle>
            <CardDescription>Invoices issued</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black">{totalInvoices}</div>
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Total Invoiced</CardTitle>
            <CardDescription>Payable value of issued invoices</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black">
              {formatCurrencyWeb(animatedTotalInvoiced, "summary")}
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Revenue Received</CardTitle>
            <CardDescription>
              Sum of recorded payments (includes partials)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black">
              {formatCurrencyWeb(animatedCollected, "summary")}
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Due</CardTitle>
            <CardDescription>Outstanding invoice balances</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black">
              {formatCurrencyWeb(animatedPending, "summary")}
            </div>
          </CardContent>
        </Card>
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Total Expenses</CardTitle>
            <CardDescription>Sum of recorded expenses</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black">
              {formatCurrencyWeb(animatedTotalExpenses, "summary")}
            </div>
          </CardContent>
        </Card>
        <Card className="border-2 border-black lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-2xl font-black">
              Monthly Expenses (12 months)
            </CardTitle>
            <CardDescription>Shows expenses by month</CardDescription>
          </CardHeader>
          <CardContent>
            {comparableExpenseMonths >= 2 ? (
              <div style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyExpenses}
                  margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                >
                  <defs>
                    <linearGradient
                      id="gradExpense"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#f87171" stopOpacity={0.9} />
                      <stop
                        offset="100%"
                        stopColor="#fb7185"
                        stopOpacity={0.3}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="month" />
                  <YAxis
                    tickFormatter={(value) =>
                      formatCurrencyWeb(value, "summary")
                    }
                  />
                  <Tooltip
                    formatter={(value: number) => formatCurrencyWeb(value)}
                  />
                  <Bar
                    dataKey="expense"
                    name="Expenses"
                    fill="url(#gradExpense)"
                    isAnimationActive
                  />
                </BarChart>
              </ResponsiveContainer>
              </div>
            ) : (
              <div className="py-8">
                <p className="text-2xl tabular-nums">
                  {formatCurrencyWeb(expensePeriodTotal, "summary")}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {expensePeriodTotal > 0
                    ? "Expenses in fewer than two months; no trend chart shown."
                    : "No expenses recorded in the last 12 months."}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Expenses</CardTitle>
            <CardDescription>
              Recent expenses recorded in the system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(expenses || []).map((ex) => (
                  <TableRow key={ex._id ?? ex.id}>
                    <TableCell className="font-bold">
                      {ex.title || "N/A"}
                    </TableCell>
                    <TableCell>{ex.category || "Uncategorized"}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrencyWeb(Number(ex.amount || 0))}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatDate(ex.createdAt)}
                    </TableCell>
                    <TableCell className="text-sm">{ex.note || "-"}</TableCell>
                  </TableRow>
                ))}
                {expenses.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-6 text-center text-sm text-muted-foreground"
                    >
                      No expenses recorded yet. Add an expense to see it here.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 border-2 border-black">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight">
              Monthly invoiced and received
            </CardTitle>
            <CardDescription>
              Invoice totals and received payments by month
            </CardDescription>
          </CardHeader>
          <CardContent>
            {comparableRevenueMonths >= 2 ? (
              <div style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyRevenue}
                  margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                >
                  <defs>
                    <linearGradient
                      id="gradCollected"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#34d399"
                        stopOpacity={0.95}
                      />
                      <stop
                        offset="100%"
                        stopColor="#10b981"
                        stopOpacity={0.3}
                      />
                    </linearGradient>
                    <linearGradient
                      id="gradRevenue"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#6366f1"
                        stopOpacity={0.95}
                      />
                      <stop
                        offset="100%"
                        stopColor="#4f46e5"
                        stopOpacity={0.3}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="month" />
                  <YAxis
                    tickFormatter={(value) =>
                      formatCurrencyWeb(value, "summary")
                    }
                  />
                  <Tooltip
                    formatter={(value: number) => formatCurrencyWeb(value)}
                  />
                  <Bar
                    dataKey="collected"
                    name="Received"
                    fill="url(#gradCollected)"
                  />
                  <Bar
                    dataKey="invoiced"
                    name="Invoiced"
                    fill="url(#gradRevenue)"
                  />
                </BarChart>
              </ResponsiveContainer>
              </div>
            ) : (
              <div className="py-8">
                <p className="text-sm text-muted-foreground">
                  Received in last 12 months:{" "}
                  {formatCurrencyWeb(periodCollected, "summary")}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Invoiced in last 12 months:{" "}
                  {formatCurrencyWeb(periodInvoiced, "summary")}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {periodCollected + periodInvoiced > 0
                    ? "Activity in fewer than two months; no trend chart shown."
                    : "No invoice or payment activity recorded in the last 12 months."}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle className="text-2xl font-black">
              Projects by Status
            </CardTitle>
            <CardDescription>Distribution of project statuses</CardDescription>
          </CardHeader>
          <CardContent>
            <div style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={projectsByStatus}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={40}
                    outerRadius={80}
                    label
                  >
                    {projectsByStatus.map((entry, idx) => (
                      <Cell
                        key={entry.status}
                        fill={colors[idx % colors.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Top Clients (by payments received)</CardTitle>
            <CardDescription>
              Clients with the most recorded payments
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead className="text-right">Received</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topClients.map((c, idx) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-bold">{c.name}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrencyWeb(c.amt)}
                    </TableCell>
                  </TableRow>
                ))}
                {topClients.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={2}
                      className="py-6 text-center text-sm text-muted-foreground"
                    >
                      No payments recorded yet. Record a payment to rank clients.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Recent invoice payments</CardTitle>
            <CardDescription>
              Most recently paid invoices and their recorded receipt totals
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead className="text-right">Received</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentPayments.map((inv) => {
                  const payment = getInvoicePaymentSummary(inv);
                  const displayStatus = ["CANCELLED", "CANCELED"].includes(
                    String(inv.status).toUpperCase(),
                  )
                    ? "Cancelled"
                    : payment.due === 0
                      ? "Paid"
                      : payment.paid > 0
                        ? "Partial"
                        : inv.status?.toUpperCase() === "OVERDUE"
                          ? "Overdue"
                          : "Due";
                  const status = getStatusPresentation(displayStatus);
                  return (
                  <TableRow key={inv._id ?? inv.id}>
                    <TableCell>
                      {inv.clientName ||
                        inv.client ||
                        clients.find(
                          (c) => String(c._id ?? c.id) === String(inv.clientId),
                        )?.name ||
                        "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrencyWeb(payment.paid)}
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={`border px-2 py-0.5 text-xs ${status.className}`}>
                        {status.label}
                      </span>
                    </TableCell>
                  </TableRow>
                  );
                })}
                {recentPayments.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="py-6 text-center text-sm text-muted-foreground"
                    >
                      No payments recorded yet. Record a payment from an invoice.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Earnings by Staff</CardTitle>
            <CardDescription>
              How much each team member earned and from which clients
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Total Earned</TableHead>
                  <TableHead>Clients (top)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {earningsByStaff.map((m: any) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-bold">{m.name}</TableCell>
                    <TableCell>{m.role}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrencyWeb(Number(m.total || 0))}
                    </TableCell>
                    <TableCell>
                      {Object.entries(m.clients || {})
                        .sort((a, b) => (b[1] as number) - (a[1] as number))
                        .slice(0, 3)
                        .map(([cName, amt]) => (
                          <div key={cName} className="text-sm">
                            {cName}: {formatCurrencyWeb(Number(amt))}
                          </div>
                        ))}
                    </TableCell>
                  </TableRow>
                ))}
                {earningsByStaff.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-6 text-center text-sm text-muted-foreground"
                    >
                      No staff earnings are available yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Invoices</CardTitle>
            <CardDescription>
              All invoices with payment received and due amounts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice ID</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Payment Received</TableHead>
                  <TableHead className="text-right">Due Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => {
                  const payment = getInvoicePaymentSummary(inv);
                  return (
                    <TableRow key={inv._id ?? inv.id}>
                      <TableCell className="font-bold">
                        {inv.invoiceNo || inv.id || inv._id}
                      </TableCell>
                      <TableCell>
                        {inv.clientName ||
                          inv.client ||
                          clients.find(
                            (c) =>
                              String(c._id ?? c.id) === String(inv.clientId),
                          )?.name ||
                          "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrencyWeb(payment.total)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrencyWeb(payment.paid)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrencyWeb(payment.due)}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {invoices.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-6 text-center text-sm text-muted-foreground"
                    >
                      No invoices issued yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
