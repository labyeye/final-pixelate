"use client";

// Hosting invoices already made for this customer. Linking one counts it as a period, so it is never billed twice.
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { formatCurrencyWeb } from "@/lib/currency";
import { askConfirm } from "@/lib/action-flow";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { day } from "@/components/hosting/ui";
import { CYCLES, addMonths, type VpsPlan } from "@/lib/vps-plan";
import type { ClientInvoice } from "@/lib/hosting";

export function ExistingInvoices({ plan, onLinked }: { plan: VpsPlan; onLinked: () => void }) {
  const [rows, setRows] = useState<ClientInvoice[]>([]);
  const [from, setFrom] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    apiFetch(`/api/hosting/invoices?vmid=${plan.vmid}`).then((r) => (r.ok ? r.json() : Promise.reject())).then((r) => { setRows(r); setError(""); })
      .catch(() => setError("Could not check the existing invoices. Do not make a new one yet."));
  }, [plan.vmid]);
  useEffect(load, [load, plan.clientId]);

  const link = async (i: ClientInvoice) => {
    const start = from[i.id] || i.date;
    const end = addMonths(start, CYCLES[plan.cycle]);
    if (!(await askConfirm({ title: `Count invoice ${i.invoiceNo} on this plan?`, body: `It covers ${day(start)} to ${day(end)}. No new invoice is made.`, yes: "Link invoice" }))) return;
    setBusy(true);
    const res = await apiFetch("/api/hosting/invoices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vmid: plan.vmid, invoiceId: i.id, from: start }) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return void toast({ title: "Not linked", description: json.error, variant: "destructive" });
    load();
    onLinked();
  };

  const open = rows.filter((r) => r.vmid === null);
  if (error) return <p role="alert" className="border-2 border-red-600 bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p>;
  if (!open.length) return null;
  return (
    <section className="space-y-3 border-2 border-amber-500 bg-amber-50 p-4">
      <h2 className="text-lg font-bold">This customer already has {open.length} hosting invoice{open.length > 1 ? "s" : ""} not counted here</h2>
      <p className="text-sm">Link the ones that belong to this plan and set the date the period started. The validity moves forward and that period is not invoiced again.</p>
      {open.map((i) => (
        <div key={i.id} className="flex flex-wrap items-end gap-3 border-t border-amber-500 pt-3 text-sm">
          <p className="min-w-0 flex-1"><b>{i.invoiceNo}</b> · {day(i.date)} · {formatCurrencyWeb(i.total)} · {i.status.toLowerCase()}<br /><span className="text-muted-foreground">{i.title}</span></p>
          <label className="text-xs font-bold">Period starts<Input type="date" value={from[i.id] ?? i.date} onChange={(e) => setFrom({ ...from, [i.id]: e.target.value })} /></label>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => link(i)}>Link to this plan</Button>
        </div>
      ))}
    </section>
  );
}

type Waiting = { clientId: string; clientName: string; invoiceNo: string; date: string; title: string; total: number; status: string; count: number };

/** Customers already billed for hosting by hand: add their plan, then link the invoice on its page. */
export function InvoicedWithoutPlan({ onAdd }: { onAdd: (client: { id: string; name: string }) => void }) {
  const [rows, setRows] = useState<Waiting[]>([]);
  useEffect(() => { apiFetch("/api/hosting/invoices").then((r) => (r.ok ? r.json() : [])).then(setRows).catch(() => {}); }, []);
  if (!rows.length) return null;
  return (
    <section className="border-2 border-amber-500 bg-amber-50">
      <h2 className="border-b-2 border-amber-500 p-4 text-lg font-black">Already invoiced for hosting, no plan yet ({rows.length})</h2>
      <p className="px-4 pt-3 text-sm">Add the plan, then open it and link the invoice. The validity is worked out from that invoice and it is not billed again.</p>
      {rows.map((r) => (
        <div key={r.clientId} className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/40 p-4 text-sm last:border-b-0">
          <p className="min-w-0 flex-1"><b>{r.clientName}</b> · {r.invoiceNo} of {day(r.date)} · {formatCurrencyWeb(r.total)} · {r.status.toLowerCase()}{r.count > 1 && ` · ${r.count} invoices`}<br /><span className="text-muted-foreground">{r.title}</span></p>
          <Button size="sm" variant="outline" onClick={() => onAdd({ id: r.clientId, name: r.clientName })}>Add plan</Button>
        </div>
      ))}
    </section>
  );
}
