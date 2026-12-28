"use client";

import { DashboardSkeleton } from "@/components/ui/skeletons";
import { useEffect, useRef, useState } from "react";
import { LayoutGrid, Trophy } from "lucide-react";
import { control, Filter, Summary } from "@/components/product-adoption";
import { BLUE, ORANGE, TEAL, TrendChart } from "@/components/trend-chart";
import { loadReport } from "@/lib/load-list";
import { WORDS, type PlanKey, type ReportProduct } from "@/lib/product-words";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Feature = { key: string; label: string; unit: string; auto?: boolean }; // auto: done by the system, not by a person
// Arrays hold one value per month, oldest first. status: 0 no account yet, 1 not used, 2 active, 3 using properly.
type Client = {
  id: string; name: string; plan: PlanKey; location: string; employees: number; createdMonth: number;
  usage: Record<string, number[]>; days: number[]; used: number[]; status: number[];
};
type Data = { months: string[]; features: Feature[]; clients: Client[]; locations: string[] };
type View = "all" | "new" | "active" | "proper" | "idle";

const n = (v: number) => new Intl.NumberFormat("en-IN").format(v);
const month = (m: string, long = false) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: long ? "long" : "short", year: long ? "numeric" : "2-digit", timeZone: "UTC" });
const STATUS = ["No account yet", "Not used", "Active", "Using properly"];
const VIEWS: Record<View, { label: string; keep: (c: Client, i: number) => boolean }> = {
  all: { label: "All", keep: (c, i) => c.status[i] > 0 },
  proper: { label: "Using properly", keep: (c, i) => c.status[i] === 3 },
  active: { label: "Active", keep: (c, i) => c.status[i] >= 2 },
  idle: { label: "Not used", keep: (c, i) => c.status[i] === 1 },
  new: { label: "New", keep: (c, i) => c.createdMonth === i },
};

