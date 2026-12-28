"use client";

import { DashboardSkeleton } from "@/components/ui/skeletons";
import { useEffect, useState } from "react";
import { ArrowRight, ChartLine, X } from "lucide-react";
import { BLUE, ORANGE, TrendChart, type Series } from "@/components/trend-chart";
import { loadReport } from "@/lib/load-list";
import { WORDS, type PlanKey, type ReportProduct } from "@/lib/product-words";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Week = { end: string; clients: number; wau: number | null; app: number | null; web: number | null; retention: number | null };
type Customer = {
  id: string; name: string; plan: PlanKey; location: string; employees: number;
  wau: number; prevWau: number; retained: number; retention: number | null; lastActive: string | null;
};
type Data = { weeks: Week[]; customers: Customer[]; locations: string[]; trackedSince: string | null };
type View = "clients" | "wau" | "retention" | "inactive";

const n = (v: number) => new Intl.NumberFormat("en-IN").format(v);
const day = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
export const control = "h-10 border-2 border-black rounded-lg bg-white px-3 text-sm font-bold max-w-full";

const VIEWS: Record<View, { label: string; keep: (c: Customer) => boolean; sort: (a: Customer, b: Customer) => number }> = {
  clients: { label: "All clients", keep: () => true, sort: (a, b) => a.name.localeCompare(b.name) },
  wau: { label: "Active this week", keep: (c) => c.wau > 0, sort: (a, b) => b.wau - a.wau },
  retention: { label: "Retention", keep: (c) => c.retention != null, sort: (a, b) => a.retention! - b.retention! },
  inactive: { label: "Inactive", keep: (c) => c.wau === 0, sort: (a, b) => (b.lastActive ?? "").localeCompare(a.lastActive ?? "") },
};

export function Filter({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-1 text-xs font-bold text-muted-foreground min-w-0">{label}{children}</label>;
}

function Delta({ value, unit, against }: { value: number | null; unit: string; against: string }) {
  if (value == null) return <>Nothing earlier to compare with</>;
  if (value === 0) return <>No change from {against}</>;
  return <><span className={`font-black ${value > 0 ? "text-green-700" : "text-red-600"}`}>{value > 0 ? "▲" : "▼"} {n(Math.abs(value))}{unit}</span> from {against}</>;
}

export function Summary({ label, value, note, delta, unit = "", against = "the week before", active, onClick }: {
  label: string; value: string; note: string; delta: number | null; unit?: string; against?: string; active: boolean; onClick: () => void;
}) {
  return (
    <button onClick={onClick} aria-pressed={active}
      className={`flex flex-col items-start text-left border-2 border-black rounded-lg p-5 shadow-[4px_4px_0_0_#000] ${active ? "bg-[#024BAB]/10" : "bg-white hover:bg-[#024BAB]/5"}`}>
      <p className="text-sm font-black">{label}</p>
      <p className="text-5xl font-black tracking-tight mt-2">{value}</p>
      <p className="text-sm mt-3"><Delta value={delta} unit={unit} against={against} /></p>
      <p className="text-xs text-muted-foreground mt-1">{note}</p>
    </button>
  );
}

function Trend({ title, series, weeks, unit = "" }: { title: string; series: (Series & { key: "clients" | "wau" | "app" | "web" | "retention" })[]; weeks: Week[]; unit?: string }) {
  const field = series[0].key;
  const known = weeks.filter((w) => w[field] != null);
  const from = known[0]?.[field], to = known[known.length - 1]?.[field];
  // A share (%) moves in points; a count grows in percent.
  const change = known.length < 2 ? null : unit ? Math.round((to! - from!) * 10) / 10 : from ? Math.round(((to! - from) / from) * 100) : null;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="font-black text-lg">{title}</CardTitle>
        <p className="text-xs text-muted-foreground font-bold">
          {series.length > 1 ? "People who use both count in both lines" : change == null ? "The trend shows once there are two full weeks of data" : `${change > 0 ? "+" : ""}${change}${unit ? " points" : "%"} since ${day(known[0].end)}`}
        </p>
      </CardHeader>
      <CardContent>
        {known.length === 0 ? <p className="text-sm text-muted-foreground">No data for these filters.</p>
          : <TrendChart data={weeks} x="end" xLabel={day} title={(d) => `Week ending ${day(d)}`} series={series} unit={unit} />}
      </CardContent>
    </Card>
  );
}

