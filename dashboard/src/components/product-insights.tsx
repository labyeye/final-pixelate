"use client";

import { DashboardSkeleton } from "@/components/ui/skeletons";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { Button } from "@/components/ui/button";
import { BarChart3, RefreshCw } from "lucide-react";
import { CardTrend, type CardTrendProps } from "@/components/ui/card-trend";
import { trendOf } from "@/lib/trend";

// One business dashboard for every product, built from the uniform accounts API (+ the product's invoices list when it has one).
const DAY = 86_400_000;
const inr = (v: number) => `₹${new Intl.NumberFormat("en-IN").format(Math.round(v))}`;
const num = (v: number) => new Intl.NumberFormat("en-IN").format(v);

function Stat({ label, value, sub, tone, ...graph }: { label: string; value: string; sub?: string; tone?: "bad" | "good" } & CardTrendProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-2 border-black p-4 bg-white shadow-[4px_4px_0_0_#000]">
      <div className="min-w-[96px] max-w-full flex-[999_1_0%]">
      <p className="text-xs font-black uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`text-2xl sm:text-3xl font-black mt-1 ${tone === "bad" ? "text-red-600" : tone === "good" ? "text-green-700" : ""}`}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1 w-0 min-w-full">{sub}</p>}
      </div>
      <CardTrend {...graph} />
    </div>
  );
}

