"use client";

import { DashboardSkeleton } from "@/components/ui/skeletons";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Gauge, Mail, MessageCircle, Presentation, X } from "lucide-react";
import { BLUE, TrendChart } from "@/components/trend-chart";
import { apiFetch } from "@/lib/api-fetch";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Client = { id: string; name: string; email?: string; phone?: string; plan: string; employees: number; createdAt: string; lastUsed: string | null };
type List = "quiet" | "notStarted" | "upgrade" | "oneFeature" | "happy";
type Data = {
  companies: number; companiesActive: number; employees: number; employeesActive: number;
  plans: { paid: number; free: number; trial: number };
  records: { checkIns: number; payslips: number; leaves: number; tasks: number; km: number };
  months: string[]; companiesByMonth: number[]; employeesAdded: Record<string, number>; lists: Record<List, Client[]>;
};

const n = (v: number) => new Intl.NumberFormat("en-IN").format(v);
const date = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const month = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" });
const waLink = (phone?: string) => {
  const d = (phone ?? "").replace(/\D/g, "").replace(/^0+/, "");
  return d.length < 10 ? null : `https://wa.me/${d.length === 10 ? `91${d}` : d}`;
};

const LISTS: Record<List, { label: string; todo: string }> = {
  quiet: { label: "Stopped using", todo: "Used it before, but nothing for 14 days. Call and ask what went wrong." },
  notStarted: { label: "Never started", todo: "Signed up but recorded nothing in the last 12 months. Offer help with setup." },
  upgrade: { label: "Ready to pay", todo: "On free or trial and using it properly. Pitch the paid plan." },
  oneFeature: { label: "Using one feature", todo: "Active, but on a single feature. Show them payroll, leave or tasks." },
  happy: { label: "Happy clients", todo: "Paid and using it properly. Ask for a review, a testimonial or a referral." },
};

// The figures that are safe to show outside: totals only, never a client's name.
const publicFigures = (d: Data) => [
  { value: d.companies, label: "companies registered" },
  { value: d.employees, label: "employees managed" },
  { value: d.employeesActive, label: "employees marked attendance in the last 30 days" },
  { value: d.records.checkIns, label: "attendance check-ins recorded" },
  { value: d.records.payslips, label: "payslips processed" },
  { value: d.records.leaves, label: "leave requests handled" },
].filter((f) => f.value > 0);

