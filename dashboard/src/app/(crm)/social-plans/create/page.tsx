"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { PageSkeleton } from "@/components/ui/skeletons";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api-fetch";
import { blankPlan, jewelleryPlan, planError, type SocialPlan } from "@/lib/social-plan";
import { askConfirm } from "@/lib/action-flow";

type Row = Record<string, any>;
type Column = { key: string; label: string; width?: string; long?: boolean };

function Section({ title, hint, onAdd, children }: { title: string; hint?: string; onAdd?: () => void; children: React.ReactNode }) {
  return (
    <Card className="border-2 border-black">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>{title}</CardTitle>
          {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
        </div>
        {onAdd && (
          <Button type="button" size="sm" aria-label={`Add to ${title}`} onClick={onAdd}>
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">{children}</CardContent>
    </Card>
  );
}

function RowsEditor({ title, hint, columns, rows, onChange }: { title: string; hint?: string; columns: Column[]; rows: Row[]; onChange: (rows: Row[]) => void }) {
  const edit = (i: number, key: string, value: string) => onChange(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  // a new row stays in the same week as the one above it
  const add = () => onChange([...rows, Object.fromEntries(columns.map((c) => [c.key, c.key === "week" ? rows.at(-1)?.week || "Week 1" : ""]))]);
  return (
    <Section title={title} hint={hint} onAdd={add}>
      {rows.map((row, i) => (
        <div key={i} className="flex items-start gap-2 border-b border-gray-200 pb-3 last:border-0 last:pb-0">
          <div className="grid flex-1 grid-cols-1 gap-2 md:[grid-template-columns:var(--cols)]" style={{ "--cols": columns.map((c) => `minmax(0,${c.width || "1fr"})`).join(" ") } as React.CSSProperties}>
            {columns.map((c) => {
              const props = {
                "aria-label": `${c.label}, row ${i + 1}`,
                placeholder: c.label,
                value: row[c.key] ?? "",
                onChange: (e: { target: { value: string } }) => edit(i, c.key, e.target.value),
              };
              return c.long ? <Textarea key={c.key} rows={2} {...props} /> : <Input key={c.key} {...props} />;
            })}
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label={`Remove row ${i + 1}`} onClick={() => onChange(rows.filter((_, j) => j !== i))}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      {rows.length === 0 && <p className="text-sm text-muted-foreground">Empty. This part will not show in the plan.</p>}
    </Section>
  );
}

function ListEditor({ title, hint, items, onChange }: { title: string; hint?: string; items: string[]; onChange: (items: string[]) => void }) {
  return <RowsEditor title={title} hint={hint} columns={[{ key: "value", label: "Point" }]} rows={items.map((value) => ({ value }))} onChange={(rows) => onChange(rows.map((r) => r.value))} />;
}

/** Drops rows and points that were left empty. */
function clean(plan: SocialPlan): SocialPlan {
  const filled = (v: any) => (typeof v === "string" ? v.trim() !== "" : Object.entries(v).some(([k, x]) => k !== "week" && typeof x === "string" && x.trim() !== ""));
  return Object.fromEntries(Object.entries(plan).map(([k, v]) => [k, Array.isArray(v) ? v.filter(filled) : v])) as SocialPlan;
}

function PlanForm() {
  const router = useRouter();
  const editId = useSearchParams().get("edit");
  const { toast } = useToast();
  const [plan, setPlan] = useState<SocialPlan | null>(editId ? null : jewelleryPlan());
  const [clients, setClients] = useState<any[]>([]);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch("/api/clients").then((r) => (r.ok ? r.json() : [])).then(setClients).catch(() => {});
  }, []);

  useEffect(() => {
    if (!editId) return;
    apiFetch(`/api/social-plans/${editId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`status ${r.status}`))))
      .then((saved) => setPlan({ ...blankPlan(), ...saved }))
      .catch((error) => {
        console.error("Error loading social plan:", error);
        setFailed(true);
      });
  }, [editId]);

  if (failed) return <div className="py-24 text-center text-lg font-bold text-red-600">This plan could not be loaded.</div>;
  if (!plan) return <PageSkeleton />;

  const set = <K extends keyof SocialPlan>(key: K, value: SocialPlan[K]) => setPlan((p) => p && { ...p, [key]: value });
  const rows = (key: keyof SocialPlan, title: string, columns: Column[], hint?: string) => (
    <RowsEditor title={title} hint={hint} columns={columns} rows={plan[key] as Row[]} onChange={(v) => set(key, v as any)} />
  );
  const list = (key: keyof SocialPlan, title: string, hint?: string) => (
    <ListEditor title={title} hint={hint} items={plan[key] as string[]} onChange={(v) => set(key, v as any)} />
  );
  const setPackage = (i: number, change: Partial<SocialPlan["packages"][number]>) =>
    set("packages", plan.packages.map((p, j) => (j === i ? { ...p, ...change } : change.recommended ? { ...p, recommended: false } : p)));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = planError(plan);
    if (invalid) return void toast({ title: invalid, variant: "destructive" });
    setSaving(true);
    try {
      const res = await apiFetch(editId ? `/api/social-plans/${editId}` : "/api/social-plans", {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clean(plan)),
      });
      const saved = await res.json();
      if (!res.ok) throw new Error(saved.error);
      toast({ title: "Plan saved" });
      router.push(`/social-plans/${saved._id}/view`);
    } catch (error: any) {
      toast({ title: "Plan not saved", description: error.message || "Please try again.", variant: "destructive" });
      setSaving(false);
    }
  };

  const saveButton = (
    <Button type="submit" size="lg" disabled={saving}>
      <Save className="mr-2 h-4 w-4" /> {saving ? "Saving..." : "Save Plan"}
    </Button>
  );

  return (
    <form onSubmit={save} className="w-full space-y-6 font-headline">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tight">{editId ? "Edit" : "Create"} Social Plan</h1>
          <p className="mt-1 text-muted-foreground">
            {editId ? "Change anything below and save." : "Filled in for a jewellery brand. Pick the client, add your prices and change what you need."}
          </p>
        </div>
        <div className="flex gap-2">
          {!editId && (
            <Button type="button" size="lg" variant="outline" onClick={async () => (await askConfirm("Clear everything and start with an empty plan?")) && setPlan({ ...blankPlan(), clientId: plan.clientId })}>
              Start empty
            </Button>
          )}
          {saveButton}
        </div>
      </header>

      <Section title="Plan Details">
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-semibold">Title *<Input value={plan.title} onChange={(e) => set("title", e.target.value)} /></label>
          <label className="text-sm font-semibold">Tagline<Input value={plan.subtitle} onChange={(e) => set("subtitle", e.target.value)} /></label>
          <label className="text-sm font-semibold">Date *<Input type="date" required value={plan.date} onChange={(e) => set("date", e.target.value)} /></label>
          <div className="text-sm font-semibold">
            Client *
            <Combobox
              options={clients.map((c) => ({ value: String(c._id || c.id), label: c.businessName || c.name, image: c.logo || "" }))}
              value={plan.clientId}
              onChange={(v) => set("clientId", v)}
              placeholder="Select client"
              searchPlaceholder="Search clients..."
            />
          </div>
        </div>
        <label className="block text-sm font-semibold">The plan in short<Textarea rows={4} value={plan.summary} onChange={(e) => set("summary", e.target.value)} /></label>
      </Section>

      <Section
        title="Packages"
        hint="Price per month. Leave it at 0 and the client sees “Price to be discussed”."
        onAdd={() => set("packages", [...plan.packages, { name: "", price: 0, includes: "", recommended: false }])}
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {plan.packages.map((p, i) => (
            <div key={i} className="space-y-2 border-2 border-black p-3">
              <div className="flex gap-2">
                <Input aria-label="Package name" placeholder="Package name" value={p.name} onChange={(e) => setPackage(i, { name: e.target.value })} />
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove package ${i + 1}`} onClick={() => set("packages", plan.packages.filter((_, j) => j !== i))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <label className="block text-sm font-semibold">Price per month (Rs.)<Input type="number" min={0} value={p.price || ""} placeholder="0" onChange={(e) => setPackage(i, { price: Number(e.target.value) || 0 })} /></label>
              <label className="block text-sm font-semibold">Includes (one per line)<Textarea rows={7} value={p.includes} onChange={(e) => setPackage(i, { includes: e.target.value })} /></label>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="radio" name="recommended" checked={p.recommended} onChange={() => setPackage(i, { recommended: true })} /> Recommend this one
              </label>
            </div>
          ))}
        </div>
        <label className="block text-sm font-semibold">Ad budget note<Textarea rows={2} value={plan.adBudget} onChange={(e) => set("adBudget", e.target.value)} /></label>
      </Section>

      {rows("targets", "Targets for 90 days", [{ key: "metric", label: "What we measure", width: "2fr" }, { key: "today", label: "Today" }, { key: "target", label: "Target" }], "Add today’s number if you know it. If it is empty the client sees “Noted in week 1”.")}
      {rows("problems", "Problems and Fixes", [{ key: "problem", label: "Problem", long: true }, { key: "impact", label: "What it costs them", long: true }, { key: "fix", label: "Our fix", long: true }], "Look at the client’s page and keep only what is true for them.")}
      {rows("audience", "Audience", [{ key: "who", label: "Buyer", long: true }, { key: "wants", label: "What they want", long: true }, { key: "show", label: "What we show them", long: true }])}
      {rows("pillars", "Content Mix", [{ key: "name", label: "Theme" }, { key: "share", label: "Share", width: "0.4fr" }, { key: "ideas", label: "Examples", width: "2.5fr" }])}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {rows("deliverables", "Every Month They Get", [{ key: "item", label: "Item", width: "3fr" }, { key: "qty", label: "How many" }], "Keep this the same as the package you recommend.")}
        {list("exclusions", "Not Included", "Saves you from extra work later.")}
      </div>

      {rows("calendar", "First Month Calendar", [{ key: "week", label: "Week", width: "1.4fr" }, { key: "day", label: "Day", width: "0.5fr" }, { key: "format", label: "Format", width: "0.7fr" }, { key: "idea", label: "Idea", width: "3fr" }, { key: "goal", label: "Goal", width: "0.8fr" }], "Posts with the same week name are grouped together.")}
      {rows("roadmap", "90-Day Roadmap", [{ key: "phase", label: "Phase" }, { key: "description", label: "What happens", width: "3.5fr" }, { key: "duration", label: "When" }])}
      {rows("festivals", "Festivals and Seasons", [{ key: "name", label: "Festival" }, { key: "plan", label: "Campaign", width: "2fr" }])}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {list("ourWork", "What We Do")}
        {list("clientWork", "What We Need From Them")}
        {list("reporting", "Reporting")}
        {list("nextSteps", "Next Steps")}
      </div>
      {list("terms", "Terms")}

      <div className="flex justify-end gap-4">
        <Button type="button" size="lg" variant="outline" onClick={() => router.back()}>Cancel</Button>
        {saveButton}
      </div>
    </form>
  );
}

export default function CreateSocialPlanPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PlanForm />
    </Suspense>
  );
}
