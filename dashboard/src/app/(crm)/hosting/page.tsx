"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Gauge, IndianRupee, Plus, RefreshCw, Users, Eye } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { formatCurrencyWeb } from "@/lib/currency";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { PlanDialog } from "@/components/hosting/plan-dialog";
import { InvoicedWithoutPlan } from "@/components/hosting/existing-invoices";
import { GOOD, GREY, PlanTags, Tag, UsageMeters, Validity, day, makeInvoice, planView, size } from "@/components/hosting/ui";
import type { Infra } from "@/lib/proxmox";
import { monthly, type VpsPlan } from "@/lib/vps-plan";
import { TableSkeleton } from "@/components/ui/skeletons";

type Data = Partial<Infra> & { plans: VpsPlan[] };

export default function HostingPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [edit, setEdit] = useState<{ vm?: { vmid: number; name: string }; plan?: VpsPlan; client?: { id: string; name: string } } | null>(null);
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

  const invoice = async (p: VpsPlan) => {
    setBilling(p.vmid);
    if (await makeInvoice(p)) await load();
    setBilling(null);
  };

  const plans = data?.plans ?? [];
  const guests = data?.guests;
  const rows = plans.map((p) => planView(p, guests));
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
          <Button variant="outline" asChild><Link href="/hosting/pricing">Billing &amp; Discounts</Link></Button>
          <Button onClick={() => setEdit({})} disabled={!data}><Plus className="mr-2 h-4 w-4" />Add customer</Button>
        </div>
      </header>

      {error && <p role="alert" className="border-2 border-red-600 bg-red-50 p-4 text-sm font-bold text-red-800">{error}{data && ". Usage cannot be shown right now; plans and invoices are correct."}</p>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Users} label="Hosting customers" value={byClient.size} loading={!ready} />
        <StatCard icon={IndianRupee} label="Income per month" value={formatCurrencyWeb(plans.reduce((t, p) => t + monthly(p), 0), "summary")} loading={!ready} />
        <StatCard icon={AlertCircle} iconVariant="secondary" label="Payment or invoice late" value={rows.filter((r) => r.pay.key === "overdue").length} loading={!ready} />
        <StatCard icon={Gauge} iconVariant="secondary" label="Near or over limit" value={guests ? rows.filter((r) => r.use.state.key === "near" || r.use.state.key === "over").length : "?"} loading={!ready} />
      </div>

      {!ready ? <TableSkeleton /> : data && !rows.length ? (
        <div className="border-2 border-black bg-white p-8 text-center text-muted-foreground">No hosting customers yet. Add the first one.</div>
      ) : [...byClient.entries()].map(([key, list]) => (
        <section key={key} className="border-2 border-black bg-white">
          <h2 className="border-b-2 border-black p-4 text-lg font-black">
            {list[0].p.clientId ? <Link href={`/clients/${list[0].p.clientId}`} className="hover:underline">{list[0].p.clientName}</Link> : list[0].p.clientName}
          </h2>
          {list.map((v) => (
            <div key={v.p.vmid} className="space-y-3 border-b border-black/15 p-4 last:border-b-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold">{v.p.plan} <span className="font-normal text-muted-foreground">for {v.p.vmName}{v.linked && ` #${v.p.vmid}`}</span></p>
                <PlanTags v={v} known={!!guests} />
              </div>
              <div className="max-w-md"><Validity renewsOn={v.p.renewsOn} cycle={v.p.cycle} /></div>
              <UsageMeters v={v} />
              <p className="text-sm">
                {formatCurrencyWeb(v.p.price, "summary")} + GST {v.p.cycle} · next bill {day(v.p.renewsOn)} · {v.invoicing === "paused" ? <b className="text-red-700">automatic invoice paused, check this plan</b> : v.invoicing === "auto" ? "invoice made automatically" : "invoice made by hand"}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" asChild><Link href={`/hosting/${v.p.vmid}`}><Eye className="mr-1 h-4 w-4" />View details</Link></Button>
                <Button size="sm" variant="outline" onClick={() => setEdit({ vm: { vmid: v.p.vmid, name: v.g?.name ?? v.p.vmName }, plan: v.p })}>Edit plan</Button>
                <Button size="sm" variant="outline" disabled={billing !== null || !v.p.price} onClick={() => invoice(v.p)}>{billing === v.p.vmid ? "Making…" : "Make next invoice"}</Button>
              </div>
            </div>
          ))}
        </section>
      ))}
      <InvoicedWithoutPlan key={plans.length} onAdd={(client) => setEdit({ client })} />
      {guests && (
        <section className="border-2 border-black bg-white">
          <h2 className="border-b-2 border-black p-4 text-lg font-black">Servers without a customer</h2>
          {!free.length && <p className="p-4 text-sm text-muted-foreground">Every VM has a customer.</p>}
          {free.map((g) => (
            <div key={g.vmid} className="flex flex-wrap items-center justify-between gap-3 border-b border-black/15 p-4 last:border-b-0">
              <div>
                <p className="flex flex-wrap items-center gap-2 font-bold">{g.name} <span className="font-normal text-muted-foreground">#{g.vmid}</span><Tag tone={g.status === "running" ? GOOD : GREY}>{g.status}</Tag></p>
                <p className="mt-1 text-xs text-muted-foreground">{[`${g.cores} vCPU`, `${size(g.maxmem)} RAM`, `${size(g.diskTotal)} disk`, ...g.ips].join(" · ")}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setEdit({ vm: g })}>Assign customer</Button>
            </div>
          ))}
        </section>
      )}
      <p className="text-xs text-muted-foreground">Data this month is everything the VM sent and received, local network and backups included. It can be up to 12 hours behind.</p>

      {edit && <PlanDialog vm={edit.vm} plan={edit.plan} client={edit.client} free={free} known={plans.map((p) => p.plan)} onClose={() => setEdit(null)} onSaved={load} />}
    </div>
  );
}
