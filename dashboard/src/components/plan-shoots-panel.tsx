"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api-fetch";
import { monthOf, monthlyError, type PlanRow } from "@/lib/plan-usage";

const today = () => new Date().toLocaleDateString("en-CA");
const nice = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
const daysTo = (d: string) => Math.round((Date.parse(d) - Date.parse(today())) / 864e5);

/** Approved social plans with this month's shoots and reels, the ones still waiting for a shoot first. */
export function PlanShootsPanel({ plans, onBook, onSaved }: { plans: PlanRow[]; onBook: (plan: PlanRow) => void; onSaved: () => Promise<void> }) {
  const [editing, setEditing] = useState<PlanRow | null>(null);
  const [form, setForm] = useState({ shoots: "", reels: "", start: "", months: "" });
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  if (!plans.length) return null;

  const rows = plans
    .map((plan) => {
      const month = monthOf(plan.months, today());
      return { plan, month, left: month && plan.monthly ? Math.max(0, plan.monthly.shoots - month.shootsUsed) : 0 };
    })
    .sort((a, b) => Number(b.left > 0) - Number(a.left > 0) || String(a.month?.to || "9").localeCompare(String(b.month?.to || "9")));

  const edit = (plan: PlanRow) => {
    const m = plan.monthly || { ...plan.suggested, start: today(), months: 3 };
    setForm({ shoots: String(m.shoots), reels: String(m.reels), start: m.start, months: String(m.months) });
    setEditing(plan);
  };

  const save = async (plan: PlanRow) => {
    const monthly = { shoots: Number(form.shoots), reels: Number(form.reels), start: form.start, months: Number(form.months) };
    const problem = monthlyError(monthly);
    if (problem) return void toast({ title: problem, variant: "destructive" });
    setBusy(true);
    const res = await apiFetch(`/api/social-plans/${plan.planId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ monthly }) }).catch(() => null);
    if (res?.ok) {
      await onSaved();
      setEditing(null);
      toast({ title: "Plan numbers saved" });
    } else toast({ title: "Not saved", description: "Please try again.", variant: "destructive" });
    setBusy(false);
  };

  return (
    <section className="rounded-xl border border-black/10 bg-white shadow-sm">
      <div className="border-b border-black/10 p-4">
        <h2 className="font-bold">Social media plans</h2>
        <p className="text-sm text-muted-foreground">Shoots included in each client&apos;s approved plan. Booking them makes no invoice.</p>
      </div>
      <ul className="divide-y divide-black/10">
        {rows.map(({ plan, month, left }) => {
          const late = left > 0 && month && daysTo(month.to) <= 10;
          return (
            <li key={plan.planId} className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-sm">
              <div className="min-w-48 flex-1">
                <div className="font-bold">{plan.clientName}</div>
                <div className="text-xs text-muted-foreground">{[plan.code, plan.title].filter(Boolean).join(" · ")}</div>
              </div>
              {plan.monthly && month ? (
                <div className="min-w-56">
                  <div><b>{month.shootsUsed} of {plan.monthly.shoots}</b> shoot days booked{plan.monthly.reels > 0 && <> · <b>{month.reelsDone} of {plan.monthly.reels}</b> reels shot</>}</div>
                  <div className={late ? "text-xs font-bold text-amber-800" : "text-xs text-muted-foreground"}>
                    {late ? `Book soon: this plan month ends in ${daysTo(month.to)} day(s)` : `Plan month started ${nice(month.from)}, next one starts ${nice(month.to)}`}
                  </div>
                </div>
              ) : (
                <div className="min-w-56 text-muted-foreground">
                  {!plan.monthly ? "Monthly shoots are not set yet" : plan.monthly.start > today() ? `Starts on ${nice(plan.monthly.start)}` : "The plan period is over"}
                </div>
              )}
              <div className="flex gap-2">
                <Button size="sm" variant={plan.monthly ? "outline" : "default"} onClick={() => edit(plan)}>{plan.monthly ? "Edit numbers" : "Set monthly shoots"}</Button>
                {plan.monthly && (month || plan.monthly.start > today()) && (
                  <Button size="sm" variant={left > 0 ? "default" : "outline"} onClick={() => onBook(plan)}>Book shoot</Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing?.clientName}: every month</DialogTitle></DialogHeader>
          {editing && (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save(editing); }}>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1.5 text-sm font-medium">Shoot days a month<Input type="number" required min={0} max={31} value={form.shoots} onChange={(e) => setForm({ ...form, shoots: e.target.value })} /></label>
                <label className="space-y-1.5 text-sm font-medium">Reels a month<Input type="number" required min={0} max={500} value={form.reels} onChange={(e) => setForm({ ...form, reels: e.target.value })} /></label>
                <label className="space-y-1.5 text-sm font-medium">Plan starts on<Input type="date" required value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></label>
                <label className="space-y-1.5 text-sm font-medium">For how many months<Input type="number" required min={1} max={36} value={form.months} onChange={(e) => setForm({ ...form, months: e.target.value })} /></label>
              </div>
              <p className="text-xs text-muted-foreground">Each month runs from the start date. Unused shoots do not move to the next month.</p>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