function Bars({ title, rows, fmt = num }: { title: string; rows: [string, number][]; fmt?: (v: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="border-2 border-black bg-white p-4 shadow-[4px_4px_0_0_#000]">
      <p className="font-black text-sm uppercase tracking-wider mb-3">{title}</p>
      {rows.length === 0 && <p className="text-sm text-muted-foreground">No data</p>}
      <div className="space-y-2">
        {rows.map(([k, v]) => (
          <div key={k} className="text-xs">
            <div className="flex justify-between font-bold"><span className="truncate">{k}</span><span>{fmt(v)}</span></div>
            <div className="h-2 bg-black/10"><div className="h-2 bg-[#024BAB]" style={{ width: `${(v / max) * 100}%` }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Months({ title, data, fmt = num }: { title: string; data: [string, number][]; fmt?: (v: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d[1]));
  return (
    <div className="border-2 border-black bg-white p-4 shadow-[4px_4px_0_0_#000]">
      <p className="font-black text-sm uppercase tracking-wider mb-3">{title}</p>
      <div className="flex items-end gap-2 h-40">
        {data.map(([m, v]) => (
          <div key={m} className="flex-1 flex flex-col justify-end h-full items-center" title={`${m}: ${fmt(v)}`}>
            <span className="text-[10px] font-bold">{v ? fmt(v) : ""}</span>
            <div className="w-full bg-[#FA731C]" style={{ height: `${Math.max(2, (v / max) * 100)}%` }} />
            <span className="text-[10px] font-bold mt-1">{m}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const count = (xs: any[], key: (x: any) => string | undefined) => {
  const m: Record<string, number> = {};
  xs.forEach((x) => { const k = key(x) || "—"; m[k] = (m[k] || 0) + 1; });
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
};
// last 6 calendar months, oldest first
const last6 = () => Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i); return d; });
const monthKey = (d: Date) => d.toLocaleDateString("en-IN", { month: "short" });
const byMonth = (xs: any[], date: (x: any) => string | undefined, val: (x: any) => number = () => 1): [string, number][] =>
  last6().map((m) => [monthKey(m), xs.filter((x) => { const t = date(x) && new Date(date(x)!); return t && t.getFullYear() === m.getFullYear() && t.getMonth() === m.getMonth(); }).reduce((s, x) => s + val(x), 0)]);

export function ProductInsights({ product, title, invoicesApi }: { product: string; title: string; invoicesApi?: string }) {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [a, i] = await Promise.all([
        apiFetch(`/api/product-accounts/${product}`).then((r) => r.json()),
        invoicesApi ? apiFetch(invoicesApi).then((r) => r.json()).catch(() => null) : null,
      ]);
      if (a.success === false || !a.accounts) throw new Error(a.error ?? "Failed to load accounts");
      setAccounts(a.accounts);
      setInvoices(i?.invoices ?? null);
      setError(null);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }, [product, invoicesApi]);
  useEffect(() => { load(); }, [load]);

  const now = Date.now();
  const within = (d: string | undefined, days: number) => !!d && now - new Date(d).getTime() <= days * DAY;
  const left = (a: any) => (a.validTill ? (new Date(a.validTill).getTime() - now) / DAY : Infinity);
  const st = (s: string) => accounts.filter((a) => a.status === s).length;
  const paid = (invoices ?? []).filter((i) => i.status === "paid");
  const sum = (xs: any[]) => xs.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const withFeat = accounts.filter((a) => a.features?.length);

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3"><BarChart3 className="w-8 h-8" /><h1 className="text-4xl font-black tracking-tighter">{title.toUpperCase()} · INSIGHTS</h1></div>
          <p className="text-sm text-muted-foreground font-bold mt-1">Revenue, accounts, renewals and adoption at a glance.</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} className="border-2 border-black font-bold w-fit"><RefreshCw className="w-4 h-4 mr-1" /> Refresh</Button>
      </div>
      {error && <div className="border-2 border-red-400 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div>}
      {loading && accounts.length === 0 && <DashboardSkeleton />}

      {accounts.length > 0 && (
        <>
          {invoices && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Stat label="All-time revenue" trend={trendOf(paid, (i) => Number(i.amount) || 0, (i) => i.issuedDate)} value={inr(sum(paid))} sub={`${paid.length} paid invoices`} tone="good" />
              <Stat label="Last 30 days" history={["revenue-30-days", sum(paid.filter((i) => within(i.issuedDate, 30)))]} value={inr(sum(paid.filter((i) => within(i.issuedDate, 30))))} sub="paid invoices" />
              <Stat label="Unpaid / overdue" upIsBad trend={trendOf((invoices ?? []).filter((i) => i.status !== "paid"), (i) => Number(i.amount) || 0, (i) => i.issuedDate)} value={inr(sum((invoices ?? []).filter((i) => i.status !== "paid")))} tone={(invoices ?? []).some((i) => i.status !== "paid") ? "bad" : undefined} />
              <Stat label="Avg invoice" history={["average-invoice", paid.length ? sum(paid) / paid.length : null]} value={paid.length ? inr(sum(paid) / paid.length) : "—"} />
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Total accounts" trend={trendOf(accounts)} value={num(accounts.length)} sub={`${st("active")} active · ${st("trial") + st("trialing")} trial`} />
            <Stat label="New 7 / 30 days" history={["new-30-days", accounts.filter((a) => within(a.createdAt, 30)).length]} value={`${accounts.filter((a) => within(a.createdAt, 7)).length} / ${accounts.filter((a) => within(a.createdAt, 30)).length}`} tone="good" />
            <Stat label="Expiring in 30 days" upIsBad history={["expiring-30-days", accounts.filter((a) => left(a) >= 0 && left(a) <= 30).length]} value={num(accounts.filter((a) => left(a) >= 0 && left(a) <= 30).length)} sub={`${accounts.filter((a) => left(a) >= 0 && left(a) <= 7).length} within 7 days`} tone={accounts.some((a) => left(a) >= 0 && left(a) <= 7) ? "bad" : undefined} />
            <Stat label="Expired" upIsBad trend={trendOf(accounts.filter((a) => left(a) < 0), undefined, (a) => a.validTill)} value={num(accounts.filter((a) => left(a) < 0).length)} tone={accounts.some((a) => left(a) < 0) ? "bad" : undefined} />
            <Stat label="Logged in last 7 days" history={["active-7-days", accounts.filter((a) => within(a.lastLogin, 7)).length]} value={num(accounts.filter((a) => within(a.lastLogin, 7)).length)} sub={`${accounts.filter((a) => within(a.lastLogin, 30)).length} in 30 days`} tone="good" />
            <Stat label="Never / 30d+ inactive" upIsBad history={["inactive-30-days", accounts.filter((a) => !within(a.lastLogin, 30)).length]} value={num(accounts.filter((a) => !within(a.lastLogin, 30)).length)} sub="no login in 30 days" />
            <Stat label="Terms accepted" history={["terms-accepted", accounts.filter((a) => a.terms === "accepted").length]} value={num(accounts.filter((a) => a.terms === "accepted").length)} sub={`${accounts.filter((a) => a.terms === "pending" || a.terms === "partial").length} pending / partial`} />
            {accounts.some((a) => Array.isArray(a.features)) && <Stat label="Using geo / tracking" history={["using-features", withFeat.length]} value={num(withFeat.length)} sub={`of ${accounts.length} accounts`} />}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Months title="New accounts per month" data={byMonth(accounts, (a) => a.createdAt)} />
            {invoices && <Months title="Revenue per month" data={byMonth(paid, (i) => i.issuedDate, (i) => Number(i.amount) || 0)} fmt={inr} />}
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            <Bars title="Plans" rows={count(accounts, (a) => a.plan)} />
            <Bars title="Status" rows={count(accounts, (a) => a.status)} />
            <Bars title="Terms" rows={count(accounts, (a) => a.terms)} />
            {withFeat.length > 0 && <Bars title="Features in use" rows={count(withFeat.flatMap((a) => a.features.map((f: string) => f.replace(/ \d+$/, ""))), (f) => f)} />}
            <Bars title="Expiring next (days left)" rows={accounts.filter((a) => left(a) >= 0 && left(a) <= 60).sort((a, b) => left(a) - left(b)).slice(0, 10).map((a) => [a.name, Math.ceil(left(a))])} />          </div>
        </>
      )}
    </div>
  );
}
