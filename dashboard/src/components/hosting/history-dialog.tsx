"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { BLUE, ORANGE, TrendChart } from "@/components/trend-chart";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type History = { points: { t: number; cpu: number; ram: number | null; netGBday: number }[]; disk: { date: string; usedGB: number }[] };
const short = (v: string | number) => new Date(v).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
const full = (v: string) => new Date(Number(v)).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric" });

export function HistoryDialog({ vmid, name, onClose }: { vmid: number; name: string; onClose: () => void }) {
  const [data, setData] = useState<History | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    apiFetch(`/api/infrastructure/history?vmid=${vmid}`)
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setData(j); })
      .catch((e) => setError(e.message || "Could not load"));
  }, [vmid]);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-auto">
        <DialogHeader><DialogTitle>Usage of {name}</DialogTitle></DialogHeader>
        {error ? <p role="alert" className="font-bold text-red-700">{error}</p> : !data ? <p className="py-12 text-center text-muted-foreground">Loading…</p> : (
          <div className="space-y-6">
            <section>
              <h3 className="mb-2 font-bold">CPU and RAM, last month</h3>
              <TrendChart data={data.points} x="t" xLabel={(v) => short(Number(v))} title={full} unit="%" series={[{ key: "cpu", name: "CPU", color: BLUE }, { key: "ram", name: "RAM", color: ORANGE }]} />
            </section>
            <section>
              <h3 className="mb-2 font-bold">Network, GB per day</h3>
              <TrendChart data={data.points} x="t" xLabel={(v) => short(Number(v))} title={full} unit=" GB" series={[{ key: "netGBday", name: "In + out", color: BLUE }]} />
            </section>
            <section>
              <h3 className="mb-2 font-bold">Disk used</h3>
              {data.disk.length ? <TrendChart data={data.disk} x="date" xLabel={short} unit=" GB" series={[{ key: "usedGB", name: "Used", color: BLUE }]} />
                : <p className="text-sm text-muted-foreground">No readings yet. One is saved every day once the guest agent runs in this VM.</p>}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
