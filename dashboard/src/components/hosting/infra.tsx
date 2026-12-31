"use client";

// Shared by the Servers pages: one reading of Proxmox for all tabs, and the graphs.
import { createContext, useContext, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { BLUE, ORANGE, TEAL, TrendChart, type Series } from "@/components/trend-chart";
import { CardGridSkeleton } from "@/components/ui/skeletons";
import { Tag, BAD, GOOD, GREY, WARN, size } from "@/components/hosting/ui";
import type { Guest, Infra, Point, Timeframe } from "@/lib/proxmox";
import type { VpsPlan } from "@/lib/vps-plan";

export type Data = Infra & { plans: VpsPlan[] };
export const InfraContext = createContext<{ data: Data; load: () => Promise<void> } | null>(null);
export const useInfra = () => useContext(InfraContext)!;

export const STALE_BACKUP = 2 * 86_400_000;

export const span = (s: number) => (s >= 86400 ? `${Math.floor(s / 86400)}d` : s >= 3600 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 60)}m`);
export const when = (t: number) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export function BackupCell({ g }: { g: Guest }) {
  const last = g.backups?.[0];
  const missed = g.disks.filter((d) => !d.backedUp);
  return (
    <div className="space-y-1 text-xs">
      {!g.backups ? <Tag tone={GREY}>Unknown</Tag> : !last ? <Tag tone={BAD}>No backup</Tag> : (
        <>
          <Tag tone={Date.now() - last.time > STALE_BACKUP ? WARN : GOOD}>{when(last.time)}</Tag>
          <p>{g.backups.length} kept · {size(g.backups.reduce((t, b) => t + b.size, 0))}</p>
          <p className="text-muted-foreground">Latest {size(last.size)} on {last.storage}</p>
          {last.verified && last.verified !== "ok" && <p className="font-bold text-red-700">Verification failed</p>}
        </>
      )}
      {g.inBackupJob === false && <p className="font-bold text-red-700">Not in any schedule</p>}
      {missed.length > 0 && <p className="font-bold text-amber-700">Skips disk {missed.map((d) => d.key).join(", ")}</p>}
    </div>
  );
}

const RANGES: [Timeframe, string][] = [["hour", "1 hour"], ["day", "24 hours"], ["week", "7 days"], ["month", "30 days"], ["year", "1 year"]];
type History = { points: Point[]; disk?: { date: string; usedGB: number }[] };
const at = (v: string | number, o: Intl.DateTimeFormatOptions) => new Date(Number(v) || v).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", ...o });

/** `of` = "vmid=101" or "node=pve". Re-reads every minute so the short ranges move. */
export function Telemetry({ of }: { of: string }) {
  const [range, setRange] = useState<Timeframe>("day");
  const [data, setData] = useState<History | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    const read = () => apiFetch(`/api/infrastructure/history?${of}&timeframe=${range}`)
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); if (live) { setData(j); setError(""); } })
      .catch((e) => live && setError(e.message || "Could not load"));
    setData(null);
    read();
    const timer = setInterval(read, 60_000);
    return () => { live = false; clearInterval(timer); };
  }, [of, range]);

  const short = (v: string) => at(v, range === "hour" || range === "day" ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short" });
  const full = (v: string) => at(v, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const host = of.startsWith("node=");
  const graphs: [string, string, Series[]][] = [
    ["CPU", "%", [{ key: "cpu", name: "CPU", color: BLUE }, ...(host ? [{ key: "iowait", name: "IO wait", color: ORANGE }] : [])]],
    ["Memory", "%", [{ key: "ram", name: "RAM", color: BLUE }, ...(host ? [{ key: "swap", name: "Swap", color: ORANGE }] : [])]],
    ["Network, KB/s", "", [{ key: "netIn", name: "In", color: BLUE }, { key: "netOut", name: "Out", color: TEAL }]],
    host ? ["Load average", "", [{ key: "load", name: "Load", color: BLUE }]] : ["Disk IO, KB/s", "", [{ key: "diskRead", name: "Read", color: BLUE }, { key: "diskWrite", name: "Write", color: ORANGE }]],
    ...(host ? [["System disk used", "%", [{ key: "root", name: "Used", color: BLUE }]] as [string, string, Series[]]] : []),
  ];
  const stat = (key: string) => {
    const v = (data?.points ?? []).map((p: any) => p[key]).filter((x) => x !== null);
    return v.length ? `avg ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)}, peak ${Math.max(...v).toFixed(1)}` : "no data";
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1" role="group" aria-label="Time range">
        {RANGES.map(([key, label]) => <button key={key} type="button" aria-pressed={range === key} onClick={() => setRange(key)} className={`border-2 border-black px-3 py-1 text-xs font-bold ${range === key ? "bg-black text-white" : "bg-white"}`}>{label}</button>)}
      </div>
      {error && <p role="alert" className="font-bold text-red-700">{error}</p>}
      {!data ? !error && <CardGridSkeleton count={4} /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {graphs.map(([title, unit, series]) => (
            <div key={title} className="border-2 border-black bg-white p-3">
              <h3 className="font-bold">{title}</h3>
              <p className="mb-2 text-xs tabular-nums text-muted-foreground">{series.map((s) => `${s.name}: ${stat(s.key)}`).join(" · ")}</p>
              <TrendChart data={data.points} x="t" xLabel={short} title={full} unit={unit} series={series} />
            </div>
          ))}
          {!!data.disk?.length && (
            <div className="border-2 border-black bg-white p-3">
              <h3 className="mb-2 font-bold">Disk used, by day</h3>
              <TrendChart data={data.disk} x="date" xLabel={(v) => at(v, { day: "numeric", month: "short" })} unit=" GB" series={[{ key: "usedGB", name: "Used", color: BLUE }]} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
