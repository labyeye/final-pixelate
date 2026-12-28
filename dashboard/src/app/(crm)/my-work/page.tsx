"use client";

import { CardListSkeleton } from "@/components/ui/skeletons";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { MilestoneCard } from "@/components/projects/milestone-card";

export default function MyWorkPage() {
  const [items, setItems] = useState<any[] | null>(null);
  const load = useCallback(() => {
    apiFetch("/api/my-work").then((r) => (r.ok ? r.json() : [])).then(setItems).catch(() => setItems([]));
  }, []);
  useEffect(load, [load]);

  const open = items?.filter((m) => m.status !== "approved") ?? [];
  const done = items?.filter((m) => m.status === "approved") ?? [];
  const card = (m: any) => <MilestoneCard key={m._id} m={m} canWork canManage={false} onChange={load} />;

  return (
    <div className="space-y-4 text-sm">
      <h1 className="text-2xl font-black">My Work</h1>
      {!items && <CardListSkeleton />}
      {items && !open.length && <p className="text-muted-foreground">Nothing pending.</p>}
      {open.map(card)}
      {done.length > 0 && <h2 className="font-black pt-4">Approved</h2>}
      {done.map(card)}
    </div>
  );
}
