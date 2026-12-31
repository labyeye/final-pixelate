"use client";

import { TableRowsSkeleton, CardListSkeleton } from "@/components/ui/skeletons";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ExportMenu, FilterMenu } from "@/components/ui/toolbar-menus";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { FileText, CheckCircle2, Clock, AlertCircle, RefreshCw } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { apiFetch } from "@/lib/api-fetch";
import { trendOf } from "@/lib/trend";

interface ProductInvoice {
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  amount: number;
  currency: string;
  status: string;
  issuedDate: string;
  dueDate: string;
  subscriptionPlan?: string;
}

// Plan invoices one product sent to its clients.
export function ProductInvoices({ product, title }: { product: string; title: string }) {
  const api = `/api/product-crm/${product}/invoices`;
  const [invoices, setInvoices] = useState<ProductInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { toast } = useToast();

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const url =
        statusFilter !== "all"
          ? `${api}?status=${statusFilter}`
          : api;

      const res = await apiFetch(url);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? `Failed to fetch: ${res.status}`);
      }
      const data = await res.json();
      setInvoices(data.invoices ?? []);
    } catch (err: any) {
      console.error(`Failed to load ${title} invoices`, err);
      toast({
        title: "Fetch Failed",
        description: err.message || `Could not load ${title} invoices.`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, [statusFilter, product]);

  const exportCsv = () => {
    const escape = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const headers = [
      "Invoice No",
      "Client",
      "Email",
      "Amount",
      "Currency",
      "Status",
      "Plan",
      "Issued Date",
      "Due Date",
    ];
    const rows = [
      headers.map(escape).join(","),
      ...invoices.map((inv) =>
        [
          inv.invoiceNumber,
          inv.clientName,
          inv.clientEmail,
          inv.amount,
          inv.currency,
          inv.status,
          inv.subscriptionPlan ?? "",
          inv.issuedDate ? new Date(inv.issuedDate).toISOString() : "",
          inv.dueDate ? new Date(inv.dueDate).toISOString() : "",
        ]
          .map(escape)
          .join(","),
      ),
    ].join("\n");

    const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${product}-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const paid = invoices.filter((i) => i.status?.toLowerCase() === "paid");
  const unpaid = invoices.filter((i) => i.status?.toLowerCase() === "unpaid");
  const overdue = invoices.filter((i) => i.status?.toLowerCase() === "overdue");

  const statusColors: Record<string, string> = {
    paid: "bg-success text-success-foreground",
    unpaid: "bg-destructive text-destructive-foreground",
    overdue: "bg-accent text-accent-foreground",
  };

  return (
    <div className="space-y-8 font-headline">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tighter">{title.toUpperCase()} INVOICES</h1>
          <p className="text-muted-foreground text-sm">
            GST invoices of {title} accounts. Amounts include 18% GST.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <FilterMenu count={statusFilter === "all" ? 0 : 1} onClear={() => setStatusFilter("all")}>
            <div className="space-y-1">
              <Label>Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="unpaid">Unpaid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </FilterMenu>
          <ExportMenu items={[{ label: "Excel (CSV)", onClick: exportCsv }]} />
          <Button variant="outline" onClick={fetchInvoices} disabled={loading}>
            <RefreshCw className={cn("w-4 h-4 mr-1", loading && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </header>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            icon: FileText,
            label: "TOTAL INVOICES",
            value: invoices.length,
            trend: trendOf(invoices, undefined, (i) => i.issuedDate),
            upIsBad: false,
            sub: `${invoices.length} records`,
            variant: "primary" as const,
          },
          {
            icon: CheckCircle2,
            label: "PAID",
            value: paid.length,
            trend: trendOf(paid, undefined, (i) => i.issuedDate),
            upIsBad: false,
            sub: `₹${paid.reduce((s, i) => s + Number(i.amount ?? 0), 0).toLocaleString()}`,
            variant: "secondary" as const,
          },
          {
            icon: Clock,
            label: "UNPAID",
            value: unpaid.length,
            trend: trendOf(unpaid, undefined, (i) => i.issuedDate),
            upIsBad: true,
            sub: `₹${unpaid.reduce((s, i) => s + Number(i.amount ?? 0), 0).toLocaleString()}`,
            variant: "primary" as const,
          },
          {
            icon: AlertCircle,
            label: "OVERDUE",
            value: overdue.length,
            trend: trendOf(overdue, undefined, (i) => i.dueDate),
            upIsBad: true,
            sub: `₹${overdue.reduce((s, i) => s + Number(i.amount ?? 0), 0).toLocaleString()}`,
            variant: "secondary" as const,
          },
        ].map(({ icon, label, value, sub, variant, trend, upIsBad }) => (
          <StatCard loading={loading} key={label} icon={icon} label={label} value={value} sub={sub} iconVariant={variant} trend={trend} upIsBad={upIsBad} />
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block border-2 border-black overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-b-2 border-black">
              <TableHead className="text-sm font-bold">Invoice No</TableHead>
              <TableHead className="text-sm font-bold">Client</TableHead>
              <TableHead className="text-sm font-bold">Email</TableHead>
              <TableHead className="text-sm font-bold">Plan</TableHead>
              <TableHead className="text-sm font-bold">Amount</TableHead>
              <TableHead className="text-sm font-bold">Issued</TableHead>
              <TableHead className="text-sm font-bold">Due Date</TableHead>
              <TableHead className="text-right text-sm font-bold">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && (
              <TableRowsSkeleton cols={8} />
            )}
            {!loading && invoices.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-muted-foreground font-bold">
                  No invoices found.
                </TableCell>
              </TableRow>
            )}
            {invoices.map((invoice) => (
              <TableRow
                key={invoice.invoiceNumber}
                className="border-b-2 border-black last:border-b-0"
              >
                <TableCell className="font-bold text-sm py-2">{invoice.invoiceNumber}</TableCell>
                <TableCell className="text-sm py-2">{invoice.clientName}</TableCell>
                <TableCell className="text-sm py-2">{invoice.clientEmail}</TableCell>
                <TableCell className="text-sm py-2">{invoice.subscriptionPlan ?? "-"}</TableCell>
                <TableCell className="text-sm py-2">
                  ₹{Number(invoice.amount ?? 0).toLocaleString()}
                </TableCell>
                <TableCell className="text-sm py-2">
                  {invoice.issuedDate ? new Date(invoice.issuedDate).toLocaleDateString() : "-"}
                </TableCell>
                <TableCell className="text-sm py-2">
                  {invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "-"}
                </TableCell>
                <TableCell className="text-right py-2">
                  <span
                    className={cn(
                      "text-xs font-black tracking-widest p-1",
                      statusColors[invoice.status?.toLowerCase()] ??
                        "bg-gray-100 text-gray-700",
                    )}
                  >
                    {invoice.status?.toUpperCase()}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {loading && (
          <CardListSkeleton />
        )}
        {!loading && invoices.length === 0 && (
          <div className="border-2 border-black p-8 text-center text-muted-foreground font-bold">
            No invoices found.
          </div>
        )}
        {invoices.map((invoice) => (
          <div key={invoice.invoiceNumber} className="border-2 border-black bg-white">
            <div className="divide-y divide-gray-100">
              <div className="px-3 py-2 flex items-start justify-between">
                <div>
                  <div className="font-black text-sm">{invoice.invoiceNumber}</div>
                  <div className="text-xs text-muted-foreground">{invoice.subscriptionPlan ?? ""}</div>
                </div>
                <span
                  className={cn(
                    "text-xs font-black tracking-widest p-1",
                    statusColors[invoice.status?.toLowerCase()] ?? "bg-gray-100 text-gray-700",
                  )}
                >
                  {invoice.status?.toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between items-center px-3 py-2">
                <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Client</span>
                <span className="text-sm font-bold text-right flex-1">{invoice.clientName}</span>
              </div>
              <div className="flex justify-between items-center px-3 py-2">
                <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Email</span>
                <span className="text-sm text-right flex-1">{invoice.clientEmail}</span>
              </div>
              <div className="flex justify-between items-center px-3 py-2">
                <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Amount</span>
                <span className="font-black text-base">₹{Number(invoice.amount ?? 0).toLocaleString()}</span>
              </div>
              {invoice.dueDate && (
                <div className="flex justify-between items-center px-3 py-2">
                  <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Due</span>
                  <span className="text-sm">{new Date(invoice.dueDate).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
