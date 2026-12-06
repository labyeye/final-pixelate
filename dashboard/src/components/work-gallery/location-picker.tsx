"use client";

import locations from "@/lib/website-locations.json";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Props = {
  state: string;
  city: string;
  onChange: (state: string, city: string) => void;
};

const norm = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Names match the website location folder slugs, so the portfolio filter on those pages matches exactly.
export function LocationPicker({ state, city, onChange }: Props) {
  const st = locations.find((s) => s.slug === norm(state));
  const cities = st?.cities ?? [];
  const ct = cities.find((c) => c.slug === norm(city));
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <div className="space-y-1">
        <label className="text-sm font-medium">Project State / UT</label>
        <Select value={st?.slug ?? ""} onValueChange={(v) => onChange(locations.find((s) => s.slug === v)!.name, "")}>
          <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
          <SelectContent>
            {locations.map((s) => <SelectItem key={s.slug} value={s.slug}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <label className="text-sm font-medium">Project City</label>
        <Select value={ct?.slug ?? ""} disabled={!st} onValueChange={(v) => onChange(st!.name, cities.find((c) => c.slug === v)!.name)}>
          <SelectTrigger><SelectValue placeholder={st ? "Select city" : "Select state first"} /></SelectTrigger>
          <SelectContent>
            {cities.map((c) => <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">Portfolio shows on this city's website pages.</p>
      </div>
    </div>
  );
}
