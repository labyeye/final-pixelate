"use client";

import { useState } from "react";
import { CheckCircle2, ClipboardCheck, Clock, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useList } from "@/hooks/use-list";
import { fmtLong } from "@/lib/agreement-templates";
import { Button } from "@/components/ui/button";
import { CardListSkeleton } from "@/components/ui/skeletons";
import { StatCard } from "@/components/ui/stat-card";
import { OffboardingDialog } from "@/components/offboarding/offboarding-dialog";

type Row = { _id: string; name: string; role: string; lastDay: string; done: number; total: number; status: "waiting" | "check" | "finished" };
const STATUS = {
  waiting: { label: "Waiting for them", color: "bg-amber-100" },
  check: { label: "Please check", color: "bg-blue-100" },
  finished: { label: "Complete", color: "bg-green-100" },
};

export default function OffboardingPage() {
  const { user } = useAuth();
  const admin = user?.role === "admin";
  const { rows, reload, ready, complete, error } = useList<Row>(admin ? "/api/offboarding" : null);
  const [open, setOpen] = useState<{ id?: string } | null>(null);
  const count = (s: Row["status"]) => rows.filter((r) => r.status === s).length;

  if (!admin) return <p className="text-lg font-bold">Only admins can open this page.</p>;

  return (
    <div className="space-y-8 font-headline">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tighter sm:text-5xl">OFFBOARDING</h1>
          <p className="text-lg text-muted-foreground">Questions for the role, handover, signature and relieving letter.</p>
        </div>
        <Button onClick={() => setOpen({})}><LogOut className="h-4 w-4" /> Start offboarding</Button>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard loading={!complete} icon={Clock} label="WAITING" value={count("waiting")} sub="steps still open" iconVariant="primary" />
        <StatCard loading={!complete} icon={ClipboardCheck} label="PLEASE CHECK" value={count("check")} sub="signed, not finished" iconVariant="secondary" />
        <StatCard loading={!complete} icon={CheckCircle2} label="COMPLETE" value={count("finished")} sub="all time" iconVariant="primary" />
      </div>

      {!ready ? <CardListSkeleton /> : rows.length === 0 ? (
        <p className="border-2 border-black p-8 text-center font-bold text-muted-foreground">{error ?? "Nobody is being offboarded."}</p>
      ) : (
        <ul className="divide-y-2 divide-black border-2 border-black bg-white">
          {rows.map((r) => (
            <li key={r._id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
              <div className="min-w-0 flex-1 basis-48">
                <p className="break-words font-black">{r.name}</p>
                <p className="text-sm text-muted-foreground">{r.role}. Last day: {fmtLong(r.lastDay)}</p>
              </div>
              <span className="text-sm font-bold">{r.done} of {r.total} steps</span>
              <span className={`border-2 border-black px-2 py-1 text-xs font-bold ${STATUS[r.status].color}`}>{STATUS[r.status].label}</span>
              <Button size="sm" variant="outline" aria-label={`Open offboarding of ${r.name}`} onClick={() => setOpen({ id: r._id })}>Open</Button>
            </li>
          ))}
        </ul>
      )}
      {open && <OffboardingDialog id={open.id} onClose={() => { setOpen(null); reload(); }} />}
    </div>
  );
}
