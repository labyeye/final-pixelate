"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { BLUE, ORANGE, TrendChart } from "@/components/trend-chart";
import { CardGridSkeleton } from "@/components/ui/skeletons";

type History = { points: { t: number; cpu: number; ram: number | null; netGBday: number }[]; disk: { date: string; usedGB: number }[] };
const short = (v: string | number) => new Date(v).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
const full = (v: string) => new Date(Number(v)).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric" });

export function UsageHistory({ vmid }: { vmid: number }) {
  const [data, setData] = useState<History | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    apiFetch(`/api/infrastructure/history?vmid=${vmid}`)
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setData(j); })
      .catch((e) => setError(e.message || "Could not load"));
  }, [vmid]);

  if (error) return <p role="alert" className="font-bold text-red-700">{error}</p>;
  if (!data) return <CardGridSkeleton count={3} />;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h3 className="mb-2 font-bold">CPU and RAM, last month</h3>
        <TrendChart data={data.points} x="t" xLabel={(v) => short(Number(v))} title={full} unit="%" series={[{ key: "cpu", name: "CPU", color: BLUE }, { key: "ram", name: "RAM", color: ORANGE }]} />
      </div>
      <div>
        <h3 className="mb-2 font-bold">Network, GB per day</h3>
        <TrendChart data={data.points} x="t" xLabel={(v) => short(Number(v))} title={full} unit=" GB" series={[{ key: "netGBday", name: "In + out", color: BLUE }]} />
      </div>
      <div>
        <h3 className="mb-2 font-bold">Disk used</h3>
        {data.disk.length ? <TrendChart data={data.disk} x="date" xLabel={short} unit=" GB" series={[{ key: "usedGB", name: "Used", color: BLUE }]} />
          : <p className="text-sm text-muted-foreground">No readings yet. One is saved every day once the guest agent runs in this VM.</p>}
      </div>
    </div>
  );
}
