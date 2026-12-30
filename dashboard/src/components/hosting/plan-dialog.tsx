"use client";

import { useEffect, useState } from "react";
import { askConfirm } from "@/lib/action-flow";
import { apiFetch } from "@/lib/api-fetch";
import { CYCLES, hasServer, type VpsPlan } from "@/lib/vps-plan";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Client = { _id?: string; id?: string; name?: string; businessName?: string };
type Vm = { vmid: number; name: string };
const NUMBERS = ["price", "vcpu", "ramGB", "diskGB", "transferGB"] as const;
const LIMITS = [["vcpu", "vCPU", "1"], ["ramGB", "RAM (GB)", "0.5"], ["diskGB", "Disk (GB)", "1"], ["transferGB", "Data / month (GB)", "1"]] as const;
const SELECT = "mt-1 h-10 w-full border-2 border-black bg-white px-2 font-normal";

/** `vm` = the VM to edit; leave it out to choose one of `free` (VMs without a plan), or none yet. */
export function PlanDialog({ vm, plan, free = [], known = [], onClose, onSaved }: {
  vm?: Vm; plan?: VpsPlan; free?: Vm[]; known?: string[]; onClose: () => void; onSaved: (vmid?: number) => void;
}) {
  const [clients, setClients] = useState<Client[]>([]);
  // The server can be chosen for a new plan and for one that has none yet.
  const choose = !vm || !hasServer(vm.vmid);
  const [target, setTarget] = useState(choose ? undefined : vm);
  const [name, setName] = useState(plan?.vmName ?? "");
  const [form, setForm] = useState({
    clientId: plan?.clientId ?? "", clientName: plan?.clientName ?? "", plan: plan?.plan ?? "", price: plan ? String(plan.price) : "",
    cycle: plan?.cycle ?? ("monthly" as VpsPlan["cycle"]), renewsOn: plan?.renewsOn ?? "", startedOn: plan?.startedOn ?? "", website: plan?.website ?? "", notes: plan?.notes ?? "", autoInvoice: plan?.autoInvoice ?? false,
    vcpu: String(plan?.vcpu || ""), ramGB: String(plan?.ramGB || ""), diskGB: String(plan?.diskGB || ""), transferGB: String(plan?.transferGB || ""),
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch("/api/clients?slim=1").then((r) => (r.ok ? r.json() : Promise.reject())).then(setClients).catch(() => setError("Could not load the customers"));
  }, []);

  const send = async (url: string, init: RequestInit) => {
    setSaving(true);
    setError("");
    try {
      const res = await apiFetch(url, init);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save");
      onClose();
      onSaved(json.vmid);
    } catch (e: any) {
      setError(e.message);
      setSaving(false);
    }
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const numbers = Object.fromEntries(NUMBERS.map((k) => [k, Number(form[k] || 0)]));
    send("/api/infrastructure", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, ...numbers, vmid: target?.vmid ?? vm?.vmid ?? 0, was: target && vm && choose ? vm.vmid : 0, vmName: target?.name ?? name }) });
  };
  const remove = async () => {
    if (vm && (await askConfirm({ title: `Remove the plan of ${vm.name}?`, body: "The server and the invoices are not touched.", yes: "Remove plan", danger: true }))) send(`/api/infrastructure?vmid=${vm.vmid}`, { method: "DELETE" });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-auto">
        <DialogHeader><DialogTitle>{!vm ? "Add hosting customer" : choose ? `Plan for ${vm.name}` : `Plan for ${vm.name} #${vm.vmid}`}</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-3 text-sm">
          {choose && (
            <label className="block font-bold">Server (VM)
              <select value={target?.vmid ?? ""} className={SELECT} onChange={(e) => setTarget(free.find((v) => v.vmid === Number(e.target.value)))}>
                <option value="">Not linked to a server</option>
                {free.map((v) => <option key={v.vmid} value={v.vmid}>{v.name} #{v.vmid}</option>)}
              </select>
              {!free.length && <span className="font-normal text-muted-foreground">No free VM to choose. You can link one later with Edit plan.</span>}
            </label>
          )}
          {choose && !target && <label className="block font-bold">Server or project name<Input required maxLength={100} placeholder="School website" value={name} onChange={(e) => setName(e.target.value)} /></label>}
          <label className="block font-bold">Customer
            <select required value={form.clientId} className={SELECT}
              onChange={(e) => { const c = clients.find((x) => String(x._id ?? x.id) === e.target.value); setForm({ ...form, clientId: e.target.value, clientName: c?.businessName || c?.name || "" }); }}>
              <option value="">Choose…</option>
              {form.clientId && !clients.some((c) => String(c._id ?? c.id) === form.clientId) && <option value={form.clientId}>{form.clientName}</option>}
              {clients.map((c) => <option key={String(c._id ?? c.id)} value={String(c._id ?? c.id)}>{c.businessName || c.name}</option>)}
            </select>
          </label>
          <label className="block font-bold">Plan name
            <Input required maxLength={100} list="vps-plans" placeholder="VPS Basic" value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })} />
            <datalist id="vps-plans">{[...new Set(known)].map((p) => <option key={p} value={p} />)}</datalist>
          </label>
          <label className="block font-bold">Website or domain<Input maxLength={200} placeholder="example.com" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></label>
          <fieldset>
            <legend className="font-bold">What the plan includes <span className="font-normal text-muted-foreground">(empty = no limit)</span></legend>
            <div className="mt-1 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {LIMITS.map(([key, label, step]) => (
                <label key={key} className="flex flex-col justify-end text-xs font-bold">{label}
                  <Input type="number" min={0} step={step} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid items-end gap-3 sm:grid-cols-2">
            <label className="block font-bold">Price before GST (₹)<Input required type="number" min={0} step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
            <label className="block font-bold">Billed
              <select value={form.cycle} onChange={(e) => setForm({ ...form, cycle: e.target.value as VpsPlan["cycle"] })} className={SELECT.replace("mt-1 ", "")}>{Object.keys(CYCLES).map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            <label className="block font-bold">Customer since<Input type="date" value={form.startedOn} onChange={(e) => setForm({ ...form, startedOn: e.target.value })} /></label>
            <label className="block font-bold">Next bill date<Input required type="date" value={form.renewsOn} onChange={(e) => setForm({ ...form, renewsOn: e.target.value })} /></label>
          </div>
          <label className="flex items-start gap-2 border-2 border-black p-3">
            <input type="checkbox" className="mt-1" checked={form.autoInvoice} onChange={(e) => setForm({ ...form, autoInvoice: e.target.checked })} />
            <span><b>Make the invoice automatically</b><br />7 days before the bill date, with 18% GST, in Invoicing.</span>
          </label>
          <label className="block font-bold">Notes<Textarea maxLength={1000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
          {error && <p role="alert" className="font-bold text-red-700">{error}</p>}
          <div className="flex justify-between">
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save plan"}</Button>
            {plan && <Button type="button" variant="outline" disabled={saving} onClick={remove}>Remove plan</Button>}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