export function ProductOverview({ title }: { title: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [list, setList] = useState<List>("quiet");
  const [present, setPresent] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let gone = false;
    apiFetch("/api/product-adoption?report=overview")
      .then(async (res) => {
        const j = await res.json();
        if (!res.ok || !j.success) throw new Error(j.error ?? "Failed to load");
        if (!gone) setData(j);
      })
      .catch((e) => { if (!gone) setError(e.message); });
    return () => { gone = true; };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${title} in numbers\n${publicFigures(data!).map((f) => `• ${n(f.value)} ${f.label}`).join("\n")}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { setError("Could not copy. Your browser blocked the clipboard."); }
  };

  const trend = data?.months.map((m, i) => ({ month: m, companies: data.companiesByMonth[i] ?? 0, employees: data.employeesAdded[m] ?? 0 })) ?? [];
  const tiles = data ? [
    { label: "Companies", value: data.companies, note: `${n(data.plans.paid)} paid, ${n(data.plans.trial)} trial, ${n(data.plans.free)} free` },
    { label: "Employees", value: data.employees, note: "In all companies, without super admins" },
    { label: "Companies active", value: data.companiesActive, note: "Used at least one feature in the last 30 days" },
    { label: "Employees active", value: data.employeesActive, note: "Marked attendance in the last 30 days" },
  ] : [];
  const records = data ? [
    ["Check-ins", data.records.checkIns], ["Payslips", data.records.payslips], ["Leave requests", data.records.leaves], ["Tasks", data.records.tasks], ["Km tracked by GPS", data.records.km],
  ] as [string, number][] : [];

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3"><Gauge className="w-8 h-8 shrink-0" /><h1 className="text-4xl font-black tracking-tighter">{title.toUpperCase()} · OVERVIEW</h1></div>
          <p className="text-sm text-muted-foreground font-bold mt-1">What is happening right now, and who to talk to next.</p>
        </div>
        {data && <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={copy} className="border-2 border-black font-bold">{copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}{copied ? "Copied" : "Copy numbers"}</Button>
          <Button onClick={() => setPresent(true)} className="border-2 border-black font-bold"><Presentation className="w-4 h-4 mr-1" />Show to a client</Button>
        </div>}
      </div>

      {error && <div className="border-2 border-red-400 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div>}
      {!data && !error && <DashboardSkeleton />}

      {data && (
        <>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {tiles.map((t) => (
              <div key={t.label} className="border-2 border-black rounded-lg bg-white p-5 shadow-[4px_4px_0_0_#000]">
                <p className="text-sm font-black">{t.label}</p>
                <p className="text-5xl font-black tracking-tight mt-2">{n(t.value)}</p>
                <p className="text-xs text-muted-foreground mt-3">{t.note}</p>
              </div>
            ))}
          </div>

          <Card>
            <CardHeader className="gap-3">
              <CardTitle className="font-black text-lg">Who to contact now</CardTitle>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(LISTS) as List[]).map((k) => (
                  <button key={k} onClick={() => setList(k)} aria-pressed={list === k}
                    className={`border-2 border-black rounded-lg px-3 py-1.5 text-sm font-black ${list === k ? "bg-[#024BAB] text-white" : "bg-white"}`}>{LISTS[k].label} ({n(data.lists[k].length)})</button>
                ))}
              </div>
              <p className="text-sm">{LISTS[list].todo}</p>
            </CardHeader>
            <CardContent className="overflow-auto max-h-[28rem]">
              <Table className="tabular-nums">
                <TableHeader><TableRow>{["Company", "Employees", "Plan", "Joined", "Last used", "Contact"].map((h) => <TableHead key={h} className="font-black text-xs whitespace-nowrap">{h}</TableHead>)}</TableRow></TableHeader>
                <TableBody>
                  {data.lists[list].map((c) => {
                    const wa = waLink(c.phone);
                    return (
                      <TableRow key={c.id}>
                        <TableCell className="font-black">{c.name}</TableCell>
                        <TableCell>{n(c.employees)}</TableCell>
                        <TableCell className="capitalize">{c.plan}</TableCell>
                        <TableCell className="whitespace-nowrap">{date(c.createdAt)}</TableCell>
                        <TableCell className="whitespace-nowrap">{c.lastUsed ? date(c.lastUsed) : "Never"}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-x-4 gap-y-1">
                            {wa && <a href={wa} target="_blank" rel="noreferrer" className="flex items-center gap-1 whitespace-nowrap underline"><MessageCircle className="w-4 h-4" aria-label="WhatsApp" />{c.phone}</a>}
                            {c.email && <a href={`mailto:${c.email}`} className="flex items-center gap-1 underline"><Mail className="w-4 h-4" aria-label="Email" />{c.email}</a>}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {data.lists[list].length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-6">Nobody in this list right now</TableCell></TableRow>}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="font-black text-lg">Total companies</CardTitle></CardHeader>
              <CardContent><TrendChart data={trend} x="month" xLabel={month} series={[{ key: "companies", name: "Companies", color: BLUE }]} /></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="font-black text-lg">Employees added each month</CardTitle></CardHeader>
              <CardContent><TrendChart data={trend} x="month" xLabel={month} series={[{ key: "employees", name: "Employees added", color: BLUE }]} /></CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="font-black text-lg">Recorded in {title} so far</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 md:grid-cols-5 gap-6">
                {records.map(([label, v]) => <div key={label}><dd className="text-3xl font-black">{n(v)}</dd><dt className="text-sm text-muted-foreground">{label}</dt></div>)}
              </dl>
            </CardContent>
          </Card>
          {present && <ClientScreen title={title} data={data} onClose={() => setPresent(false)} />}
        </>
      )}
    </div>
  );
}

function ClientScreen({ title, data, onClose }: { title: string; data: Data; onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  const [first, second, ...rest] = publicFigures(data);
  // Rendered on <body> so it covers the sidebar too, whatever the page around it does.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${title} in numbers`} className="fixed inset-0 z-[100] overflow-auto bg-[#024BAB] text-white">
      <button onClick={onClose} autoFocus aria-label="Close" className="absolute top-5 right-5 p-2 border-2 border-white rounded-lg bg-transparent text-white"><X className="w-5 h-5" /></button>
      <div className="min-h-full max-w-6xl mx-auto flex flex-col justify-center gap-12 p-8 md:p-12">
        <h2 className="text-2xl md:text-3xl font-black pr-14">{title} in numbers</h2>
        <div className="grid md:grid-cols-2 gap-10">
          {[first, second].filter(Boolean).map((f) => <div key={f.label}><p className="text-7xl md:text-9xl font-black tracking-tighter">{n(f.value)}</p><p className="text-xl md:text-2xl mt-2">{f.label}</p></div>)}
        </div>
        {rest.length > 0 && <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 border-t-2 border-white/40 pt-8">
          {rest.map((f) => <div key={f.label}><p className="text-4xl font-black tracking-tight">{n(f.value)}</p><p className="mt-1">{f.label}</p></div>)}
        </div>}
      </div>
    </div>,
    document.body,
  );
}
