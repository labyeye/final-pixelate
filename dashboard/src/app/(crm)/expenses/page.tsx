"use client";

import { Label } from "@/components/ui/label";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { exportExcel, exportPdf } from "@/lib/expense-export";
import { buildIndexMap } from "@/lib/dsa";
import { CreatedByCell, CreatedByHead } from "@/components/ui/created-by";
import { apiFetch } from "@/lib/api-fetch";
import { useEffect, useState, useMemo, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import AddExpenseDialog, {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
} from "@/components/expenses/add-expense-dialog";
import { ImportExpenseDialog } from "@/components/expenses/import-expense-dialog";
import { expenseVoucherPdf } from "@/lib/expense-import";
import { FixedExpensesSection } from "@/components/expenses/fixed-expenses-section";
import { StatCard } from "@/components/ui/stat-card";
import { TrendingUp, TrendingDown, Wallet, CalendarDays, Search, Trash2, Pencil, AlertCircle, CheckCircle2, XCircle, FileText, FileDown, LayoutGrid, Repeat, Filter, ChevronDown, Plus, Download } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const STATUS_CONFIG: Record<
  string,
  { label: string; icon: any; class: string }
> = {
  paid: {
    label: "Paid",
    icon: CheckCircle2,
    class: "bg-success/10 text-success border-success/30",
  },
  pending: {
    label: "Pending",
    icon: AlertCircle,
    class: "bg-secondary/10 text-secondary border-secondary/30",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    class: "bg-destructive/10 text-destructive border-destructive/30",
  },
};

const CATEGORY_MAP = buildIndexMap(EXPENSE_CATEGORIES, (c) => c.value);
const PAYMENT_METHOD_MAP = buildIndexMap(PAYMENT_METHODS, (p) => p.value);

function getCategoryLabel(value: string) {
  return CATEGORY_MAP.get(value)?.label || value;
}

function getPaymentLabel(value: string | undefined) {
  if (!value) return null;
  return PAYMENT_METHOD_MAP.get(value)?.label || value;
}

function billHref(url: string) {
  if (!url) return "#";
  if (url.startsWith("http")) return url;
  // New uploads live in this app's own public/ dir — same-origin, no prefix needed.
  if (url.startsWith("/uploads/")) return url;
  // Legacy bills saved under the separate website app's /assets/ path.
  return `https://www.pixelatenest.com${url}`;
}

async function downloadVoucher(e: any) {
  try {
    const bytes = await expenseVoucherPdf(e, {
      category: getCategoryLabel(e.category),
      payment: getPaymentLabel(e.paymentMethod) || "",
    });
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `Expense-${String(e.date || "").slice(0, 10)}-${String(e.title || "").replace(/[^a-z0-9]+/gi, "-").slice(0, 40)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error(err);
    alert("Could not create the PDF");
  }
}

function PdfButton({ expense }: { expense: any }) {
  return (
    <Button variant="ghost" size="icon" className="h-8 w-8" title="Download PDF" aria-label="Download PDF" onClick={() => downloadVoucher(expense)}>
      <FileDown className="h-4 w-4" />
    </Button>
  );
}

const categoryName = (value: string) => CATEGORY_MAP.get(value)?.label ?? value;

function CategoryCell({ category }: { category: string }) {
  const known = CATEGORY_MAP.get(category);
  if (known)
    return (
      <span className="inline-flex items-center gap-1.5 text-sm">
        <known.icon className="h-3.5 w-3.5 text-muted-foreground" />
        {known.label}
      </span>
    );

  return (
    <span className="text-sm px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border">
      {category || "—"}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-semibold ${cfg.class}`}
    >
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

/** Uploaded photo, else the staff member's picture for salary, else the title's initial. O(1) lookup via Map. */
function ExpenseThumb({ expense, teamById }: { expense: any; teamById: Map<string, any> }) {
  const member = expense.staffMemberId ? teamById.get(String(expense.staffMemberId)) : null;
  const src = expense.photo || member?.avatar || member?.avatarUrl || "";
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden border-2 border-black bg-[#024BAB] text-sm font-bold text-white">
      {src ? <img loading="lazy" decoding="async" src={src} alt="" className="h-full w-full bg-white object-contain" /> : (expense.staffName || expense.title || "?")[0].toUpperCase()}
    </span>
  );
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterMonth, setFilterMonth] = useState("all");
  const [activeTab, setActiveTab] = useState("all");
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [team, setTeam] = useState<any[]>([]);
  const teamById = useMemo(
    () => buildIndexMap(team, (m) => String(m._id || m.id)),
    [team],
  );
  useEffect(() => {
    apiFetch("/api/team-members")
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setTeam(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiFetch("/api/expenses");
      if (!res.ok) throw new Error("Failed to fetch expenses");
      const json = await res.json();
      setExpenses(json || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id: string) => {
    try {
      const res = await apiFetch(`/api/expenses/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      await load();
    } catch (e) {
      console.error(e);
      alert("Failed to delete expense");
    }
  };

  const isPaid = (e: any) => !e.status || e.status === "paid";
  const isPending = (e: any) => e.status === "pending";

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = expenses.filter((e) => {
      const d = new Date(e.date || e.createdAt);
      return (
        d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      );
    });
    const paidExpenses = expenses.filter(isPaid);
    const pendingExpenses = expenses.filter(isPending);

    const total = paidExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const thisMonthTotal = thisMonth
      .filter(isPaid)
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const pendingTotal = pendingExpenses.reduce(
      (s, e) => s + Number(e.amount || 0),
      0,
    );

    const byCat: Record<string, number> = {};
    paidExpenses.forEach((e) => {
      const cat = e.category || "miscellaneous";
      byCat[cat] = (byCat[cat] || 0) + Number(e.amount || 0);
    });
    const topCategory = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];

    return {
      total,
      thisMonthTotal,
      pendingTotal,
      count: expenses.length,
      topCategory,
    };
  }, [expenses]);

  const months = useMemo(() => {
    const set = new Set<string>();
    expenses.forEach((e) => {
      const d = new Date(e.date || e.createdAt);
      if (!isNaN(d.getTime()))
        set.add(
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
        );
    });
    return Array.from(set).sort().reverse();
  }, [expenses]);

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      const matchSearch =
        !search ||
        e.title?.toLowerCase().includes(search.toLowerCase()) ||
        e.vendor?.toLowerCase().includes(search.toLowerCase()) ||
        e.reference?.toLowerCase().includes(search.toLowerCase());
      const matchCat =
        filterCategory === "all" || e.category === filterCategory;
      const matchStatus = filterStatus === "all" || e.status === filterStatus;
      const matchMonth =
        filterMonth === "all" ||
        (() => {
          const d = new Date(e.date || e.createdAt);
          return (
            `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` ===
            filterMonth
          );
        })();
      const matchTab = activeTab === "all" || e.category === activeTab;
      return matchSearch && matchCat && matchStatus && matchMonth && matchTab;
    });
  }, [expenses, search, filterCategory, filterStatus, filterMonth, activeTab]);

  const filteredTotal = useMemo(
    () =>
      filtered.filter(isPaid).reduce((s, e) => s + Number(e.amount || 0), 0),
    [filtered],
  );

  const activeFilters = [activeTab, filterStatus, filterMonth].filter((v) => v !== "all").length;

  return (
    <div className="space-y-6 font-headline">
      {}
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Expenses</h1>
          <p className="text-muted-foreground mt-1">
            Complete business expense management — salary, inventory, office &
            more.
          </p>
        </div>
        <div className="flex gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">
                <Filter className="mr-2 h-4 w-4" /> Filter
                {activeFilters > 0 && <span className="ml-2 bg-[#024BAB] px-1.5 text-xs font-bold text-white">{activeFilters}</span>}
                <ChevronDown className="ml-1 h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 space-y-3">
              <div className="space-y-1">
                <Label>Category</Label>
                <Select value={activeTab} onValueChange={setActiveTab}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    <SelectItem value="fixed">Fixed Expenses</SelectItem>
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Month</Label>
                <Select value={filterMonth} onValueChange={setFilterMonth}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Months</SelectItem>
                    {months.map((m) => {
                      const [y, mo] = m.split("-");
                      const label = new Date(
                        Number(y),
                        Number(mo) - 1,
                      ).toLocaleString("default", { month: "long", year: "numeric" });
                      return (
                        <SelectItem key={m} value={m}>
                          {label}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              {activeFilters > 0 && (
                <Button variant="ghost" size="sm" className="w-full" onClick={() => { setActiveTab("all"); setFilterStatus("all"); setFilterMonth("all"); }}>
                  Clear filters
                </Button>
              )}
            </PopoverContent>
          </Popover>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Add <ChevronDown className="ml-1 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setAdding(true)}>Add expense</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setImporting(true)}>Import bills</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" disabled={!filtered.length}>
                <Download className="mr-2 h-4 w-4" /> Export <ChevronDown className="ml-1 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => exportPdf(filtered, categoryName)}>PDF report</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => exportExcel(filtered, categoryName)}>Excel</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <AddExpenseDialog onCreated={load} open={adding} onOpenChange={setAdding} />
          <ImportExpenseDialog existing={expenses} onImported={load} open={importing} onOpenChange={setImporting} />
        </div>
      </header>

      {}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={Wallet}
          label="Total Paid"
          value={`₹${stats.total.toLocaleString()}`}
          sub={`${stats.count} entries`}
          iconVariant="primary"
        />
        <StatCard
          icon={CalendarDays}
          label="This Month"
          value={`₹${stats.thisMonthTotal.toLocaleString()}`}
          sub="paid expenses"
          iconVariant="secondary"
        />
        <StatCard
          icon={AlertCircle}
          label="Pending"
          value={`₹${stats.pendingTotal.toLocaleString()}`}
          sub="to be paid"
          iconVariant="primary"
        />
        <StatCard
          icon={TrendingUp}
          label="Top Category"
          value={
            stats.topCategory
              ? getCategoryLabel(stats.topCategory[0])
                  .split(" ")
                  .slice(1)
                  .join(" ") || getCategoryLabel(stats.topCategory[0])
              : "—"
          }
          sub={
            stats.topCategory
              ? `₹${Number(stats.topCategory[1]).toLocaleString()}`
              : "No data"
          }
          iconVariant="secondary"
        />
      </div>

      {}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex flex-wrap items-center gap-3 mt-4">
          <div className="inline-flex border-2 border-black bg-white">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-black transition-colors ${
                activeTab !== "fixed"
                  ? "bg-[#024BAB] text-white"
                  : "text-black hover:bg-muted"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              All Expenses
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("fixed")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-black border-l-2 border-black transition-colors ${
                activeTab === "fixed"
                  ? "bg-[#024BAB] text-white"
                  : "text-black hover:bg-muted"
              }`}
            >
              <Repeat className="h-4 w-4" />
              Fixed Expenses
            </button>
          </div>
          {activeTab !== "fixed" && (
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by title, vendor, reference, txn ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 border-2 border-black"
              />
            </div>
          )}
        </div>

        {}
        <TabsContent value="fixed" className="mt-4">
          <FixedExpensesSection onChanged={load} />
        </TabsContent>

        {}
        {(["all", ...EXPENSE_CATEGORIES.map((c) => c.value)] as string[]).map(
          (tabVal) => (
            <TabsContent key={tabVal} value={tabVal} className="mt-4">
              <Card className="border-2 border-black">
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg font-black">
                      {tabVal === "all"
                        ? "All Expenses"
                        : getCategoryLabel(tabVal)}
                    </CardTitle>
                    <CardDescription>
                      {filtered.length} records · Total Paid:{" "}
                      <span className="font-bold text-black">
                        ₹{filteredTotal.toLocaleString()}
                      </span>
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {loading ? (
                    <div className="flex items-center justify-center h-40 text-muted-foreground">
                      Loading expenses...
                    </div>
                  ) : filtered.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-muted-foreground gap-2">
                      <TrendingDown className="h-10 w-10 opacity-30" />
                      <p className="font-semibold">No expenses found</p>
                      <p className="text-sm">
                        Add a new expense to get started.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="hidden md:block overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-muted/50">
                              <TableHead className="font-black">
                                Title
                              </TableHead>
                              <TableHead className="font-black">
                                Category
                              </TableHead>
                              <TableHead className="font-black">
                                Vendor
                              </TableHead>
                              <TableHead className="font-black">
                                Payment
                              </TableHead>
                              <TableHead className="font-black">
                                Status
                              </TableHead>
                              <TableHead className="font-black text-right">
                                Amount
                              </TableHead>
                              <TableHead className="font-black text-right">
                                Date
                              </TableHead>
                              <CreatedByHead />
                              <TableHead className="font-black text-center">
                                Actions
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filtered.map((e) => (
                              <TableRow
                                key={e._id ?? e.id}
                                className="hover:bg-muted/30 transition-colors"
                              >
                                <TableCell>
                                  <div className="flex items-center gap-3">
                                    <ExpenseThumb expense={e} teamById={teamById} />
                                    <div>
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-bold">{e.title}</span>
                                        {(e.isFixedExpense || e.fixedExpenseId) && (
                                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-black uppercase bg-blue-50 text-[#024BAB] border border-blue-200">
                                            <Repeat className="h-2.5 w-2.5" />
                                            Fixed
                                          </span>
                                        )}
                                      </div>
                                      {e.staffName && <div className="text-xs text-muted-foreground">{e.staffName}</div>}
                                      {(e.invoiceNumber || e.transactionId) && (
                                        <div className="text-[11px] text-muted-foreground font-mono">
                                          {[
                                            e.invoiceNumber ? `Inv: ${e.invoiceNumber}` : "",
                                            e.transactionId ? `Txn: ${e.transactionId}` : "",
                                          ]
                                            .filter(Boolean)
                                            .join(" · ")}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <CategoryCell category={e.category} />
                                </TableCell>
                                <TableCell className="text-sm text-muted-foreground">
                                  {e.vendor || "—"}
                                </TableCell>
                                <TableCell className="text-sm">
                                  {getPaymentLabel(e.paymentMethod) || "—"}
                                </TableCell>
                                <TableCell>
                                  <StatusBadge status={e.status || "paid"} />
                                </TableCell>
                                <TableCell className="text-right">
                                  <span className="font-black text-base">
                                    ₹{Number(e.amount || 0).toLocaleString()}
                                  </span>
                                </TableCell>
                                <TableCell className="text-right text-sm text-muted-foreground whitespace-nowrap">
                                  {e.date
                                    ? new Date(e.date).toLocaleDateString(
                                        "en-IN",
                                        {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric",
                                        },
                                      )
                                    : e.createdAt
                                      ? new Date(
                                          e.createdAt,
                                        ).toLocaleDateString("en-IN", {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric",
                                        })
                                      : "—"}
                                </TableCell>
                                <CreatedByCell row={e} />
                                <TableCell>
                                  <div className="flex items-center justify-center gap-1">
                                    {e.billUrl && (
                                        <a
                                          href={billHref(e.billUrl)}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          title="View attached document (PDF / Photo)"
                                        >
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 hover:bg-blue-50 hover:text-blue-600 text-blue-500"
                                          >
                                            <FileText className="h-4 w-4" />
                                          </Button>
                                        </a>
                                      )}
                                    <PdfButton expense={e} />
                                    <AddExpenseDialog
                                      onCreated={load}
                                      editData={e}
                                      editId={e._id?.toString() || e.id}
                                      trigger={
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                                        >
                                          <Pencil className="h-4 w-4" />
                                        </Button>
                                      }
                                    />
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>
                                            Delete Expense?
                                          </AlertDialogTitle>
                                          <AlertDialogDescription>
                                            Are you sure you want to delete{" "}
                                            <strong>
                                              &quot;{e.title}&quot;
                                            </strong>
                                            ? This action cannot be undone.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>
                                            Cancel
                                          </AlertDialogCancel>
                                          <AlertDialogAction
                                            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                                            onClick={() =>
                                              handleDelete(
                                                e._id?.toString() || e.id,
                                              )
                                            }
                                          >
                                            Delete
                                          </AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Mobile cards */}
                      <div className="md:hidden space-y-3 mt-3">
                        {filtered.map((e) => {
                          const eid = e._id?.toString() || e.id;
                          return (
                            <div
                              key={eid}
                              className="border-2 border-black bg-white"
                            >
                              <div className="divide-y divide-gray-100">
                                <div className="px-3 py-2">
                                  <div className="font-bold text-sm">
                                    {e.title}
                                  </div>
                                  {e.staffName && (
                                    <div className="text-xs text-blue-600 font-semibold">
                                      Staff: {e.staffName}
                                    </div>
                                  )}
                                  {e.linkedProjectTitle && (
                                    <div className="text-xs text-purple-600 font-semibold">
                                      Project: {e.linkedProjectTitle}
                                    </div>
                                  )}
                                  {e.note && (
                                    <div className="text-xs text-muted-foreground italic">
                                      {e.note}
                                    </div>
                                  )}
                                </div>
                                <div className="flex justify-between items-center px-3 py-2">
                                  <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">
                                    Amount
                                  </span>
                                  <span className="font-black text-base">
                                    ₹{Number(e.amount || 0).toLocaleString()}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center px-3 py-2">
                                  <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">
                                    Category
                                  </span>
                                  <CategoryCell category={e.category} />
                                </div>
                                {e.vendor && (
                                  <div className="flex justify-between items-center px-3 py-2">
                                    <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">
                                      Vendor
                                    </span>
                                    <span className="text-sm text-right flex-1">
                                      {e.vendor}
                                    </span>
                                  </div>
                                )}
                                <div className="flex justify-between items-center px-3 py-2">
                                  <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">
                                    Status
                                  </span>
                                  <StatusBadge status={e.status || "paid"} />
                                </div>
                                <div className="flex justify-between items-center px-3 py-2">
                                  <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">
                                    Date
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {e.date
                                      ? new Date(e.date).toLocaleDateString(
                                          "en-IN",
                                          {
                                            day: "2-digit",
                                            month: "short",
                                            year: "numeric",
                                          },
                                        )
                                      : e.createdAt
                                        ? new Date(
                                            e.createdAt,
                                          ).toLocaleDateString("en-IN", {
                                            day: "2-digit",
                                            month: "short",
                                            year: "numeric",
                                          })
                                        : "—"}
                                  </span>
                                </div>
                              </div>
                              <div className="border-t-2 border-black bg-gray-50 px-3 py-2 flex items-center gap-1">
                                {e.billUrl && (
                                  <a
                                    href={billHref(e.billUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 hover:bg-blue-50 hover:text-blue-600 text-blue-500"
                                    >
                                      <FileText className="h-4 w-4" />
                                    </Button>
                                  </a>
                                )}
                                <PdfButton expense={e} />
                                <AddExpenseDialog
                                  onCreated={load}
                                  editData={e}
                                  editId={eid}
                                  trigger={
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8"
                                    >
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                  }
                                />
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>
                                        Delete Expense?
                                      </AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Are you sure you want to delete{" "}
                                        <strong>&quot;{e.title}&quot;</strong>?
                                        This action cannot be undone.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>
                                        Cancel
                                      </AlertDialogCancel>
                                      <AlertDialogAction
                                        className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                                        onClick={() => handleDelete(eid)}
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          ),
        )}
      </Tabs>
    </div>
  );
}
