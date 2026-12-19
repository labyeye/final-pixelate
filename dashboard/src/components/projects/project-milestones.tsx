"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { call, isLate, MilestoneCard } from "@/components/projects/milestone-card";
import { TEMPLATE_OPTIONS } from "@/lib/milestone-templates";

export function ProjectMilestones({ projectId }: { projectId: string }) {
  const url = `/api/projects/${projectId}/milestones`;
  const [data, setData] = useState<any>(null);
  const [team, setTeam] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [weight, setWeight] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  const load = useCallback(() => {
    apiFetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setData(d);
        setStart(String(d?.startDate || "").slice(0, 10));
        setEnd(String(d?.deliveryDate || "").slice(0, 10));
      })
      .catch(() => {});
  }, [url]);

  useEffect(() => {
    load();
    apiFetch("/api/team-members").then((r) => (r.ok ? r.json() : [])).then(setTeam).catch(() => {});
  }, [load]);

  if (!data) return null;
  const { items, progress, canManage, me } = data;
  const totalWeight = items.reduce((s: number, m: any) => s + Number(m.weight || 0), 0);
  const from = new Date(data.startDate || "").getTime();
  const to = new Date(data.deliveryDate || "").getTime();
  const timeUsed = to > from ? Math.round(Math.min(1, Math.max(0, (Date.now() - from) / (to - from))) * 100) : null;
  const behind = items.some(isLate) || (timeUsed !== null && items.length > 0 && timeUsed - progress > 15);

  const post = async (body: object) => {
    if (await call(url, "POST", body)) {
      setTitle("");
      setWeight("");
      load();
    }
  };

  return (
    <div className="border-2 border-black p-4 space-y-3 text-sm bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-black">Milestones: {progress}% done</p>
        {items.length > 0 && (
          <p className={behind ? "font-bold text-red-600" : "font-bold text-green-700"}>
            {behind ? "Behind schedule" : "On track"}
            {timeUsed !== null && <span className="text-muted-foreground"> · {timeUsed}% of time used</span>}
          </p>
        )}
      </div>
      <Progress value={progress} />

      {canManage && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1">Start <Input type="date" className="h-9 w-40" value={start} onChange={(e) => setStart(e.target.value)} /></label>
          <label className="flex items-center gap-1">Delivery <Input type="date" className="h-9 w-40" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
          <Button size="sm" variant="outline" onClick={() => post({ startDate: start, deliveryDate: end })}>Save dates</Button>
        </div>
      )}

      {canManage && items.length === 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span>Start from a template:</span>
          {TEMPLATE_OPTIONS.map((t) => (
            <Button key={t.value} size="sm" onClick={() => post({ template: t.value })}>{t.label}</Button>
          ))}
        </div>
      )}

      {items.map((m: any) => (
        <MilestoneCard key={m._id} m={m} team={team} canManage={canManage} canWork={canManage || m.ownerId === me} onChange={load} />
      ))}

      {items.length > 0 && totalWeight !== 100 && (
        <p className="text-amber-700">Weights add up to {totalWeight}, not 100. Progress is worked out as a share of {totalWeight}.</p>
      )}

      {canManage && (
        <div className="flex flex-wrap gap-2">
          <Input className="w-56" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New feature or milestone" />
          <Input type="number" className="w-24" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="Weight" />
          <Button variant="outline" disabled={!title.trim() || !weight} onClick={() => post({ title, weight: Number(weight) })}>Add milestone</Button>
        </div>
      )}
    </div>
  );
}
