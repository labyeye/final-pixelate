"use client";

import { useSearch } from "@/hooks/use-search";
import { DashboardSkeleton } from "@/components/ui/skeletons";
import { useEffect, useState } from "react";
import { Activity, AlertTriangle, Building2, CalendarCheck, Search, UserX } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { useAuth } from "@/hooks/use-auth";
import { Input } from "@/components/ui/input";
import { StatCard } from "@/components/ui/stat-card";
import { ClientAvatar } from "@/components/ui/client-avatar";
import { ExportMenu } from "@/components/ui/toolbar-menus";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AccountHealth } from "@/lib/product-health";
import { trendOf } from "@/lib/trend";

const PRODUCTS = [
  ["hrms", "Nest HR"],
  ["leads", "Nest Leads"],
  ["gym", "Nest Gym"],
  ["play", "Nest Academy"],
  ["care", "Nest Doc"],
  ["transport", "Nest Transport"],
];
const TONE: Record<string, string> = {
  Healthy: "border-green-600 bg-green-50 text-green-700",
  "Needs attention": "border-amber-500 bg-amber-50 text-amber-700",
  Inactive: "border-red-600 bg-red-50 text-red-700",
};

const ago = (d: unknown) => {
  if (!d) return "Never";
  const date = new Date(d as string);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86_400_000);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : `${days} days ago`;
};
const time = (d: unknown) => (d ? new Date(d as string).getTime() : 0);

const NO_ACCOUNTS: AccountHealth[] = [];

export default function ProductHealthPage() {
  const { user } = useAuth();
  const [product, setProduct] = useState("hrms");
  const [data, setData] = useState<{ accounts: AccountHealth[]; recordLabel: string; attendance: boolean } | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [only, setOnly] = useState("all");
  const [sort, setSort] = useState("login");

  useEffect(() => {
    if (user?.role !== "admin") return;
    let stale = false;
    setData(null);
    setError("");
    setOnly("all");
    apiFetch(`/api/product-health?product=${product}`)
      .then(async (res) => {
        const json = await res.json();
        if (stale) return;
        if (res.ok) setData(json);
        else setError(json.error || "Could not load");
      })
      .catch(() => !stale && setError("Could not load"));
    return () => {
      stale = true;
    };
  }, [product, user?.role]);

  const accounts = data?.accounts ?? NO_ACCOUNTS;
  const found = useSearch(accounts, (a) => `${a.name} ${a.email} ${a.phone}`, search);

  if (user?.role !== "admin") return <p className="p-6 font-bold">Only admins can see product usage.</p>;

  const attendance = !!data?.attendance;
  const label = data?.recordLabel ?? "Records";
  const views: Record<string, (a: AccountHealth) => boolean> = {
    all: () => true,
    active: (a) => a.activeLogins > 0,
    quiet: (a) => a.health === "Inactive",
    stale: (a) => a.issues.some((i) => i.startsWith("Nothing added") || i.endsWith("added")),
    unmarked: (a) => (a.notMarkedToday ?? 0) > 0,
  };
  const count = (v: string) => accounts.filter(views[v]).length;
  const rows = found
    .filter(views[only])
    .sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name, "en", { sensitivity: "base" }) : sort === "joined" ? time(b.joined) - time(a.joined) : time(b.lastLogin) - time(a.lastLogin),
    );

  const exportCsv = () => {
    const table = [
      ["Account", "Email", "Phone", "Status", "Last login", "Logins active (7 days)", "Total logins", label, "Last added", "Not marked today", "Issues"],
      ...rows.map((a) => [a.name, a.email, a.phone, a.health, ago(a.lastLogin), a.activeLogins, a.logins, a.records, ago(a.lastAdded), a.notMarkedToday ?? "", a.issues.join("; ")]),
    ];
    // names are typed by customers: stop Excel running one as a formula
    const cell = (v: unknown) => `"${String(v ?? "").replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
    const url = URL.createObjectURL(new Blob(["﻿" + table.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${product}-usage.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const cards = [
    { key: "all", label: "Customer accounts", icon: Building2 },
    { key: "active", label: "Logged in this week", icon: Activity },
    { key: "quiet", label: "Inactive (30+ days)", icon: UserX },
    { key: "stale", label: `Not adding ${label.toLowerCase()}`, icon: AlertTriangle },
    ...(attendance ? [{ key: "unmarked", label: "Attendance pending today", icon: CalendarCheck }] : []),
  ];

  return (
    <div className="space-y-4 font-headline">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Usage &amp; Health</h1>
        <p className="text-muted-foreground">Who is using the product, who has stopped, and what to follow up on.</p>
      </header>

      <div className="flex w-fit flex-wrap border-2 border-black bg-white p-1">
        {PRODUCTS.map(([key, name]) => (
          <button
            key={key}
            type="button"
            aria-pressed={product === key}
            onClick={() => setProduct(key)}
            className={`px-4 py-1.5 text-sm font-bold ${product === key ? "bg-[#024BAB] text-white" : "hover:bg-[#024BAB]/10"}`}
          >
            {name}
          </button>
        ))}
      </div>

      {error ? (
        <p className="border-2 border-amber-500 bg-amber-50 p-4 text-sm font-bold text-amber-800">{error}</p>
      ) : !data ? (
        <DashboardSkeleton charts={false} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {cards.map((c, i) => (
              <StatCard key={c.key} icon={c.icon} label={c.label} value={count(c.key)} {...(c.key === "all" ? { trend: trendOf(accounts, undefined, (a) => a.joined) } : { history: [`${product}-${c.key}`, count(c.key)] })} upIsBad={c.key !== "all" && c.key !== "active"} iconVariant={i % 2 ? "secondary" : "primary"} active={only === c.key} onClick={() => setOnly(c.key)} />
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search account, email or phone" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} className="h-10 border-2 border-black bg-white px-2 text-sm">
              <option value="login">Latest login first</option>
              <option value="joined">Newest account first</option>
              <option value="name">Name A–Z</option>
            </select>
            <ExportMenu items={[{ label: "Excel (CSV)", onClick: exportCsv }]} />
          </div>

          <div className="border-2 border-black bg-white">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last login</TableHead>
                  <TableHead>{label}</TableHead>
                  {attendance && <TableHead>Attendance today</TableHead>}
                  <TableHead>What to follow up</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                      No accounts here.
                    </TableCell>
                  </TableRow>
                )}
                {rows.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <ClientAvatar name={a.name} className="mr-0 h-9 w-9 text-sm" />
                        <div>
                          <p className="text-sm font-bold">{a.name}</p>
                          <p className="text-xs text-muted-foreground">{[a.phone, a.email].filter(Boolean).join(" · ")}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={`whitespace-nowrap border-2 px-2 py-0.5 text-xs font-bold ${TONE[a.health]}`}>{a.health}</span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {ago(a.lastLogin)}
                      <p className="text-xs text-muted-foreground">
                        {a.activeLogins} of {a.logins} users this week
                      </p>
                    </TableCell>
                    <TableCell className="text-sm font-bold">
                      {a.records}
                      <p className="text-xs font-normal text-muted-foreground">last added: {ago(a.lastAdded)}</p>
                    </TableCell>
                    {attendance && (
                      <TableCell className="text-sm">
                        {a.records ? (
                          <>
                            {a.markedToday} marked
                            <p className="text-xs text-muted-foreground">{a.notMarkedToday} not marked</p>
                          </>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                    )}
                    <TableCell className="text-xs">{a.issues.length ? a.issues.map((i) => <p key={i}>• {i}</p>) : <span className="text-green-700">All good</span>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
