"use client";

import { useSearch } from "@/hooks/use-search";
import { TableRowsSkeleton } from "@/components/ui/skeletons";
import { apiFetch } from "@/lib/api-fetch";
import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RefreshCw, CheckCheck, Check, XCircle, Reply, RotateCcw, FileText, Send, Search, Eye, EyeOff } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { ClientAvatar } from "@/components/ui/client-avatar";
import { ExportMenu, FilterMenu } from "@/components/ui/toolbar-menus";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { RowAction } from "@/components/ui/row-action";
import { trendOf } from "@/lib/trend";

interface LogEntry {
  _id: string;
  source: "invoice" | "template";
  phone?: string;
  contactName?: string;
  invoiceNumber?: string;
  templateName?: string;
  message?: string;
  attachment?: string;
  sentAt?: string;
  messageId?: string;
  status: string;
  deliveredAt?: string;
  readAt?: string;
  failedAt?: string;
  failCode?: number;
  failReason?: string;
  replyText?: string;
  replyAt?: string;
}

const STATUS_CONFIG = {
  sent: {
    label: "Sent",
    Icon: Check,
    tickClass: "text-neutral-400",
    chip: "bg-neutral-100 text-neutral-700 border-neutral-300",
  },
  delivered: {
    label: "Delivered",
    Icon: CheckCheck,
    tickClass: "text-neutral-500",
    chip: "bg-neutral-100 text-neutral-700 border-neutral-300",
  },
  read: {
    label: "Read",
    Icon: CheckCheck,
    tickClass: "text-blue-500",
    chip: "bg-blue-50 text-blue-700 border-blue-400",
  },
  failed: {
    label: "Failed",
    Icon: XCircle,
    tickClass: "text-red-500",
    chip: "bg-red-50 text-red-700 border-red-400",
  },
  received: {
    label: "Received",
    Icon: Check,
    tickClass: "text-green-600",
    chip: "bg-green-50 text-green-700 border-green-400",
  },
} as const;

function StatusBadge({ status }: { status?: string }) {
  if (!status) return <span className="text-xs text-neutral-400">—</span>;
  const cfg = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG];
  if (!cfg)
    return (
      <span className="text-[10px] font-black px-2 py-0.5 border-2 border-neutral-300 bg-neutral-100">
        {status}
      </span>
    );
  const { Icon } = cfg;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-black text-[10px] uppercase tracking-wide px-2 py-0.5 border-2",
        cfg.chip,
      )}
    >
      <Icon size={11} className={cfg.tickClass} />
      {cfg.label}
    </span>
  );
}