export function ProductAdoption({ product, title }: { product: ReportProduct; title: string }) {
  const words = WORDS[product];
  const [platform, setPlatform] = useState("all");
  const [plan, setPlan] = useState("all");
  const [location, setLocation] = useState("");
  const [company, setCompany] = useState("");
  const [end, setEnd] = useState(today);
  const [span, setSpan] = useState(12);
  const [view, setView] = useState<View>("clients");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let stale = false; // a slower answer for older filters must not replace the current one
    setLoading(true);
    const qs = new URLSearchParams({ product, platform, plan, location, company, end });
    loadReport<Data>(`/api/product-adoption?${qs}`, (d) => { if (!stale) { setData(d); setError(null); setLoading(false); } })
      .catch((e) => { if (!stale) { setData(null); setError(e.message); } })
      .finally(() => { if (!stale) setLoading(false); });
    return () => { stale = true; };
  }, [product, platform, plan, location, company, end]);

  const customers = data?.customers ?? [];
  const weeks = data?.weeks.slice(-span) ?? [];
  const [prev, now] = data ? data.weeks.slice(-2) : [];
  const diff = (k: "clients" | "wau" | "retention") =>
    now?.[k] == null || prev?.[k] == null ? null : Math.round((now[k]! - prev[k]!) * 10) / 10;
  const rows = customers.filter(VIEWS[view].keep).sort(VIEWS[view].sort);
  const chosen = customers.find((c) => c.id === company);
  const filtered = platform !== "all" || plan !== "all" || location || company || end !== today();
  // Changing plan or location can drop the chosen customer from the list, so start again from everyone.
  const narrow = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => { set(e.target.value); setCompany(""); };
  const reset = () => { setPlatform("all"); setPlan("all"); setLocation(""); setCompany(""); setEnd(today()); };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <div className="flex items-center gap-3"><ChartLine className="w-8 h-8 shrink-0" /><h1 className="text-4xl font-black tracking-tighter">{title.toUpperCase()} · USAGE &amp; ADOPTION</h1></div>
        <p className="text-sm text-muted-foreground font-bold mt-1">Who uses the product, how that is growing, and who has stopped.</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <Filter label="Device">
          <select className={control} value={platform} onChange={(e) => setPlatform(e.target.value)}>
            <option value="all">Mobile + desktop</option><option value="app">Mobile app</option><option value="web">Desktop / web</option>
          </select>
        </Filter>
        <Filter label="Plan">
          <select className={control} value={plan} onChange={narrow(setPlan)}>
            <option value="all">All plans</option>{(Object.keys(words.plans) as PlanKey[]).map((p) => <option key={p} value={p}>{words.plans[p]}</option>)}
          </select>
        </Filter>
        <Filter label="Location">
          <select className={control} value={location} onChange={narrow(setLocation)}>
            <option value="">All locations</option>
            {(data?.locations ?? (location ? [location] : [])).map((l) => <option key={l}>{l}</option>)}
          </select>
        </Filter>
        <Filter label="Customer">
          <select className={`${control} w-56`} value={company} onChange={(e) => setCompany(e.target.value)}>
            <option value="">All customers</option>
            {[...customers].sort(VIEWS.clients.sort).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Filter>
        <Filter label="Week ending">
          <input type="date" className={control} value={end} max={today()} onChange={(e) => setEnd(e.target.value || today())} />
        </Filter>
        <Filter label="Show">
          <select className={control} value={span} onChange={(e) => setSpan(Number(e.target.value))}>
            <option value={4}>4 weeks</option><option value={8}>8 weeks</option><option value={12}>12 weeks</option>
          </select>
        </Filter>
        {filtered && <button onClick={reset} className="h-10 px-2 text-sm font-black underline">Clear filters</button>}
      </div>

      {error && <div className="border-2 border-red-400 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div>}
      {loading && !data && <DashboardSkeleton />}

      {data && now && (
        <div className={`space-y-6 ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <div className="grid md:grid-cols-3 gap-4">
            <Summary label="Clients" value={n(now.clients)} delta={diff("clients")} active={view === "clients"} onClick={() => setView("clients")}
              note={chosen ? chosen.name : `${n(customers.filter(VIEWS.wau.keep).length)} used the product this week`} />
            <Summary label="Weekly active users" value={now.wau == null ? "—" : n(now.wau)} delta={diff("wau")} active={view === "wau"} onClick={() => setView("wau")}
              note="People who opened the product in these 7 days" />
            <Summary label="User retention" value={now.retention == null ? "—" : `${now.retention}%`} delta={diff("retention")} unit=" points" active={view === "retention"} onClick={() => setView("retention")}
              note="Of last week's active users, how many came back" />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Trend title="Client growth" series={[{ key: "clients", name: "Clients", color: BLUE }]} weeks={weeks} />
            <Trend title="Weekly active user growth" series={[{ key: "wau", name: "Active users", color: BLUE }]} weeks={weeks} />
            <Trend title="User retention" series={[{ key: "retention", name: "Came back", color: BLUE }]} weeks={weeks} unit="%" />
            {platform === "all" && <Trend title="Mobile app and desktop users" series={[{ key: "app", name: "Mobile app", color: ORANGE }, { key: "web", name: "Desktop / web", color: BLUE }]} weeks={weeks} />}
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer font-bold w-fit">See weekly numbers</summary>
            <Table className="mt-2 bg-white tabular-nums">
              <TableHeader><TableRow>{["Week ending", "Clients", "Active users", "Retention"].map((h) => <TableHead key={h} className="font-black">{h}</TableHead>)}</TableRow></TableHeader>
              <TableBody>{[...weeks].reverse().map((w) => (
                <TableRow key={w.end}><TableCell>{day(w.end)}</TableCell><TableCell>{n(w.clients)}</TableCell><TableCell>{w.wau == null ? "—" : n(w.wau)}</TableCell><TableCell>{w.retention == null ? "—" : `${w.retention}%`}</TableCell></TableRow>
              ))}</TableBody>
            </Table>
            {data.trackedSince && <p className="text-xs text-muted-foreground mt-2">Usage data starts {day(data.trackedSince)}. Weeks before the first full one show “—”. Usage is kept for 90 days.</p>}
          </details>

          <Card>
            <CardHeader className="gap-3">
              <CardTitle className="font-black text-lg">Customers</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                {(Object.keys(VIEWS) as View[]).map((v) => (
                  <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
                    className={`border-2 border-black rounded-lg px-3 py-1.5 text-sm font-black ${view === v ? "bg-[#024BAB] text-white" : "bg-white"}`}>
                    {VIEWS[v].label} ({customers.filter(VIEWS[v].keep).length})
                  </button>
                ))}
                {chosen && <button onClick={() => setCompany("")} className="flex items-center gap-1 px-2 text-sm font-black underline">Showing {chosen.name} <X className="w-4 h-4" aria-label="Clear customer" /></button>}
              </div>
            </CardHeader>
            <CardContent className="overflow-auto max-h-[36rem]">
              <Table className="tabular-nums">
                <TableHeader><TableRow>
                  {["Customer", "Plan", "Location", words.people, "Active users", "Week before", "Retention", "Last active"].map((h) => (
                    <TableHead key={h} className="font-black text-xs whitespace-nowrap">{h}</TableHead>
                  ))}
                </TableRow></TableHeader>
                <TableBody>
                  {rows.map((c) => (
                    <TableRow key={c.id} className={c.id === company ? "bg-[#024BAB]/10" : ""}>
                      <TableCell className="font-black">
                        <button onClick={() => setCompany(c.id === company ? "" : c.id)} className="flex items-center gap-2 text-left hover:underline" title="Show only this customer above">
                          <ArrowRight className="w-4 h-4 shrink-0" />{c.name}
                        </button>
                      </TableCell>
                      <TableCell>{words.plans[c.plan]}</TableCell>
                      <TableCell>{c.location}</TableCell>
                      <TableCell>{n(c.employees)}</TableCell>
                      <TableCell className="font-black">{n(c.wau)}</TableCell>
                      <TableCell>{n(c.prevWau)}</TableCell>
                      <TableCell>{c.retention == null ? "—" : `${c.retention}% (${c.retained} of ${c.prevWau})`}</TableCell>
                      <TableCell className="whitespace-nowrap">{c.lastActive ? day(c.lastActive) : "No recent activity"}</TableCell>
                    </TableRow>
                  ))}
                  {rows.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-6">No customers match</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
