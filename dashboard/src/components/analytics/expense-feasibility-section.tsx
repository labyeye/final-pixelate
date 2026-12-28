"use client";

import React, { useMemo } from "react";
import Link from "next/link";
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
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Repeat,
  FileText,
  ArrowRight,
} from "lucide-react";
import { formatCurrencyWeb } from "@/lib/currency";
import { formatDate } from "@/lib/format-date";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from "@/components/expenses/add-expense-dialog";
import { buildIndexMap, topK } from "@/lib/dsa";

const CATEGORY_MAP = buildIndexMap(EXPENSE_CATEGORIES, (c) => c.value);
const PAYMENT_METHOD_MAP = buildIndexMap(PAYMENT_METHODS, (p) => p.value);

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

const PIE_COLORS = [
  "#024BAB",
  "#FA731B",
  "#10b981",
  "#6366f1",
  "#f43f5e",
  "#f59e0b",
  "#06b6d4",
  "#8b5cf6",
];

function categoryLabel(value?: string) {
  if (!value) return "Uncategorized";
  return CATEGORY_MAP.get(value)?.label || value;
}

function paymentMethodLabel(value?: string) {
  if (!value) return "";
  return PAYMENT_METHOD_MAP.get(value)?.label || value;
}

function billHref(url: string) {
  if (!url) return "#";
  if (url.startsWith("http")) return url;
  if (url.startsWith("/uploads/")) return url;
  return `https://www.pixelatenest.com${url}`;
}