export function ProductFeatures({ product, title }: { product: ReportProduct; title: string }) {
  const words = WORDS[product];
  const [plan, setPlan] = useState("all");
  const [location, setLocation] = useState("");
  const [company, setCompany] = useState("");
  const [picked, setPicked] = useState(""); // "" = the latest month
  const [feature, setFeature] = useState(words.firstFeature);
  const [measure, setMeasure] = useState<"clients" | "records">("clients");
  const [view, setView] = useState<View>("all");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const detail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stale = false; // a slower answer for older filters must not replace the current one
    setLoading(true);
    loadReport<Data>(`/api/product-adoption?${new URLSearchParams({ product, report: "features", plan, location })}`, (d) => { if (!stale) { setData(d); setError(null); setLoading(false); } })
      .catch((e) => { if (!stale) { setData(null); setError(e.message); } })
      .finally(() => { if (!stale) setLoading(false); });
    return () => { stale = true; };
  }, [product, plan, location]);

  const months = data?.months ?? [];
  const i = Math.max(0, picked ? months.indexOf(picked) : months.length - 1);
  const clients = data?.clients ?? [];
  const shown = company ? clients.filter((c) => c.id === company) : clients;
  const count = (v: View, at: number) => shown.filter((c) => VIEWS[v].keep(c, at)).length;
  const diff = (v: View) => (i > 0 ? count(v, i) - count(v, i - 1) : null);
  const accounts = months.map((m, k) => ({ month: m, total: count("all", k), new: count("new", k), active: count("active", k), proper: count("proper", k) }));
  const share = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

  const features = (data?.features ?? []).map((f) => {
    const top = shown.map((c) => ({ id: c.id, name: c.name, count: c.usage[f.key]?.[i] ?? 0 })).filter((c) => c.count).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const trend = months.map((m, k) => ({
      month: m,
      clients: shown.filter((c) => c.usage[f.key]?.[k]).length,
      records: shown.reduce((s, c) => s + (c.usage[f.key]?.[k] ?? 0), 0),
    }));
    return { ...f, top, trend };
  }).sort((a, b) => b.top.length - a.top.length);
  const open = features.find((f) => f.key === feature) ?? features[0];
  const ranked = shown.filter((c) => VIEWS[view].keep(c, i)).sort((a, b) => b.status[i] - a.status[i] || b.used[i] - a.used[i] || b.days[i] - a.days[i] || a.name.localeCompare(b.name));
  const now = months[i] ?? "";
  const before = i > 0 ? month(months[i - 1]) : "";
  const running = i === months.length - 1;
  const narrow = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => { set(e.target.value); setCompany(""); };
  const show = (key: string) => { setFeature(key); detail.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <div className="flex items-center gap-3"><LayoutGrid className="w-8 h-8 shrink-0" /><h1 className="text-4xl font-black tracking-tighter">{title.toUpperCase()} · ACCOUNTS &amp; FEATURES</h1></div>
        <p className="text-sm text-muted-foreground font-bold mt-1">New, active and properly used accounts each month, and which client uses which feature most.</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <Filter label="Month">
          <select className={control} value={now} onChange={(e) => setPicked(e.target.value)}>
            {[...months].reverse().map((m) => <option key={m} value={m}>{month(m, true)}</option>)}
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
            {[...clients].sort((a, b) => a.name.localeCompare(b.name)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Filter>
      </div>

      {error && <div className="border-2 border-red-400 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div>}
      {loading && !data && <DashboardSkeleton />}

      {data && open && (
        <div className={`space-y-6 ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Summary label="Total accounts" value={n(count("all", i))} delta={diff("all")} against={before} active={view === "all"} onClick={() => setView("all")} note={running ? `${month(now, true)} so far` : month(now, true)} />
            <Summary label="New accounts" value={n(count("new", i))} delta={diff("new")} against={before} active={view === "new"} onClick={() => setView("new")} note={`${shown.filter((c) => c.createdMonth === i && c.status[i] >= 2).length} of them started using it`} />
            <Summary label="Active accounts" value={n(count("active", i))} delta={diff("active")} against={before} active={view === "active"} onClick={() => setView("active")} note={`${share(count("active", i), count("all", i))} of accounts used at least one feature`} />
            <Summary label="Using properly" value={n(count("proper", i))} delta={diff("proper")} against={before} active={view === "proper"} onClick={() => setView("proper")} note={words.proper} />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="font-black text-lg">Accounts by month</CardTitle></CardHeader>
              <CardContent>
                <TrendChart data={accounts} x="month" xLabel={month} height={300} series={[
                  { key: "active", name: "Active", color: BLUE }, { key: "proper", name: "Using properly", color: TEAL }, { key: "new", name: "New", color: ORANGE },
                ]} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="font-black text-lg">Month by month</CardTitle></CardHeader>
              <CardContent className="overflow-auto max-h-96">
                <Table className="tabular-nums">
                  <TableHeader><TableRow>{["Month", "Total", "New", "Active", "Properly"].map((h) => <TableHead key={h} className="font-black text-xs h-9 px-2">{h}</TableHead>)}</TableRow></TableHeader>
                  <TableBody>{[...accounts].reverse().map((a) => (
                    <TableRow key={a.month} className={a.month === now ? "bg-[#024BAB]/10" : ""}>
                      <TableCell className="p-2 font-black whitespace-nowrap"><button className="hover:underline" onClick={() => setPicked(a.month)}>{month(a.month)}</button></TableCell>
                      <TableCell className="p-2">{n(a.total)}</TableCell><TableCell className="p-2">{n(a.new)}</TableCell>
                      <TableCell className="p-2 whitespace-nowrap">{n(a.active)} ({share(a.active, a.total)})</TableCell>
                      <TableCell className="p-2 whitespace-nowrap">{n(a.proper)} ({share(a.proper, a.total)})</TableCell>
                    </TableRow>
                  ))}</TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          <div ref={detail} className="scroll-mt-4">
            <Card>
              <CardHeader className="gap-3">
                <CardTitle className="font-black text-lg">Feature in detail</CardTitle>
                <div className="flex flex-wrap items-end gap-3">
                  <Filter label="Feature">
                    <select className={control} value={open.key} onChange={(e) => setFeature(e.target.value)}>
                      {features.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                    </select>
                  </Filter>
                  <Filter label="Line shows">
                    <select className={control} value={measure} onChange={(e) => setMeasure(e.target.value as typeof measure)}>
                      <option value="clients">Clients using it</option><option value="records">Total {open.unit}</option>
                    </select>
                  </Filter>
                </div>
              </CardHeader>
              <CardContent className="grid lg:grid-cols-2 gap-8">
                <TrendChart data={open.trend} x="month" xLabel={month} height={260} series={[{ key: measure, name: measure === "clients" ? "Clients" : open.unit, color: BLUE }]} />
                <div>
                  <p className="text-sm font-black mb-3">Best clients in {month(now, true)}, by {open.unit}</p>
                  {open.top.length === 0 && <p className="text-sm text-muted-foreground">No client used this in {month(now, true)}.</p>}
                  <ol className="space-y-2.5">
                    {open.top.slice(0, 8).map((c, k) => (
                      <li key={c.id} className="text-sm">
                        <div className="flex justify-between gap-3"><span className="truncate">{k + 1}. {c.name}</span><span className="font-black tabular-nums">{n(c.count)}</span></div>
                        <div className="h-2 mt-1 bg-[#024BAB]/10 rounded-r"><div className="h-2 bg-[#024BAB] rounded-r" style={{ width: `${(c.count / open.top[0].count) * 100}%` }} /></div>
                      </li>
                    ))}
                  </ol>
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <h2 className="text-2xl font-black tracking-tighter">All features</h2>
            <p className="text-sm text-muted-foreground font-bold">Clients using each one over 12 months, most used first. Click a feature to open it above.</p>
          </div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {features.map((f) => (
              <button key={f.key} onClick={() => show(f.key)} aria-pressed={f.key === open.key}
                className={`flex flex-col items-start text-left min-w-0 border-2 border-black rounded-lg p-4 shadow-[4px_4px_0_0_#000] ${f.key === open.key ? "bg-[#024BAB]/10" : "bg-white hover:bg-[#024BAB]/5"}`}>
                <p className="text-sm font-black">{f.label}</p>
                <p className="mt-1"><span className="text-3xl font-black">{n(f.top.length)}</span> <span className="text-sm text-muted-foreground">{f.top.length === 1 ? "client" : "clients"}</span></p>
                <Spark values={f.trend.map((t) => t.clients)} label={`${f.label}: clients per month, ${f.trend.map((t) => `${month(t.month)} ${t.clients}`).join(", ")}`} />
                <p className="text-xs mt-3 flex items-center gap-1.5 min-w-0 max-w-full">
                  {f.top[0] ? <><Trophy className="w-3.5 h-3.5 shrink-0" aria-label="Best client" /><span className="truncate font-black">{f.top[0].name}</span></> : <span className="text-muted-foreground">Nobody this month</span>}
                </p>
                {f.top[0] && <p className="text-xs text-muted-foreground mt-0.5">{n(f.top[0].count)} {f.top[0].count === 1 ? f.unit.replace(/ies$/, "y").replace(/s$/, "") : f.unit}</p>}
              </button>
            ))}
          </div>

          <Card>
            <CardHeader className="gap-3">
              <CardTitle className="font-black text-lg">Best clients overall, {month(now, true)}</CardTitle>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(VIEWS) as View[]).map((v) => (
                  <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
                    className={`border-2 border-black rounded-lg px-3 py-1.5 text-sm font-black ${view === v ? "bg-[#024BAB] text-white" : "bg-white"}`}>{VIEWS[v].label} ({count(v, i)})</button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="overflow-auto max-h-[36rem]">
              <Table className="tabular-nums">
                <TableHeader><TableRow>{["Rank", "Client", "Status", "Features used", words.days, words.people, "Plan", "Most used"].map((h) => <TableHead key={h} className="font-black text-xs whitespace-nowrap">{h}</TableHead>)}</TableRow></TableHeader>
                <TableBody>
                  {ranked.map((c, k) => (
                    <TableRow key={c.id}>
                      <TableCell>{k + 1}</TableCell>
                      <TableCell className="font-black">{c.name}</TableCell>
                      <TableCell className={`font-black whitespace-nowrap ${c.status[i] === 3 ? "text-green-700" : c.status[i] === 1 ? "text-red-600" : ""}`}>{STATUS[c.status[i]]}</TableCell>
                      <TableCell>{c.used[i]}</TableCell>
                      <TableCell>{c.days[i]}</TableCell>
                      <TableCell>{n(c.employees)}</TableCell>
                      <TableCell>{words.plans[c.plan]}</TableCell>
                      <TableCell>{data.features.filter((f) => !f.auto && !["selfie", "device"].includes(f.key) && c.usage[f.key]?.[i]).sort((a, b) => c.usage[b.key][i] - c.usage[a.key][i]).slice(0, 3).map((f) => f.label).join(", ") || "—"}</TableCell>
                    </TableRow>
                  ))}
                  {ranked.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-6">No clients match</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

// Small line without axes: the shape only. The exact months are in the feature detail chart.
function Spark({ values, label }: { values: number[]; label: string }) {
  const max = Math.max(1, ...values);
  const at = (v: number, k: number) => [4 + (k / Math.max(1, values.length - 1)) * 192, 44 - (v / max) * 38];
  const [x, y] = at(values[values.length - 1] ?? 0, values.length - 1);
  return (
    <svg viewBox="0 0 200 48" className="w-full mt-2" role="img" aria-label={label}>
      <line x1="4" x2="196" y1="44" y2="44" stroke="#d1d5db" />
      <polyline points={values.map((v, k) => at(v, k).join(",")).join(" ")} fill="none" stroke={BLUE} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x} cy={y} r="4" fill={BLUE} stroke="#fff" strokeWidth="2" />
    </svg>
  );
}
