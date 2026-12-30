"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Gauge, IndianRupee, Plus, RefreshCw, Users } from "lucide-react";
import { askConfirm } from "@/lib/action-flow";
import { apiFetch } from "@/lib/api-fetch";
import { formatCurrencyWeb } from "@/lib/currency";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { PlanDialog } from "@/components/hosting/plan-dialog";
import { HistoryDialog } from "@/components/hosting/history-dialog";
import { BAD, GOOD, GREY, LIMIT_TONE, Meter, PAY_TONE, Tag, WARN, day, size } from "@/components/hosting/ui";
import type { Infra } from "@/lib/proxmox";
import { monthly, payState, planUsage, todayIST, type VpsPlan } from "@/lib/vps-plan";

type Data = Partial<Infra> & { plans: VpsPlan[] };
const BILL_TONE: Record<string, string> = { PAID: GOOD, PARTIAL: WARN, DUE: WARN };

export default function HostingPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [edit, setEdit] = useState<VpsPlan | "new" | null>(null);
  const [history, setHistory] = useState<VpsPlan | null>(null);
  const [billing, setBilling] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/infrastructure");
      const json = await res.json();
      if (json.plans) setData(json); // sent even while Proxmox is down
      setError(res.ok ? "" : json.error || "Could not load");
    } catch {
      setError("Could not load");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

  if (!isAdmin) return <p className="p-6 font-bold">Only admins can see hosting customers.</p>;

  const makeInvoice = async (p: VpsPlan) => {
    if (!(await askConfirm({ title: `Make the invoice of ${p.clientName}?`, body: `${formatCurrencyWeb(p.price)} + 18% GST for the period from ${day(p.renewsOn)}.`, yes: "Make invoice" }))) return;
    setBilling(p.vmid);
    try {
      const res = await apiFetch("/api/infrastructure", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vmid: p.vmid, from: p.renewsOn }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not make the invoice");
      toast({ title: `Invoice ${json.invoiceNo} made`, description: "It is in Invoicing." });
      await load();
    } catch (e: any) {
      toast({ title: "Invoice not made", description: e.message, variant: "destructive" });
    } finally {
      setBilling(null);
    }
  };

  const plans = data?.plans ?? [];
  const guests = data?.guests;
  const rows = plans.map((p) => {
    const g = guests?.find((x) => x.vmid === p.vmid);
    return { p, g, pay: payState(p), use: planUsage(p, g ?? { diskUsed: null, netMonth: null, cores: 0, maxmem: 0 }) };
  });
  const byClient = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = r.p.clientId || r.p.clientName;
    byClient.set(key, [...(byClient.get(key) ?? []), r]);
  }
  const free = (guests ?? []).filter((g) => !plans.some((p) => p.vmid === g.vmid));
  const ready = !!data || !!error;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Hosting</h1>
          <p className="mt-1 text-muted-foreground">Who has which plan, how much of it is used, and whether it is paid.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={load} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button>
          <Button onClick={() => setEdit("new")} disabled={!guests}><Plus className="mr-2 h-4 w-4" />Add customer</Button>
        </div>
      </header>

      {error && <p role="alert" className="border-2 border-red-600 bg-red-50 p-4 text-sm font-bold text-red-800">{error}{data && ". Usage cannot be shown right now; plans and invoices are correct."}</p>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Users} label="Hosting customers" value={byClient.size} loading={!ready} />
        <StatCard icon={IndianRupee} label="Income per month" value={formatCurrencyWeb(plans.reduce((t, p) => t + monthly(p), 0), "summary")} loading={!ready} />
        <StatCard icon={AlertCircle} iconVariant="secondary" label="Payment or invoice late" value={rows.filter((r) => r.pay.key === "overdue").length} loading={!ready} />
        <StatCard icon={Gauge} iconVariant="secondary" label="Near or over limit" value={guests ? rows.filter((r) => r.use.state.key === "near" || r.use.state.key === "over").length : "?"} loading={!ready} />
      </div>

      {!ready ? <p className="py-12 text-center text-muted-foreground">Loading…</p> : data && !rows.length ? (
        <div className="border-2 border-black bg-white p-8 text-center text-muted-foreground">No hosting customers yet. Add the first one.</div>
      ) : [...byClient.entries()].map(([key, list]) => (
        <section key={key} className="border-2 border-black bg-white">
          <h2 className="border-b-2 border-black p-4 text-lg font-black">
            {list[0].p.clientId ? <Link href={`/clients/${list[0].p.clientId}`} className="hover:underline">{list[0].p.clientName}</Link> : list[0].p.clientName}
          </h2>
          {list.map(({ p, g, pay, use }) => (
            <div key={p.vmid} className="space-y-3 border-b border-black/15 p-4 last:border-b-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold">{p.plan} <span className="font-normal text-muted-foreground">on {p.vmName} #{p.vmid}</span></p>
                <Tag tone={PAY_TONE[pay.key]}>{pay.label}</Tag>
                {guests && (g ? <><Tag tone={LIMIT_TONE[use.state.key]}>{use.state.label}</Tag><Tag tone={g.status === "running" ? GOOD : BAD}>{g.status === "running" ? "Server running" : `Server ${g.status}`}</Tag></> : <Tag tone={BAD}>VM not on the server</Tag>)}
                {g && g.name !== p.vmName && <Tag tone={BAD}>VM is now called {g.name}, please check</Tag>}
              </div>
              {g && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {use.rows.map((r) => r.used === null ? <p key={r.label} className="text-xs"><b>{r.label}</b> unknown{r.label === "Disk" && g.diskNote && `: ${g.diskNote}`}{r.limit > 0 && ` (plan ${size(r.limit)})`}</p>
                    : r.limit ? <Meter key={r.label} label={r.label} used={r.used} total={r.limit} />
                    : <p key={r.label} className="text-xs"><b>{r.label}</b> {size(r.used)} used, no limit set</p>)}
                </div>
              )}
              {use.extra.length > 0 && <p className="text-xs font-bold text-amber-700">More than the plan: {use.extra.join("; ")}</p>}
              <p className="text-sm">
                {formatCurrencyWeb(p.price, "summary")} + GST {p.cycle} · next bill {day(p.renewsOn)} · {!p.autoInvoice ? "invoice made by hand" : p.renewsOn < todayIST() || (guests && g?.name !== p.vmName) ? <b className="text-red-700">automatic invoice paused, check this plan</b> : "invoice made automatically"}
              </p>
              {!!p.bills?.length && (
                <ul className="space-y-1 text-xs">
                  {p.bills.slice(0, 3).map((b) => (
                    <li key={b.from} className="flex flex-wrap items-center gap-2">
                      <Tag tone={BILL_TONE[b.status ?? ""] ?? GREY}>{(b.status ?? "").toLowerCase()}</Tag>
                      <b>{b.invoiceNo}</b> {day(b.from)} to {day(b.to)}, due {day(b.due)}
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!g} onClick={() => setHistory(p)}>Usage history</Button>
                <Button size="sm" variant="outline" onClick={() => setEdit(p)}>Edit plan</Button>
                <Button size="sm" disabled={billing !== null || !p.price} onClick={() => makeInvoice(p)}>{billing === p.vmid ? "Making…" : "Make next invoice"}</Button>
              </div>
            </div>
          ))}
        </section>
      ))}
      <p className="text-xs text-muted-foreground">Data this month is everything the VM sent and received, local network and backups included. It can be up to 12 hours behind.</p>

      {edit && <PlanDialog vm={edit === "new" ? undefined : { vmid: edit.vmid, name: guests?.find((g) => g.vmid === edit.vmid)?.name ?? edit.vmName }} plan={edit === "new" ? undefined : edit} free={free} known={plans.map((p) => p.plan)} onClose={() => setEdit(null)} onSaved={load} />}
      {history && <HistoryDialog vmid={history.vmid} name={history.vmName} onClose={() => setHistory(null)} />}
    </div>
  );
}
