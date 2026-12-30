"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Clock3, MapPin } from "lucide-react";
import { CardListSkeleton } from "@/components/ui/skeletons";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-fetch";
import { monthOf, type PlanMonth, type PlanMonthly } from "@/lib/plan-usage";

type Shoot = { id: string; title: string; functionName: string; type: string; status: string; date: string; startTime: string; endTime: string; venue: string };
type Data = { shoots: Shoot[]; plans: { planId: string; title: string; monthly: PlanMonthly; months: PlanMonth[] }[] };

const STATUS: Record<string, string> = { pending: "Date not confirmed yet", confirmed: "Confirmed", in_progress: "In progress", completed: "Completed", cancelled: "Cancelled" };
const today = () => new Date().toLocaleDateString("en-CA");
const day = (d: string, options: Intl.DateTimeFormatOptions) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });

/** Every shoot of this client with its day, time and place, and how much of the monthly plan is used. */
export default function ClientShootsPage() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);

  const load = () => {
    setFailed(false);
    apiFetch("/api/my/shoots").then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then(setData).catch(() => setFailed(true));
  };
  useEffect(load, []);

  const over = (s: Shoot) => s.date < today() || s.status === "completed" || s.status === "cancelled";
  const upcoming = (data?.shoots || []).filter((s) => !over(s)).sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
  const past = (data?.shoots || []).filter(over).sort((a, b) => b.date.localeCompare(a.date));

  const card = (s: Shoot) => (
    <li key={s.id} className="flex gap-4 border-2 border-black bg-white p-4">
      <div className="w-16 shrink-0 text-center">
        <div className="text-3xl font-black leading-none">{day(s.date, { day: "2-digit" })}</div>
        <div className="text-sm font-bold">{day(s.date, { month: "short", year: "numeric" })}</div>
        <div className="text-xs text-muted-foreground">{day(s.date, { weekday: "long" })}</div>
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-black">{[s.title, s.functionName].filter(Boolean).join(", ")}</p>
          <span className="border-2 border-black px-2 py-0.5 text-xs font-bold">{STATUS[s.status] || s.status}</span>
        </div>
        <p className="text-sm text-muted-foreground">{s.type}</p>
        <p className="flex items-center gap-2 text-sm"><Clock3 className="h-4 w-4 shrink-0" />{s.startTime ? `${s.startTime} to ${s.endTime}` : "Time not fixed yet"}</p>
        <p className="flex items-center gap-2 text-sm"><MapPin className="h-4 w-4 shrink-0" />{s.venue || "Place not fixed yet"}</p>
      </div>
    </li>
  );

  return (
    <div className="max-w-4xl space-y-8 font-headline">
      <div>
        <h1 className="text-4xl font-black tracking-tighter">My Shoots</h1>
        <p className="mt-1 text-muted-foreground">See which day your shoot is, at what time and where.</p>
      </div>

      {failed ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-white p-6">
          Your shoots could not be loaded.
          <Button variant="outline" onClick={load}>Try again</Button>
        </div>
      ) : !data ? (
        <CardListSkeleton />
      ) : (
        <>
          {data.plans.map((p) => {
            const month = monthOf(p.months, today());
            if (!month) return null;
            return (
              <section key={p.planId} className="border-2 border-black bg-white p-4">
                <h2 className="font-black">{p.title}</h2>
                <p className="text-sm text-muted-foreground">
                  This month: {day(month.from, { day: "2-digit", month: "short" })} to {day(new Date(new Date(`${month.to}T00:00:00Z`).getTime() - 864e5).toISOString().slice(0, 10), { day: "2-digit", month: "short" })}
                </p>
                <p className="mt-2 text-sm font-bold">
                  {month.shootsUsed} of {p.monthly.shoots} shoot days booked
                  {p.monthly.reels > 0 && ` · ${month.reelsDone} of ${p.monthly.reels} reels shot`}
                </p>
              </section>
            );
          })}
          <section className="space-y-3">
            <h2 className="text-2xl font-black tracking-tighter">Upcoming</h2>
            {upcoming.length ? <ul className="space-y-3">{upcoming.map(card)}</ul> : (
              <div className="flex items-center gap-3 border-2 border-black bg-white p-6 text-muted-foreground"><CalendarDays className="h-5 w-5" />No shoot is planned right now.</div>
            )}
          </section>
          {past.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-2xl font-black tracking-tighter">Earlier</h2>
              <ul className="space-y-3">{past.map(card)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