function fmt(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

// default date range = last 30 days
function defaultDates() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

export default function WhatsAppLogPage() {
  const { toast } = useToast();
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [dates, setDates] = useState(defaultDates);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        limit: "300",
        from: dates.from,
        to: dates.to,
      });
      const res = await apiFetch(`/api/whatsapp/delivery-log?${params}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setEntries(Array.isArray(data) ? data : []);
      setLastRefreshed(new Date());
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, dates.from, dates.to]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await apiFetch("/api/whatsapp/webhook-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from: dates.from, to: dates.to }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sync failed");
      toast({
        title: "Synced from DB",
        description: `${data.sent ?? 0} sent · ${data.received ?? 0} received · ${data.invoices ?? 0} invoices (${dates.from} → ${dates.to})`,
      });
      await fetchData();
    } catch (e: any) {
      toast({ title: "Sync Failed", description: e.message, variant: "destructive" });
    } finally {
      setSyncing(false);
    }
  };

  const found = useSearch(
    entries,
    (e) => [e.contactName, e.phone, e.templateName, e.invoiceNumber, e.message, e.replyText].join(" "),
    search,
  );
  const filtered = found.filter((e) => sourceFilter === "all" || e.source === sourceFilter);

  const exportCsv = () => {
    const rows = [
      ["Contact", "Phone", "Source", "Template", "Invoice", "Message", "Status", "Sent", "Delivered", "Read", "Reply", "Failure"],
      ...filtered.map((e) => [e.contactName, e.phone, e.source, e.templateName, e.invoiceNumber, e.message, e.status, fmt(e.sentAt), fmt(e.deliveredAt), fmt(e.readAt), e.replyText, e.failReason]),
    ];
    // replies are written by outsiders: a leading = + - @ would run as a formula in Excel
    const cell = (v?: string) => `"${String(v ?? "").replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
    const url = URL.createObjectURL(new Blob(["\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `whatsapp-log-${dates.from}-to-${dates.to}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const filterCount = [statusFilter, sourceFilter].filter((v) => v !== "all").length;

  // Cumulative milestone counts: once delivered/read, still counts as delivered
  const groups = {
    sent: entries,
    delivered: entries.filter(
      (e) => e.deliveredAt || e.status === "delivered" || e.status === "read",
    ),
    read: entries.filter((e) => e.readAt || e.status === "read"),
    failed: entries.filter((e) => e.failedAt || e.status === "failed"),
  };

  const replied = entries.filter((e) => !!e.replyText);

  return (
    <div className="space-y-6 font-headline">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">WhatsApp Log</h1>
          <p className="text-muted-foreground text-lg">
            {filtered.length} of {entries.length} messages
            {lastRefreshed && <> · refreshed {lastRefreshed.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</>}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleSync} disabled={syncing || loading}>
            <RotateCcw className={cn("mr-2 h-4 w-4", syncing && "animate-spin")} /> Sync
          </Button>
          <Button variant="outline" onClick={fetchData} disabled={loading}>
            <RefreshCw className={cn("mr-2 h-4 w-4", loading && "animate-spin")} /> Refresh
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {(
          [
            { key: "sent", label: "Sent", icon: Send },
            { key: "delivered", label: "Delivered", icon: CheckCheck },
            { key: "read", label: "Read", icon: CheckCheck },
            { key: "failed", label: "Failed", icon: XCircle },
          ] as const
        ).map(({ key, label, icon }, i) => (
          <StatCard loading={loading}
            key={key}
            icon={icon}
            label={label}
            value={groups[key].length}
            trend={trendOf(groups[key], undefined, (e) => (key === "failed" && e.failedAt) || (key === "read" && e.readAt) || (key === "delivered" && e.deliveredAt) || e.sentAt)}
            upIsBad={key === "failed"}
            iconVariant={i % 2 === 0 ? "primary" : "secondary"}
            onClick={() => setStatusFilter(statusFilter === key ? "all" : key)}
            active={statusFilter === key}
          />
        ))}
        <StatCard loading={loading} icon={Reply} label="Replied" value={replied.length} trend={trendOf(replied, undefined, (e) => e.replyAt || e.sentAt)} />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search contact, number, template or message" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex items-center gap-2">
          <Input type="date" aria-label="From date" value={dates.from} onChange={(e) => setDates((d) => ({ ...d, from: e.target.value }))} className="w-40" />
          <span className="text-muted-foreground">to</span>
          <Input type="date" aria-label="To date" value={dates.to} onChange={(e) => setDates((d) => ({ ...d, to: e.target.value }))} className="w-40" />
        </div>
        <FilterMenu
          count={filterCount}
          onClear={() => {
            setStatusFilter("all");
            setSourceFilter("all");
          }}
        >
          <div className="space-y-1">
            <Label>Status</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="read">Read</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Source</Label>
            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All sources</SelectItem>
                <SelectItem value="invoice">Invoice sends</SelectItem>
                <SelectItem value="template">Template sends</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </FilterMenu>
        <ExportMenu items={[{ label: "Excel (CSV)", onClick: exportCsv }]} />
      </div>

      <div className="border-2 border-black bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Contact</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Timeline</TableHead>
              <TableHead>Reply</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && filtered.length === 0 && <TableRowsSkeleton cols={6} />}
            {!loading && filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center text-muted-foreground">
                  No messages found. Try another date range or press Sync.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((entry) => {
              const expanded = open === entry._id;
              const name = entry.contactName || (entry.phone ? `+${entry.phone}` : "Unknown");
              return (
                <TableRow key={entry._id} className="align-top">
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <ClientAvatar name={entry.contactName || entry.phone?.slice(-2)} className="mr-0 h-9 w-9 shrink-0 text-sm" />
                      <div className="min-w-0">
                        <p className="max-w-[180px] truncate text-sm font-bold" title={name}>{name}</p>
                        {entry.contactName && <p className="text-xs text-muted-foreground">+{entry.phone}</p>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[340px]">
                    <p className="text-xs font-bold">
                      {entry.templateName?.replace(/_/g, " ") || (entry.source === "invoice" ? `Invoice ${entry.invoiceNumber ?? ""}` : "Message")}
                    </p>
                    {entry.attachment && (
                      <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <FileText className="h-3 w-3 shrink-0" />
                        <span className="truncate">{entry.attachment}</span>
                      </p>
                    )}
                    {entry.message && <p className={cn("break-words text-xs text-muted-foreground", expanded ? "whitespace-pre-wrap" : "line-clamp-2")}>{entry.message}</p>}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={entry.status} />
                    {entry.status === "failed" && (
                      <p className="mt-1 max-w-[180px] text-xs text-red-700">
                        {entry.failCode ? `[${entry.failCode}] ` : ""}
                        {entry.failReason ?? "Unknown error"}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    <p>Sent {fmt(entry.sentAt)}</p>
                    {entry.deliveredAt && <p>Delivered {fmt(entry.deliveredAt)}</p>}
                    {entry.readAt && <p className="text-blue-600">Read {fmt(entry.readAt)}</p>}
                  </TableCell>
                  <TableCell className="max-w-[260px]">
                    {entry.replyText ? (
                      <div className="border-l-2 border-[#024BAB] pl-2">
                        <p className={cn("break-words text-xs", expanded ? "whitespace-pre-wrap" : "line-clamp-2")}>{entry.replyText}</p>
                        {entry.replyAt && <p className="text-[10px] text-muted-foreground">{fmt(entry.replyAt)}</p>}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <RowAction icon={expanded ? EyeOff : Eye} label={expanded ? "Show less" : "View full"} onClick={() => setOpen(expanded ? "" : entry._id)} />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
