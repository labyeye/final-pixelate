"use client";

import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type CostKind = "rent" | "person" | "other";
export type CostRow = { id?: string; kind: CostKind; label: string; vendor: string; phone: string; amount: string };

export const newCost = (kind: CostKind, label = ""): CostRow => ({ kind, label, vendor: "", phone: "", amount: "" });
/** What the API takes; empty lines are left out. */
export const costsToSave = (rows: CostRow[]) => rows.filter((r) => r.label.trim() && Number(r.amount) > 0).map((r) => ({ ...r, label: r.label.trim(), amount: Number(r.amount) }));
/** A line that is only half filled would vanish on save, so say so instead. */
export const costsProblem = (rows: CostRow[]) => (rows.some((r) => !!r.label.trim() !== Number(r.amount) > 0 && (r.kind !== "other" || Number(r.amount) > 0)) ? "Every rent or outside person needs a name and an amount." : "");

const TEXT = {
  rent: { title: "Rent", label: "What is rented? e.g. Sony FX3", add: "Add rent" },
  person: { title: "Outside person", label: "Name", add: "Add outside person" },
  other: { title: "Other cost", label: "What was it for?", add: "Add other cost" },
};

export function BookingCostRows({ rows, onChange, kinds }: { rows: CostRow[]; onChange: (rows: CostRow[]) => void; kinds: CostKind[] }) {
  const set = (index: number, patch: Partial<CostRow>) => onChange(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={r.id || i} className="space-y-2 rounded-md border border-black/10 p-3">
          <div className="flex items-center justify-between text-sm font-bold">
            {TEXT[r.kind].title}
            <button type="button" aria-label={`Remove ${r.label || TEXT[r.kind].title}`} onClick={() => onChange(rows.filter((_, x) => x !== i))} className="p-1 text-red-700"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid grid-cols-[1fr_8rem] gap-2">
            <Input aria-label={`${TEXT[r.kind].title} name`} maxLength={120} placeholder={TEXT[r.kind].label} value={r.label} onChange={(e) => set(i, { label: e.target.value })} />
            <Input aria-label={`${r.label || TEXT[r.kind].title} amount`} type="number" min={0} step="0.01" placeholder="₹" value={r.amount} onChange={(e) => set(i, { amount: e.target.value })} />
          </div>
          {r.kind !== "other" && (
            <div className="grid grid-cols-2 gap-2">
              {r.kind === "rent" && <Input aria-label="Rented from" maxLength={120} placeholder="Rented from" value={r.vendor} onChange={(e) => set(i, { vendor: e.target.value })} />}
              <Input aria-label="Phone" type="tel" maxLength={20} placeholder="Phone (optional)" value={r.phone} onChange={(e) => set(i, { phone: e.target.value })} />
            </div>
          )}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        {kinds.map((kind) => (
          <Button key={kind} type="button" size="sm" variant="outline" onClick={() => onChange([...rows, newCost(kind)])}>
            <Plus className="mr-1 h-4 w-4" />
            {TEXT[kind].add}
          </Button>
        ))}
      </div>
    </div>
  );
}
