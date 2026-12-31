"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, X } from "lucide-react";
import { DashboardSkeleton } from "@/components/ui/skeletons";

// Behaviour, retention and marketing view of a product (backend: hrms/backend/utils/usageInsights.js).
const n = (v: number | null | undefined) => (v == null ? "—" : new Intl.NumberFormat("en-IN").format(v));
const p = (v: number | null | undefined) => (v == null ? "—" : `${v}%`);
const time = (s: number | null | undefined) =>
  s == null ? "—" : s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
const date = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" }) : "—");
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const VERB: Record<string, string> = { POST: "Add / submit", PUT: "Update", PATCH: "Update", DELETE: "Delete" };
const NAMED: Record<string, string> = {
  "POST /attendance/self-mark": "Marked own attendance",
  "POST /leaves": "Applied for leave",
  "POST /employees": "Added an employee",
  "POST /loans/request": "Requested a loan",
  "POST /support": "Raised a support ticket",
  "PUT /tax/declaration": "Saved tax declaration",
};
const actionName = (label: string) => {
  if (NAMED[label]) return NAMED[label];
  const [verb, path = ""] = label.split(" ");
  return `${VERB[verb] ?? verb}: ${path.split("/").filter((x) => x && x !== ":id").join(" › ").replace(/-/g, " ")}`;
};
const NEXT: Record<string, string> = {
  champion: "Ask for a review, referral or case study",
  active: "Push unused features to more staff",
  new: "Onboarding call",
  "never used": "Onboarding call: never opened since tracking began",
  cooling: "Call this week, usage is dropping",
  lost: "Win-back offer",
};
const SEG_COLOR: Record<string, string> = { champion: "bg-green-200", active: "bg-green-100", new: "bg-blue-100", "never used": "bg-gray-200", cooling: "bg-yellow-200", lost: "bg-red-200" };

