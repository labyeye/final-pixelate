"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api-fetch";
import { PACKAGE_CYCLES, SPEC_KEYS, type PackageCycle, type Pricing } from "@/lib/vps-plan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CardListSkeleton } from "@/components/ui/skeletons";

type Coupon = Pricing["coupons"][number];
type Client = { _id?: string; id?: string; name?: string; businessName?: string };
const LABEL: Record<PackageCycle, string> = { monthly: "Monthly", yearly: "1 Year", "two-yearly": "2 Years" };
const MONTHS: Record<PackageCycle, number> = { monthly: 1, yearly: 12, "two-yearly": 24 };
const BOX = "space-y-3 border-2 border-black bg-white p-4";
const SELECT = "mt-1 h-10 w-full border-2 border-black bg-white px-2 font-normal";
const NEW_COUPON: Coupon = { code: "", percent: 10, cycles: [], plans: [], clientId: "", expires: "", maxUses: 0, newOnly: false, stack: false, active: true };

export default function BillingDiscountsPage() {
  const [data, setData] = useState<Pricing | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [off, setOff] = useState({ yearly: "", "two-yearly": "" });
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch("/api/hosting/pricing").then((r) => (r.ok ? r.json() : Promise.reject())).then(setData).catch(() => setMessage({ ok: false, text: "Could not load the pricing" }));
    apiFetch("/api/clients?slim=1").then((r) => (r.ok ? r.json() : [])).then(setClients).catch(() => {});
  }, []);

  if (!data) return message ? <p role="alert" className="font-bold text-red-700">{message.text}</p> : <CardListSkeleton />;

  const change = (next: Partial<Pricing>) => { setData({ ...data, ...next }); setMessage(null); };
  const plan = (i: number, next: Partial<Pricing["plans"][number]>) => change({ plans: data.plans.map((p, j) => (j === i ? { ...p, ...next } : p)) });
  const coupon = (i: number, next: Partial<Coupon>) => change({ coupons: data.coupons.map((c, j) => (j === i ? { ...c, ...next } : c)) });
  const applyOff = (cycle: "yearly" | "two-yearly") => {
    const percent = Number(off[cycle]);
    if (!(percent >= 0 && percent < 100) || off[cycle] === "") return;
    change({ plans: data.plans.map((p) => ({ ...p, price: { ...p.price, [cycle]: Math.round(p.price.monthly * MONTHS[cycle] * (1 - percent / 100)) } })) });
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/api/hosting/pricing", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save");
      setData(json);
      setMessage({ ok: true, text: "Saved" });
    } catch (e: any) {
      setMessage({ ok: false, text: e.message });
    }
    setSaving(false);
  };

  return (
    <form onSubmit={save} className="space-y-6 text-sm">
      <header>
        <Link href="/hosting" className="font-bold underline">Hosting</Link>
        <h1 className="text-3xl font-bold tracking-tight">Billing &amp; Discounts</h1>
        <p className="mt-1 text-muted-foreground">Package prices (before GST), the website offer line and coupons. Plans already given to customers keep their price.</p>
      </header>

      <section className={BOX}>
        <label className="block font-bold">Offer line on the website <span className="font-normal text-muted-foreground">(empty = hidden)</span>
          <Input maxLength={200} value={data.banner} onChange={(e) => change({ banner: e.target.value })} />
        </label>
      </section>

      <section className={BOX}>
        <h2 className="text-lg font-bold">Package prices</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead><tr><th>Includes</th><th>vCPU</th><th>RAM (GB)</th><th>Disk (GB)</th><th>Data / month (GB)</th></tr></thead>
            <tbody>
              {data.plans.map((p, i) => (
                <tr key={i}>
                  <td className="p-1 font-bold">{p.name}</td>
                  {SPEC_KEYS.map((k) => <td key={k} className="p-1"><Input type="number" min={0} step="any" aria-label={`${p.name} ${k}`} value={p[k] || ""} onChange={(e) => plan(i, { [k]: Number(e.target.value) })} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-4">
          {(["yearly", "two-yearly"] as const).map((c) => (
            <div key={c} className="flex items-end gap-2">
              <label className="font-bold">{LABEL[c]} discount %<Input type="number" min={0} max={99} className="w-28" value={off[c]} onChange={(e) => setOff({ ...off, [c]: e.target.value })} /></label>
              <Button type="button" variant="outline" onClick={() => applyOff(c)}>Set from monthly</Button>
            </div>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr><th>Package</th>{PACKAGE_CYCLES.map((c) => <th key={c}>{LABEL[c]}</th>)}{PACKAGE_CYCLES.map((c) => <th key={c}>Renewal, {LABEL[c]}</th>)}<th /></tr>
            </thead>
            <tbody>
              {data.plans.map((p, i) => (
                <tr key={i}>
                  <td className="p-1"><Input required aria-label="Package name" value={p.name} onChange={(e) => plan(i, { name: e.target.value })} /></td>
                  {(["price", "renewal"] as const).flatMap((kind) => PACKAGE_CYCLES.map((c) => (
                    <td key={kind + c} className="p-1">
                      <Input type="number" min={0} step="0.01" aria-label={`${p.name} ${kind} ${LABEL[c]}`} placeholder={kind === "renewal" ? "Same" : ""} value={p[kind][c] || ""}
                        onChange={(e) => plan(i, { [kind]: { ...p[kind], [c]: Number(e.target.value) } })} />
                    </td>
                  )))}
                  <td><Button type="button" variant="outline" size="sm" onClick={() => change({ plans: data.plans.filter((_, j) => j !== i) })}>Remove</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button type="button" variant="outline" onClick={() => change({ plans: [...data.plans, { name: "", price: { monthly: 0, yearly: 0, "two-yearly": 0 }, renewal: { monthly: 0, yearly: 0, "two-yearly": 0 }, vcpu: 0, ramGB: 0, diskGB: 0, transferGB: 0 }] })}>Add package</Button>
      </section>

      <section className={BOX}>
        <h2 className="text-lg font-bold">Coupons and customer discounts</h2>
        <p className="text-muted-foreground">Apply a coupon in the customer&apos;s plan (Edit plan). It discounts the first invoice. For a discount for one customer, choose that customer.</p>
        {data.coupons.map((c, i) => (
          <fieldset key={i} className="grid items-end gap-3 border-2 border-black p-3 sm:grid-cols-4">
            <label className="font-bold">Code<Input required value={c.code} onChange={(e) => coupon(i, { code: e.target.value.toUpperCase() })} /></label>
            <label className="font-bold">Discount %<Input required type="number" min={0.01} max={100} step="0.01" value={c.percent || ""} onChange={(e) => coupon(i, { percent: Number(e.target.value) })} /></label>
            <label className="font-bold">Expires<Input type="date" value={c.expires} onChange={(e) => coupon(i, { expires: e.target.value })} /></label>
            <label className="font-bold">Maximum uses<Input type="number" min={0} step={1} placeholder="No limit" value={c.maxUses || ""} onChange={(e) => coupon(i, { maxUses: Number(e.target.value) })} /></label>
            <label className="font-bold sm:col-span-2">Only for customer
              <select className={SELECT} value={c.clientId} onChange={(e) => coupon(i, { clientId: e.target.value })}>
                <option value="">Anyone</option>
                {clients.map((x) => <option key={String(x._id ?? x.id)} value={String(x._id ?? x.id)}>{x.businessName || x.name}</option>)}
              </select>
            </label>
            <div className="flex flex-wrap gap-x-4 gap-y-1 sm:col-span-2">
              <b className="w-full">Only for packages (none ticked = all)</b>
              {data.plans.map((p) => (
                <label key={p.name}><input type="checkbox" checked={c.plans.includes(p.name)} onChange={(e) => coupon(i, { plans: e.target.checked ? [...c.plans, p.name] : c.plans.filter((n) => n !== p.name) })} /> {p.name}</label>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:col-span-4">
              <b>Billing (none = all):</b>
              {PACKAGE_CYCLES.map((x) => (
                <label key={x}><input type="checkbox" checked={c.cycles.includes(x)} onChange={(e) => coupon(i, { cycles: e.target.checked ? [...c.cycles, x] : c.cycles.filter((n) => n !== x) })} /> {LABEL[x]}</label>
              ))}
              <label><input type="checkbox" checked={c.newOnly} onChange={(e) => coupon(i, { newOnly: e.target.checked })} /> New customers only</label>
              <label><input type="checkbox" checked={c.stack} onChange={(e) => coupon(i, { stack: e.target.checked })} /> Add on top of 1 / 2 year discount</label>
              <label className="font-bold"><input type="checkbox" checked={c.active} onChange={(e) => coupon(i, { active: e.target.checked })} /> Switched on</label>
              <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => change({ coupons: data.coupons.filter((_, j) => j !== i) })}>Remove</Button>
            </div>
          </fieldset>
        ))}
        <Button type="button" variant="outline" onClick={() => change({ coupons: [...data.coupons, NEW_COUPON] })}>Add coupon</Button>
      </section>

      <div className="flex items-center gap-4">
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
        {message && <p role="status" className={`font-bold ${message.ok ? "text-green-700" : "text-red-700"}`}>{message.text}</p>}
      </div>
    </form>
  );
}
