"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CardListSkeleton } from "@/components/ui/skeletons";
import { apiFetch } from "@/lib/api-fetch";
import { validity } from "@/lib/vps-plan";

type Plan = {
  id: number; name: string; plan: string; website: string; price: number; cycle: string; startedOn: string; renewsOn: string;
  state: { key: string; label: string }; vcpu: number; ramGB: number; diskGB: number; transferGB: number;
  usage: { label: string; used: number | null; limit: number }[];
  bills: { from: string; due: string; invoiceNo?: string; status?: string; total?: number; paid?: number }[];
};

const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "2-digit", month: "short", year: "numeric" });
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const gb = (n: number) => `${+(n / 1024 ** 3).toFixed(1)} GB`;

export default function ClientHostingPage() {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [failed, setFailed] = useState(false);
  const load = () => {
    setFailed(false);
    apiFetch("/api/my/hosting").then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((d) => setPlans(d.plans)).catch(() => setFailed(true));
  };
  useEffect(load, []);

  return (
    <div className="max-w-4xl space-y-6 font-headline">
      <div>
        <h1 className="text-4xl font-black tracking-tighter">My Hosting</h1>
        <p className="mt-1 text-muted-foreground">Your server plan, usage, next bill and invoices.</p>
      </div>
      {failed ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-white p-6">
          Your hosting could not be loaded.
          <Button variant="outline" onClick={load}>Try again</Button>
        </div>
      ) : !plans ? (
        <CardListSkeleton />
      ) : !plans.length ? (
        <div className="border-2 border-black bg-white p-6 text-muted-foreground">No hosting plan is linked to your account yet.</div>
      ) : plans.map((p) => (
        <section key={p.id} className="space-y-4 border-2 border-black bg-white p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-2xl font-black tracking-tighter">{p.plan}</h2>
            <span className="border-2 border-black px-2 py-0.5 text-xs font-bold">{p.state.label}</span>
          </div>
          <p className="text-lg font-black">{validity(p.renewsOn)} <span className="text-sm font-normal text-muted-foreground">valid till {day(p.renewsOn)}</span></p>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            {[
              ["Server", p.name],
              ["Website", p.website],
              ["Price", `${rupees(p.price)} + GST, ${p.cycle}`],
              ["Next bill", day(p.renewsOn)],
              ["Customer since", p.startedOn && day(p.startedOn)],
              ["vCPU", p.vcpu],
              ["RAM", p.ramGB && `${p.ramGB} GB`],
              ["Disk", p.diskGB && `${p.diskGB} GB`],
              ["Data per month", p.transferGB && `${p.transferGB} GB`],
            ].filter(([, v]) => v).map(([k, v]) => (
              <div key={k as string}><dt className="text-muted-foreground">{k}</dt><dd className="break-words font-bold">{v}</dd></div>
            ))}
          </dl>
          {p.usage.filter((u) => u.used !== null).map((u) => (
            <div key={u.label} className="text-sm">
              <p><b>{u.label}:</b> {gb(u.used!)}{u.limit ? ` of ${gb(u.limit)}` : ""}</p>
              {u.limit > 0 && <progress className="w-full" max={u.limit} value={u.used!} aria-label={u.label} />}
            </div>
          ))}
          {p.bills.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="border-b-2 border-black"><th className="py-1 pr-3">Invoice</th><th className="pr-3">Period from</th><th className="pr-3">Due</th><th className="pr-3">Total</th><th className="pr-3">Paid</th><th>Status</th></tr></thead>
                <tbody>
                  {p.bills.map((b) => (
                    <tr key={b.from} className="border-b">
                      <td className="py-1 pr-3">{b.invoiceNo || "-"}</td><td className="pr-3">{day(b.from)}</td><td className="pr-3">{day(b.due)}</td>
                      <td className="pr-3">{rupees(b.total || 0)}</td><td className="pr-3">{rupees(b.paid || 0)}</td><td>{b.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Link href="/client/invoices" className="mt-2 inline-block text-sm font-bold underline">Open Invoices &amp; Payments</Link>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