function saveCsv(name: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const cell = (v: unknown) => {
    let s = Array.isArray(v) ? v.join(" | ") : v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?[\d\s]+(\.\d+)?$/.test(s)) s = `'${s}`; // customer text must not run as a formula in Excel
    return `"${s.replace(/"/g, '""')}"`;
  };
  const cols = Object.keys(rows[0]);
  const csv = "\uFEFF" + [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${name}-${new Date().toISOString().slice(0, 10)}.csv` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="border-2 border-black p-4 bg-white shadow-[4px_4px_0_0_#000]">
      <p className="text-xs font-black uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-3xl font-black mt-1">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}

function Section({ title, hint, csv, children }: { title: string; hint?: string; csv?: () => void; children: React.ReactNode }) {
  return (
    <Card className="border-2 border-black">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="font-black text-lg">{title}</CardTitle>
          {csv && <Button variant="outline" size="sm" onClick={csv} className="border-2 border-black font-bold shrink-0"><Download className="w-4 h-4 mr-1" /> CSV</Button>}
        </div>
        {hint && <p className="text-xs text-muted-foreground font-bold">{hint}</p>}
      </CardHeader>
      <CardContent className="overflow-auto max-h-[34rem]">{children}</CardContent>
    </Card>
  );
}

function Grid({ heads, rows, empty = "No data yet" }: { heads: string[]; rows: React.ReactNode[][]; empty?: string }) {
  return (
    <Table>
      <TableHeader><TableRow>{heads.map((h) => <TableHead key={h} className="font-black text-xs uppercase whitespace-nowrap">{h}</TableHead>)}</TableRow></TableHeader>
      <TableBody>
        {rows.map((r, i) => <TableRow key={i} className="text-xs">{r.map((c, j) => <TableCell key={j} className={j === 0 ? "font-black" : ""}>{c}</TableCell>)}</TableRow>)}
        {rows.length === 0 && <TableRow><TableCell colSpan={heads.length} className="text-center text-muted-foreground py-6">{empty}</TableCell></TableRow>}
      </TableBody>
    </Table>
  );
}

function Cohorts({ rows }: { rows: any[] }) {
  const width = Math.max(0, ...rows.map((r) => r.weeks.length));
  return (
    <table className="text-xs w-full">
      <thead><tr>{["First seen", "Size", ...Array.from({ length: width }, (_, i) => `W${i}`)].map((h) => <th key={h} className="p-1 text-left font-black uppercase whitespace-nowrap">{h}</th>)}</tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.from}>
            <td className="p-1 font-bold whitespace-nowrap">{date(r.from)} – {date(r.to)}</td>
            <td className="p-1 font-black">{r.size}</td>
            {r.weeks.map((w: any, i: number) => (
              <td key={i} className={`p-1 text-center ${w.pct >= 55 ? "text-white" : ""} ${w.partial ? "italic opacity-70" : ""}`} style={{ background: `rgba(2,75,171,${(w.pct / 100).toFixed(2)})` }}
                title={`${w.n} of ${r.size}${w.partial ? " (week not finished)" : ""}`}>{w.pct}%</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function UsageInsights({ product }: { product: string }) {
  const [platform, setPlatform] = useState("all");
  const [days, setDays] = useState(30);
  const [company, setCompany] = useState<{ id: string; name: string } | null>(null);
  const [person, setPerson] = useState<{ id: string; name: string } | null>(null);
  const [segment, setSegment] = useState("");
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (live: () => boolean) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ product, view: "insights", platform, window: String(days * 1440), ...(company && { tenantId: company.id }), ...(person && { userId: person.id }) });
      const res = await apiFetch(`/api/product-metrics?${qs}`);
      const j = await res.json();
      if (!res.ok || !j.success) throw new Error(j.error ?? "Failed to load");
      if (!live()) return;
      setData(j);
      setError(null);
    } catch (e: any) {
      if (live()) { setData(null); setError(e.message); }
    } finally {
      if (live()) setLoading(false);
    }
  }, [product, platform, days, company, person]);
  useEffect(() => {
    let on = true; // ignore a slow answer for filters that have changed since
    load(() => on);
    return () => { on = false; };
  }, [load]);

  const s = data?.summary;
  const r = data?.retention;
  const vs = (now: number, before?: number) => (before ? `${now >= before ? "▲" : "▼"} ${Math.abs(Math.round(((now - before) / before) * 100))}% vs previous ${days}d` : undefined);
  const heatMax = Math.max(1, ...(data?.heatmap ?? []).flat());
  const peak = data && heatMax > 1 ? data.heatmap.flatMap((row: number[], d: number) => row.map((v, h) => ({ v, d, h }))).sort((a: any, b: any) => b.v - a.v)[0] : null;
  const dauMax = Math.max(1, ...(r?.dau ?? []).map((d: any) => d.users));
  const companies = (data?.companies ?? []).filter((c: any) => !segment || c.segment === segment);
  const segCount = (k: string) => (data?.companies ?? []).filter((c: any) => c.segment === k).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex border-2 border-black">
          {["all", "web", "app"].map((x) => <button key={x} onClick={() => setPlatform(x)} className={`px-4 py-2 text-sm font-black uppercase ${platform === x ? "bg-[#024BAB] text-white" : "bg-white"}`}>{x}</button>)}
        </div>
        <div className="flex border-2 border-black">
          {[1, 7, 30, 90].map((d) => <button key={d} onClick={() => setDays(d)} className={`px-4 py-2 text-sm font-black uppercase ${days === d ? "bg-black text-white" : "bg-white"}`}>{d}d</button>)}
        </div>
        {company && <button onClick={() => setCompany(null)} className="border-2 border-black bg-yellow-200 px-3 py-2 text-xs font-black flex items-center gap-1">Company: {company.name} <X className="w-3 h-3" /></button>}
        {person && <button onClick={() => setPerson(null)} className="border-2 border-black bg-yellow-200 px-3 py-2 text-xs font-black flex items-center gap-1">Person: {person.name} <X className="w-3 h-3" /></button>}
        {loading && data && <span className="text-sm font-bold">Loading…</span>}
      </div>
      {error && <div className="border-2 border-red-400 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div>}

      {loading && !data && <DashboardSkeleton />}

      {data && (
        <>
          <p className="text-xs text-muted-foreground font-bold">
            Tracking since {date(data.trackingSince)}, kept 90 days. Signed-in people only. Time counts a screen while the person is doing something; silence over 10 minutes is left out.
          </p>
          {!data.detail && (
            <div className="border-2 border-black bg-yellow-100 p-3 text-sm font-bold">
              Clicks, saved actions, time-to-finish and traffic source are not being recorded: set USAGE_DETAIL=1 on the backend after the privacy policy covers them. Screens, time and retention below are live.
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="People active" value={n(s.users)} sub={vs(s.users, s.previous?.users) ?? `${n(s.companies)} companies`} />
            <Stat label="New / returning" value={`${n(s.newUsers)} / ${n(s.returningUsers)}`} sub="new = first seen in this period" />
            <Stat label="Visits" value={n(s.sessions)} sub={vs(s.sessions, s.previous?.sessions) ?? `${n(s.sessionsPerUser)} per person`} />
            <Stat label="Total time" value={time(s.totalSec)} sub={vs(s.totalSec, s.previous?.totalSec)} />
            <Stat label="Average visit" value={time(s.avgSessionSec)} sub={`half are under ${time(s.medianSessionSec)}`} />
            <Stat label="Screens per visit" value={n(s.screensPerSession)} sub={`${p(s.oneScreenPct)} leave after one screen`} />
            <Stat label="Actions saved" value={data.detail ? n(s.actions) : "off"} sub={data.detail ? `${n(s.failedActions)} failed` : undefined} />
            <Stat label="Clicks (web)" value={data.detail ? n(s.clicks) : "off"} />
          </div>

          <h2 className="text-2xl font-black tracking-tighter">RETENTION</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Daily / weekly / monthly" value={`${n(r.avgDau)} / ${n(r.wau)} / ${n(r.mau)}`} sub="active people, daily is an average" />
            <Stat label="Stickiness" value={p(r.stickinessPct)} sub="daily ÷ monthly active" />
            <Stat label="Came back after 1 / 7 / 30 days" value={`${p(r.day1.pct)} / ${p(r.day7.pct)} / ${p(r.day30.pct)}`} sub={`of ${n(r.day1.base)} / ${n(r.day7.base)} / ${n(r.day30.base)} people`} />
            <Stat label="Lost people" value={n(r.lostUsers)} sub="last seen 30 to 60 days ago" />
          </div>
          <Section title="Active people per day (last 30 days)" hint="Orange = first time seen that day.">
            <div className="flex items-end gap-1 h-32">
              {r.dau.map((d: any) => (
                <div key={d.day} className="flex-1 flex flex-col justify-end h-full" title={`${date(d.day)}: ${d.users} people, ${d.fresh} new`}>
                  <div className="bg-[#FA731C]" style={{ height: `${(d.fresh / dauMax) * 100}%` }} />
                  <div className="bg-[#024BAB]" style={{ height: `${((d.users - d.fresh) / dauMax) * 100}%` }} />
                </div>
              ))}
            </div>
          </Section>
          <div className="grid xl:grid-cols-2 gap-6">
            <Section title="People: % who came back each week" hint="W0 is the week they were first seen. The oldest row also holds everyone who was a customer before tracking began."><Cohorts rows={r.users} /></Section>
            <Section title="Companies: % still using each week" hint="Same reading, counted per company. Faded cells are weeks that are not finished."><Cohorts rows={r.companies} /></Section>
          </div>

          <h2 className="text-2xl font-black tracking-tighter">WHAT PEOPLE DO</h2>
          <Section title="Screens: who opens them and how long they stay" csv={() => saveCsv(`${product}-screens`, data.screens.map((x: any) => ({ ...x, actions: x.actions.map((a: any) => `${a.name} (${a.count})`), clicks: x.clicks.map((a: any) => `${a.name} (${a.count})`) })))}>
            <Grid heads={["Screen", "Opens", "People", "% of people", "Companies", "Total time", "Typical stay", "Ends visit here", "Errors", "What they do there"]}
              rows={data.screens.map((x: any) => [x.path, n(x.views), n(x.users), p(x.reachPct), n(x.companies), time(x.totalSec), time(x.medianSec), p(x.exitPct), n(x.errors),
                [...x.actions.map((a: any) => `${actionName(a.name)} ×${a.count}`), ...x.clicks.map((a: any) => `“${a.name}” ×${a.count}`)].join(", ") || "—"])} />
          </Section>
          {data.detail && (
            <div className="grid xl:grid-cols-2 gap-6">
              <Section title="Actions: what gets done and how long it takes" hint="Typical time = active time from opening the screen until the action is saved." csv={() => saveCsv(`${product}-actions`, data.actions.map((a: any) => ({ action: actionName(a.label), ...a })))}>
                <Grid heads={["Action", "Times", "People", "Companies", "Typical time", "Failed", "From screen"]}
                  rows={data.actions.map((a: any) => [<span key="a" title={a.label}>{actionName(a.label)}</span>, n(a.count), n(a.users), n(a.companies), time(a.medianSec), a.failed ? `${n(a.failed)} (${p(a.failedPct)})` : "0", a.screen ?? "—"])} />
              </Section>
              <Section title="Buttons and links clicked (web)" csv={() => saveCsv(`${product}-clicks`, data.clicks)}>
                <Grid heads={["Button", "Screen", "Clicks", "People"]} rows={data.clicks.map((c: any) => [c.label, c.path, n(c.count), n(c.users)])} />
              </Section>
            </div>
          )}
          <div className="grid xl:grid-cols-2 gap-6">
            <Section title="Where people go next"><Grid heads={["From", "To", "Times"]} rows={data.flows.map((f: any) => [f.from, f.to, n(f.count)])} /></Section>
            <Section title="Busiest hours (IST)" hint={peak ? `Peak: ${DAYS[peak.d]} ${peak.h}:00 to ${peak.h + 1}:00. A good slot for announcements and campaigns.` : undefined}>
              <div className="space-y-1">
                {data.heatmap.map((row: number[], d: number) => (
                  <div key={d} className="flex items-center gap-px text-[10px] font-bold">
                    <span className="w-8">{DAYS[d]}</span>
                    {row.map((v, h) => <div key={h} className="flex-1 h-6 border border-black/10" style={{ background: `rgba(250,115,28,${v / heatMax})` }} title={`${DAYS[d]} ${h}:00: ${v} screens opened`} />)}
                  </div>
                ))}
                <div className="flex gap-px text-[10px] font-bold"><span className="w-8" />{Array.from({ length: 24 }, (_, h) => <span key={h} className="flex-1 text-center">{h % 3 === 0 ? h : ""}</span>)}</div>
              </div>
            </Section>
          </div>
          <Section title={`People (${n(data.people.length)})`} hint="Click a name to see only that person's screens, time and actions." csv={() => saveCsv(`${product}-people`, data.people)}>
            <Grid heads={["Person", "Company", "Role", "Web / app", "Visits", "Active days", "Time", "Opens", "Actions", "Most time on", "Last seen"]}
              rows={data.people.map((u: any) => [<button key="u" className="underline text-left" onClick={() => setPerson({ id: u.userId, name: u.name ?? u.userId })}>{u.name ?? u.email ?? u.userId}</button>,
                u.company ?? "—", u.role ?? "—", u.platforms.join(" + "), n(u.sessions), n(u.activeDays), time(u.totalSec), n(u.views), data.detail ? n(u.actions) : "—", u.topScreen ?? "—", new Date(u.last).toLocaleString("en-IN")])} />
          </Section>

          {/* One person's data would make every other company look unused. */}
          {!person && (<>
          <h2 className="text-2xl font-black tracking-tighter">MARKETING</h2>
          {!company && (
            <Section title="Customer funnel (all time)" hint="Where companies stop on the way from signup to paying and active.">
              <div className="space-y-2">
                {data.funnel.map((f: any, i: number) => {
                  const before = data.funnel[i - 1]?.n;
                  return (
                    <div key={f.step} className="text-xs font-bold">
                      <div className="flex justify-between"><span>{f.step}</span><span>{n(f.n)}{before ? ` · ${Math.round((f.n / before) * 100)}% of previous step` : ""}</span></div>
                      <div className="h-4 bg-black/10"><div className="h-4 bg-[#024BAB]" style={{ width: `${(f.n / Math.max(1, data.funnel[0].n)) * 100}%` }} /></div>
                    </div>
                  );
                })}
              </div>
            </Section>
          )}
          <div className="flex flex-wrap gap-2">
            {Object.keys(NEXT).map((k) => (
              <button key={k} onClick={() => setSegment(segment === k ? "" : k)} title={NEXT[k]} aria-pressed={segment === k}
                className={`border-2 border-black px-3 py-2 text-xs font-black uppercase ${SEG_COLOR[k]} ${segment === k ? "shadow-[3px_3px_0_0_#000]" : ""}`}>{k} · {segCount(k)}</button>
            ))}
          </div>
          <Section title={`Companies (${n(companies.length)})`} hint={`${platform === "all" ? "" : `Counting ${platform} use only. `}Champion = seen this week and half or more of the staff used it in the last ${days}d. Cooling = nobody for 7+ days. Lost = 30+ days. CSV has the contact details and follows the chosen group.`}
            csv={() => saveCsv(`${product}-companies${segment ? `-${segment.replace(/ /g, "-")}` : ""}`, companies.map((c: any) => ({ ...c, nextStep: NEXT[c.segment] })))}>
            <Grid heads={["Company", "Group", "Next step", "Contact", "City", "Plan", "Renewal", "Staff / seats", "Staff using it", "Time", "Screens used", "Mostly uses", "Source", "Last seen"]}
              rows={companies.map((c: any) => [<button key="c" className="underline text-left" onClick={() => setCompany({ id: c.id, name: c.company })}>{c.company}</button>,
                <span key="s" className={`px-2 py-1 font-black whitespace-nowrap ${SEG_COLOR[c.segment]}`}>{c.segment}</span>, NEXT[c.segment],
                <span key="k">{c.contact ?? "—"}<span className="block text-muted-foreground">{c.email}</span><span className="block text-muted-foreground">{c.phone}</span></span>,
                c.city ?? "—", <span key="p">{c.plan ?? "—"}<span className="block text-muted-foreground">{c.paid ? c.planStatus : `${c.planStatus}, not paid`}</span></span>, date(c.renewal),
                <span key="e">{n(c.employees)} / {n(c.seats)}{c.nearSeatLimit && <span className="block font-black text-orange-700">upgrade chance</span>}</span>,
                `${n(c.activeUsers)} (${p(c.adoptionPct)})`, time(c.totalSec), n(c.screens), c.topScreens.join(", ") || "—", c.source ?? (data.detail ? "direct / unknown" : "—"),
                c.lastSeenDays == null ? "never" : c.lastSeenDays === 0 ? "today" : `${c.lastSeenDays}d ago`])} />
          </Section>
          </>)}
        </>
      )}
    </div>
  );
}
