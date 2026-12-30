"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import type { InactiveRow, InactiveSettings } from "@/lib/inactive-clients";

type Data = { settings: InactiveSettings; rows: InactiveRow[]; errors: string[]; products: { id: string; label: string }[]; templates: { name: string; body: string }[] };

const STARTER = {
  name: "inactive_client_reminder",
  category: "MARKETING",
  language: "en",
  body: "Hello {{1}},\n\nWe noticed that *{{2}}* has not been used on your account for the last {{3}} days.\n\nOur team can help you with:\n• Setup and data entry\n• Training for you and your staff\n• Any problem you are facing\n\nReply to this message and we will get in touch with you.\n\nRegards,\nTeam Pixelate Nest",
  footer: "Pixelate Nest. Reply STOP to opt out.",
  variables: ["name", "product", "days"],
  exampleValues: ["Sharma Traders", "Nest HR", "9"],
};

/** Set up the Monday WhatsApp message to product customers who have stopped using it. */
export function InactiveClientsCard() {
  const [data, setData] = useState<Data | null>(null);
  const [form, setForm] = useState<InactiveSettings | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const load = async () => {
    const res = await apiFetch("/api/inactive-clients").catch(() => null);
    if (!res?.ok) return setError("Could not load the inactive clients. Please refresh the page.");
    const json: Data = await res.json();
    setError("");
    setData(json);
    setForm(json.settings);
  };
  useEffect(() => {
    load();
  }, []);

  if (error) return <p className="border-2 border-black bg-white p-5 text-sm font-bold text-red-700">{error}</p>;
  if (!data || !form) return <p className="border-2 border-black bg-white p-5 text-sm text-muted-foreground">Checking who has stopped using the products…</p>;

  const set = (patch: Partial<InactiveSettings>) => setForm({ ...form, ...patch });
  const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const on = data.settings.enabled;
  const message = data.templates.find((t) => t.name === form.template)?.body;
  const willSend = data.rows.filter((r) => !r.skip).length;

  const save = async (enabled: boolean) => {
    setBusy(true);
    const res = await apiFetch("/api/inactive-clients", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, enabled }) }).catch(() => null);
    const json = await res?.json().catch(() => null);
    if (res?.ok) {
      toast({ title: enabled ? "Saved. Messages go out every Monday." : "Saved. No messages will go out." });
      await load();
    } else toast({ title: "Not saved", description: json?.error || "Please try again.", variant: "destructive" });
    setBusy(false);
  };

  const addStarter = async () => {
    setBusy(true);
    const res = await apiFetch("/api/whatsapp-templates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(STARTER) }).catch(() => null);
    setBusy(false);
    if (res?.ok || res?.status === 409) toast({ title: "Message is ready", description: `Open WhatsApp Templates, edit "${STARTER.name}" if you like, then submit it to Meta.` });
    else toast({ title: "Not created", description: "Please try again.", variant: "destructive" });
  };

  return (
    <section className="border-2 border-black bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Message to inactive clients: {on ? "On" : "Off"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Every Monday at about 10 AM, WhatsApp the clients who have stopped using their product. It repeats each Monday until they use it again.</p>
        </div>
        <Button onClick={() => save(!on)} disabled={busy} variant={on ? "outline" : "default"}>
          {on ? "Turn off" : "Save and turn on"}
        </Button>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="inactive-days">Not used for at least (days)</Label>
          <Input id="inactive-days" type="number" min={1} max={365} value={form.days || ""} onChange={(e) => set({ days: Number(e.target.value) })} className="mt-1 w-32" />
          <fieldset className="mt-4">
            <legend className="text-sm font-medium">Products</legend>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
              {data.products.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={form.products.includes(p.id)} onCheckedChange={() => set({ products: flip(form.products, p.id) })} />
                  {p.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div>
          <Label htmlFor="inactive-template">Message (approved by Meta)</Label>
          <select id="inactive-template" value={form.template} onChange={(e) => set({ template: e.target.value })} className="mt-1 h-10 w-full border-2 border-black bg-white px-2 text-sm">
            <option value="">Choose a message</option>
            {form.template && !message && <option value={form.template}>{form.template} (not approved)</option>}
            {data.templates.map((t) => (
              <option key={t.name} value={t.name}>{t.name}</option>
            ))}
          </select>
          {message && <p className="mt-2 whitespace-pre-line border-l-4 border-[#024BAB] pl-3 text-sm">{message}</p>}
          <p className="mt-2 text-xs text-muted-foreground">
            {"{{1}} is the client name, {{2}} the product and {{3}} the number of days. "}
            <Link href="/dashboard/whatsapp-templates" className="font-bold underline">Write or edit messages</Link>
          </p>
          {!data.templates.some((t) => t.name === STARTER.name) && (
            <Button variant="outline" size="sm" className="mt-2" onClick={addStarter} disabled={busy}>Add a ready-made message</Button>
          )}
        </div>
      </div>
      <Button className="mt-4" variant="outline" onClick={() => save(on)} disabled={busy}>Save settings</Button>

      {data.errors.map((e) => (
        <p key={e} className="mt-3 border-2 border-amber-500 bg-amber-50 p-2 text-xs font-bold text-amber-800">{e}</p>
      ))}

      <h3 className="mt-5 text-sm font-bold">
        {data.rows.length ? `${data.rows.length} inactive now, ${willSend} would get the message` : "Nobody is inactive right now"}
      </h3>
      <p className="text-xs text-muted-foreground">Based on the saved settings. Untick a client to never message them, then save.</p>
      <ul className="mt-2 max-h-96 divide-y overflow-y-auto text-sm">
        {data.rows.map((r) => (
          <li key={r.key}>
            <label className="flex items-center gap-3 py-2">
              <Checkbox checked={!form.muted.includes(r.key)} onCheckedChange={() => set({ muted: flip(form.muted, r.key) })} />
              <span className="flex-1">
                <b>{r.name}</b> · {r.productLabel}
                <span className="block text-xs text-muted-foreground">
                  {r.never ? `Never used, account is ${r.days} days old` : `Last used ${r.days} days ago`}
                  {r.phone && ` · +${r.phone}`}
                </span>
              </span>
              {r.skip && <span className="text-xs font-bold text-amber-700">{r.skip}</span>}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