function parseExpenseDate(ex: any): Date | null {
  const raw = ex?.date || ex?.createdAt;
  if (!raw) return null;
  const s = String(raw);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00`) : new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function isPaidExpense(ex: any) {
  return !ex?.status || ex.status === "paid";
}

function isFixedEntry(ex: any) {
  return Boolean(ex?.isFixedExpense || ex?.fixedExpenseId);
}

export function ExpenseFeasibilitySection({
  expenses,
  fixedExpenses,
  monthlyRevenue,
  totalCollected,
}: {
  expenses: any[];
  fixedExpenses: any[];
  monthlyRevenue: { month: string; invoiced: number; collected: number }[];
  totalCollected: number;
}) {
  // Single O(n) pass over expenses instead of 4 separate filter/reduce passes
  const expenseAgg = useMemo(() => {
    const paid: any[] = [];
    const byCat = new Map<string, number>();
    let totalPaid = 0;
    let totalFixedPaid = 0;
    let totalPending = 0;
    let pendingCount = 0;
    const withTs: { ex: any; ts: number }[] = [];

    for (const ex of expenses || []) {
      const amt = Number(ex?.amount || 0);
      withTs.push({ ex, ts: parseExpenseDate(ex)?.getTime() || 0 });
      if (isPaidExpense(ex)) {
        paid.push(ex);
        totalPaid += amt;
        if (isFixedEntry(ex)) totalFixedPaid += amt;
        const cat = ex.category || "miscellaneous";
        byCat.set(cat, (byCat.get(cat) || 0) + amt);
      } else if (ex?.status === "pending") {
        totalPending += amt;
        pendingCount += 1;
      }
    }

    return { paid, byCat, totalPaid, totalFixedPaid, totalPending, pendingCount, withTs };
  }, [expenses]);

  const paidExpenses = expenseAgg.paid;
  const totalPaidExpenses = expenseAgg.totalPaid;
  const totalFixedPaid = expenseAgg.totalFixedPaid;
  const totalPendingExpenses = expenseAgg.totalPending;
  const pendingCount = expenseAgg.pendingCount;

  const activeFixedTemplates = useMemo(
    () => (fixedExpenses || []).filter((f) => f.active !== false),
    [fixedExpenses],
  );
  const monthlyFixedBaseline = useMemo(
    () => activeFixedTemplates.reduce((s, f) => s + Number(f.amount || 0), 0),
    [activeFixedTemplates],
  );

  // Build 12-month combined Income vs Fixed vs Variable breakdown (O(1) month lookups)
  const monthlyPnL = useMemo(() => {
    const revByMonth = buildIndexMap(monthlyRevenue, (r) => r.month);
    const now = new Date();
    const rows = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = `${MONTH_NAMES[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`;
      const revRow = revByMonth.get(label);
      rows.push({
        month: label,
        revenue: Number(revRow?.collected || 0),
        fixed: 0,
        variable: 0,
        totalExpense: 0,
        net: 0,
        margin: 0,
      });
    }

    for (const ex of paidExpenses) {
      const dt = parseExpenseDate(ex);
      if (!dt) continue;
      const monthsAgo =
        (now.getFullYear() - dt.getFullYear()) * 12 +
        (now.getMonth() - dt.getMonth());
      if (monthsAgo < 0 || monthsAgo >= 12) continue;
      const idx = 11 - monthsAgo;
      const amt = Number(ex.amount || 0);
      if (isFixedEntry(ex)) rows[idx].fixed += amt;
      else rows[idx].variable += amt;
    }

    for (const r of rows) {
      r.totalExpense = r.fixed + r.variable;
      r.net = r.revenue - r.totalExpense;
      r.margin = r.revenue > 0 ? Math.round((r.net / r.revenue) * 100) : 0;
    }
    return rows;
  }, [paidExpenses, monthlyRevenue]);

  const activeMonthsCount = monthlyPnL.filter(
    (r) => r.revenue > 0 || r.totalExpense > 0,
  ).length;
  const periodRevenue = monthlyPnL.reduce((s, r) => s + r.revenue, 0);
  const periodExpense = monthlyPnL.reduce((s, r) => s + r.totalExpense, 0);
  const avgMonthlyRevenue = activeMonthsCount
    ? periodRevenue / activeMonthsCount
    : 0;
  const avgMonthlyExpense = activeMonthsCount
    ? periodExpense / activeMonthsCount
    : 0;

  const netProfitAllTime = totalCollected - totalPaidExpenses;
  const profitMarginAllTime =
    totalCollected > 0 ? (netProfitAllTime / totalCollected) * 100 : null;
  const fixedCoverageRatio =
    avgMonthlyRevenue > 0
      ? (monthlyFixedBaseline / avgMonthlyRevenue) * 100
      : null;

  const categoryBreakdown = useMemo(() => {
    return Array.from(expenseAgg.byCat.entries(), ([key, amount]) => ({
      key,
      name: categoryLabel(key),
      amount,
      share: totalPaidExpenses > 0 ? (amount / totalPaidExpenses) * 100 : 0,
    })).sort((a, b) => b.amount - a.amount);
  }, [expenseAgg.byCat, totalPaidExpenses]);

  const fixedBreakdown = useMemo(() => {
    const totalBaseline = monthlyFixedBaseline;
    return activeFixedTemplates
      .map((f) => {
        const payments = Array.isArray(f.payments)
          ? f.payments.filter((p: any) => p.status === "paid")
          : [];
        const totalSpent = payments.reduce(
          (s: number, p: any) => s + Number(p.amount ?? f.amount ?? 0),
          0,
        );
        const baseline = Number(f.amount || 0);
        return {
          id: String(f._id ?? f.id),
          title: f.title || "Untitled",
          logo: f.logo || "",
          vendor: f.vendor || "",
          category: categoryLabel(f.category),
          baseline,
          totalSpent,
          monthsPaid: payments.length,
          share: totalBaseline > 0 ? (baseline / totalBaseline) * 100 : 0,
        };
      })
      .sort((a, b) => b.baseline - a.baseline);
  }, [activeFixedTemplates, monthlyFixedBaseline]);

  const topCategory = categoryBreakdown[0] || null;
  const topFixed = fixedBreakdown[0] || null;

  // Feasibility Verdict
  const verdict = useMemo(() => {
    if (totalCollected === 0 && totalPaidExpenses === 0) {
      return {
        tone: "neutral" as const,
        title: "Not enough financial data yet",
        summary:
          "Record invoices and monthly expenses (including fixed expenses) to see profitability and feasibility insights.",
      };
    }
    if (netProfitAllTime < 0) {
      return {
        tone: "loss" as const,
        title: "Spending More Than Earning — Action Needed",
        summary: `Expenses exceed collected revenue by ${formatCurrencyWeb(Math.abs(netProfitAllTime))}. ${
          topCategory
            ? `Biggest spend driver is ${topCategory.name} (${topCategory.share.toFixed(0)}% of total spend).`
            : ""
        } Focus on collecting dues or reducing variable costs to become profitable.`,
      };
    }
    const margin = profitMarginAllTime ?? 0;
    if (margin < 20) {
      return {
        tone: "tight" as const,
        title: "Profitable, But Margins Are Tight",
        summary: `You are earning a net profit of ${formatCurrencyWeb(netProfitAllTime)} (${margin.toFixed(1)}% margin). ${
          fixedCoverageRatio !== null && fixedCoverageRatio > 50
            ? `Fixed costs consume ~${fixedCoverageRatio.toFixed(0)}% of your average monthly revenue — watch recurring bills closely.`
            : topCategory
              ? `Keep an eye on ${topCategory.name} (${topCategory.share.toFixed(0)}% of spend).`
              : ""
        }`,
      };
    }
    return {
      tone: "healthy" as const,
      title: "Profitable & Financially Feasible",
      summary: `You are earning money with a net profit of ${formatCurrencyWeb(netProfitAllTime)} (${margin.toFixed(1)}% margin). ${
        fixedCoverageRatio !== null
          ? `Your monthly fixed baseline (${formatCurrencyWeb(monthlyFixedBaseline, "summary")}) is ${fixedCoverageRatio.toFixed(0)}% of average monthly revenue.`
          : ""
      }`,
    };
  }, [
    totalCollected,
    totalPaidExpenses,
    netProfitAllTime,
    profitMarginAllTime,
    fixedCoverageRatio,
    monthlyFixedBaseline,
    topCategory,
  ]);

  const verdictStyle =
    verdict.tone === "healthy"
      ? "border-green-700 bg-green-50 text-green-950"
      : verdict.tone === "tight"
        ? "border-amber-600 bg-amber-50 text-amber-950"
        : verdict.tone === "loss"
          ? "border-red-700 bg-red-50 text-red-950"
          : "border-black bg-muted/40 text-black";

  // O(n log 15) min-heap Top-K instead of full O(n log n) sort
  const recentExpenses = useMemo(
    () => topK(expenseAgg.withTs, 15, (x) => x.ts).map((x) => x.ex),
    [expenseAgg.withTs],
  );

  const monthlyTableRows = useMemo(
    () =>
      monthlyPnL
        .filter((r) => r.revenue > 0 || r.totalExpense > 0)
        .slice()
        .reverse(),
    [monthlyPnL],
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black tracking-tight">
            Expense Intelligence &amp; Feasibility
          </h2>
          <p className="text-sm text-muted-foreground">
            Track monthly spend, fixed obligations, top cost drivers, and
            whether the business is earning money.
          </p>
        </div>
        <Link
          href="/expenses"
          className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-3 py-1.5 text-sm font-bold shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:bg-[#F8FAFF]"
        >
          Manage Expenses &amp; Fixed Bills
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Verdict Banner */}
      <div
        className={`border-2 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 ${verdictStyle}`}
      >
        <div className="shrink-0">
          {verdict.tone === "healthy" ? (
            <CheckCircle2 className="h-9 w-9 text-green-700" />
          ) : verdict.tone === "loss" ? (
            <TrendingDown className="h-9 w-9 text-red-700" />
          ) : verdict.tone === "tight" ? (
            <AlertTriangle className="h-9 w-9 text-amber-600" />
          ) : (
            <TrendingUp className="h-9 w-9 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1 space-y-1">
          <div className="text-lg sm:text-xl font-black">{verdict.title}</div>
          <p className="text-sm opacity-90">{verdict.summary}</p>
          {(topCategory || topFixed) && (
            <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-xs font-bold">
              {topCategory && (
                <span>
                  Top Category: {topCategory.name} (
                  {formatCurrencyWeb(topCategory.amount, "summary")} ·{" "}
                  {topCategory.share.toFixed(0)}%)
                </span>
              )}
              {topFixed && (
                <span>
                  Biggest Fixed Bill: {topFixed.title} (
                  {formatCurrencyWeb(topFixed.baseline, "summary")}/mo)
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Feasibility KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border-2 border-black">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-bold uppercase">
              Net Profit / Loss
            </CardDescription>
            <CardTitle
              className={`text-2xl font-black tabular-nums ${
                netProfitAllTime < 0 ? "text-red-600" : "text-green-700"
              }`}
            >
              {netProfitAllTime < 0 ? "-" : "+"}
              {formatCurrencyWeb(Math.abs(netProfitAllTime), "summary")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {profitMarginAllTime !== null
              ? `${profitMarginAllTime.toFixed(1)}% overall margin`
              : "No revenue yet"}
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-bold uppercase">
              Avg Monthly Spend
            </CardDescription>
            <CardTitle className="text-2xl font-black tabular-nums">
              {formatCurrencyWeb(avgMonthlyExpense, "summary")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            vs {formatCurrencyWeb(avgMonthlyRevenue, "summary")} avg rev/mo
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-bold uppercase">
              Fixed Baseline / Mo
            </CardDescription>
            <CardTitle className="text-2xl font-black tabular-nums text-[#024BAB]">
              {formatCurrencyWeb(monthlyFixedBaseline, "summary")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {fixedCoverageRatio !== null
              ? `${fixedCoverageRatio.toFixed(0)}% of avg monthly rev`
              : `${activeFixedTemplates.length} recurring items`}
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-bold uppercase">
              Total Paid Spend
            </CardDescription>
            <CardTitle className="text-2xl font-black tabular-nums">
              {formatCurrencyWeb(totalPaidExpenses, "summary")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Fixed: {formatCurrencyWeb(totalFixedPaid, "summary")}
          </CardContent>
        </Card>

        <Card className="border-2 border-black">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-bold uppercase">
              Pending Bills
            </CardDescription>
            <CardTitle className="text-2xl font-black tabular-nums text-orange-600">
              {formatCurrencyWeb(totalPendingExpenses, "summary")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {pendingCount} unpaid entries
          </CardContent>
        </Card>
      </div>

      {/* Monthly Revenue vs Fixed vs Variable Chart */}
      <Card className="border-2 border-black">
        <CardHeader>
          <CardTitle className="text-xl font-black">
            Monthly Income vs Fixed &amp; Variable Expenses (12 Months)
          </CardTitle>
          <CardDescription>
            Compare what you earned vs how much went into fixed and variable
            expenses each month (grouped by expense date).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activeMonthsCount >= 1 ? (
            <div style={{ height: 340 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyPnL}
                  margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="month" />
                  <YAxis
                    tickFormatter={(v) => formatCurrencyWeb(v, "summary")}
                  />
                  <Tooltip
                    formatter={(value: number) => formatCurrencyWeb(value)}
                  />
                  <Legend />
                  <Bar
                    dataKey="revenue"
                    name="Revenue Received"
                    fill="#10b981"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="fixed"
                    name="Fixed Expenses"
                    stackId="spend"
                    fill="#024BAB"
                  />
                  <Bar
                    dataKey="variable"
                    name="Variable / Other"
                    stackId="spend"
                    fill="#FA731B"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-8 text-sm text-muted-foreground">
              No monthly revenue or expense activity recorded in the last 12
              months.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Where Am I Spending More? */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Spending Categories */}
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle className="text-lg font-black">
              Where You Spend Most (By Category)
            </CardTitle>
            <CardDescription>
              Paid expenses ranked from highest to lowest share
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {categoryBreakdown.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground text-center">
                No paid expenses yet.
              </p>
            ) : (
              <>
                <div style={{ height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown.slice(0, 8)}
                        dataKey="amount"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={86}
                        paddingAngle={2}
                      >
                        {categoryBreakdown.slice(0, 8).map((c, idx) => (
                          <Cell
                            key={c.key}
                            fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => formatCurrencyWeb(value)}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2.5">
                  {categoryBreakdown.map((c, idx) => (
                    <div key={c.key} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 font-bold">
                          <span
                            className="inline-block h-3 w-3 border border-black"
                            style={{
                              background: PIE_COLORS[idx % PIE_COLORS.length],
                            }}
                          />
                          {c.name}
                        </span>
                        <span className="tabular-nums font-black">
                          {formatCurrencyWeb(c.amount, "summary")}{" "}
                          <span className="text-xs font-semibold text-muted-foreground">
                            ({c.share.toFixed(1)}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-2 w-full bg-muted border border-black/15">
                        <div
                          className="h-full"
                          style={{
                            width: `${Math.min(100, c.share)}%`,
                            background: PIE_COLORS[idx % PIE_COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Fixed Expenses Breakdown */}
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle className="text-lg font-black">
              Fixed Expense Breakdown
            </CardTitle>
            <CardDescription>
              Every recurring bill sorted by monthly cost ({activeFixedTemplates.length} active)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {fixedBreakdown.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm font-bold">No fixed expenses added yet</p>
                <p className="text-xs text-muted-foreground">
                  Add rent, hosting, subscriptions &amp; logos under Expenses →
                  Fixed Expenses.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {fixedBreakdown.map((f) => (
                  <div
                    key={f.id}
                    className="border-2 border-black p-3 flex items-center gap-3 bg-white"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden !rounded-full border-2 border-black bg-[#024BAB] text-sm font-black text-white">
                      {f.logo ? (
                        <img loading="lazy" decoding="async"
                          src={f.logo}
                          alt={f.title}
                          className="h-full w-full bg-white object-contain p-0.5"
                        />
                      ) : (
                        f.title[0].toUpperCase()
                      )}
                    </span>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-sm truncate">
                          {f.title}
                        </span>
                        <span className="font-black text-sm tabular-nums whitespace-nowrap">
                          {formatCurrencyWeb(f.baseline, "summary")}/mo
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>
                          {f.category}
                          {f.vendor ? ` · ${f.vendor}` : ""}
                        </span>
                        <span>
                          {f.monthsPaid} mo paid ·{" "}
                          {formatCurrencyWeb(f.totalSpent, "summary")} total
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-muted">
                        <div
                          className="h-full bg-[#024BAB]"
                          style={{ width: `${Math.min(100, f.share)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Month-by-Month Profit & Loss Table */}
      <Card className="border-2 border-black">
        <CardHeader>
          <CardTitle className="text-lg font-black">
            Monthly Profitability Breakdown
          </CardTitle>
          <CardDescription>
            Exact monthly spend, fixed vs variable split, and net earnings
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-black">Month</TableHead>
                <TableHead className="font-black text-right">Revenue</TableHead>
                <TableHead className="font-black text-right">Fixed</TableHead>
                <TableHead className="font-black text-right">Variable</TableHead>
                <TableHead className="font-black text-right">Total Spend</TableHead>
                <TableHead className="font-black text-right">Net Profit / Loss</TableHead>
                <TableHead className="font-black text-right">Margin</TableHead>
                <TableHead className="font-black text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {monthlyTableRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-6 text-center text-sm text-muted-foreground"
                  >
                    No monthly financial activity yet.
                  </TableCell>
                </TableRow>
              ) : (
                monthlyTableRows.map((r) => {
                  const statusLabel =
                    r.net < 0
                      ? "Loss"
                      : r.revenue === 0
                        ? "No Rev"
                        : r.margin < 20
                          ? "Tight"
                          : "Profitable";
                  const badgeCls =
                    statusLabel === "Profitable"
                      ? "bg-green-50 text-green-800 border-green-300"
                      : statusLabel === "Tight"
                        ? "bg-amber-50 text-amber-800 border-amber-300"
                        : "bg-red-50 text-red-800 border-red-300";
                  return (
                    <TableRow key={r.month}>
                      <TableCell className="font-bold whitespace-nowrap">
                        {r.month}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-green-700 font-semibold">
                        {formatCurrencyWeb(r.revenue)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-[#024BAB] font-semibold">
                        {formatCurrencyWeb(r.fixed)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-orange-700">
                        {formatCurrencyWeb(r.variable)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-bold">
                        {formatCurrencyWeb(r.totalExpense)}
                      </TableCell>
                      <TableCell
                        className={`text-right tabular-nums font-black ${
                          r.net < 0 ? "text-red-600" : "text-green-700"
                        }`}
                      >
                        {r.net < 0 ? "-" : "+"}
                        {formatCurrencyWeb(Math.abs(r.net))}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-xs">
                        {r.revenue > 0 ? `${r.margin}%` : "—"}
                      </TableCell>
                      <TableCell className="text-center">
                        <span
                          className={`inline-block border px-2 py-0.5 text-[11px] font-bold rounded-full ${badgeCls}`}
                        >
                          {statusLabel}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Recent Expense Records (with Invoice & Transaction details) */}
      <Card className="border-2 border-black">
        <CardHeader>
          <CardTitle className="text-lg font-black">
            Recent Expenses (Invoices &amp; Transactions)
          </CardTitle>
          <CardDescription>
            Latest 15 expense records sorted by actual expense date
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-black">Expense</TableHead>
                <TableHead className="font-black">Type</TableHead>
                <TableHead className="font-black">Category</TableHead>
                <TableHead className="font-black">Invoice / Txn</TableHead>
                <TableHead className="font-black text-right">Amount</TableHead>
                <TableHead className="font-black text-right">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentExpenses.map((ex) => {
                const fixed = isFixedEntry(ex);
                return (
                  <TableRow key={ex._id ?? ex.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden border border-black bg-[#024BAB] text-xs font-black text-white">
                          {ex.photo ? (
                            <img loading="lazy" decoding="async"
                              src={ex.photo}
                              alt=""
                              className="h-full w-full bg-white object-contain p-0.5"
                            />
                          ) : (
                            (ex.title || "?")[0].toUpperCase()
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-sm truncate">
                            {ex.title || "Untitled"}
                          </div>
                          {ex.vendor && (
                            <div className="text-[11px] text-muted-foreground">
                              {ex.vendor}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold border ${
                          fixed
                            ? "bg-blue-50 text-[#024BAB] border-blue-200"
                            : "bg-gray-50 text-gray-700 border-gray-200"
                        }`}
                      >
                        {fixed && <Repeat className="h-2.5 w-2.5" />}
                        {fixed ? "Fixed" : "Variable"}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {categoryLabel(ex.category)}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="space-y-0.5">
                        {ex.invoiceNumber && (
                          <div className="font-semibold">
                            Inv: {ex.invoiceNumber}
                          </div>
                        )}
                        {ex.transactionId && (
                          <div className="font-mono text-muted-foreground">
                            Txn: {ex.transactionId}
                          </div>
                        )}
                        {ex.paymentMethod && (
                          <div className="text-muted-foreground">
                            {paymentMethodLabel(ex.paymentMethod)}
                            {ex.paymentAccount ? ` · ${ex.paymentAccount}` : ""}
                          </div>
                        )}
                        {ex.billUrl && (
                          <a
                            href={billHref(ex.billUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[#024BAB] hover:underline"
                          >
                            <FileText className="h-3 w-3" />
                            View Invoice
                          </a>
                        )}
                        {!ex.invoiceNumber &&
                          !ex.transactionId &&
                          !ex.billUrl &&
                          !ex.paymentMethod && (
                            <span className="text-muted-foreground">—</span>
                          )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-black tabular-nums whitespace-nowrap">
                      {formatCurrencyWeb(Number(ex.amount || 0))}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(ex.date || ex.createdAt)}
                    </TableCell>
                  </TableRow>
                );
              })}
              {recentExpenses.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-6 text-center text-sm text-muted-foreground"
                  >
                    No expenses recorded yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </section>
  );
}

export default ExpenseFeasibilitySection;
