"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, IndianRupee, Pencil, RefreshCw, Server, ShieldAlert, Users } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { formatCurrencyWeb } from "@/lib/currency";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatCard } from "@/components/ui/stat-card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Guest, Infra } from "@/lib/proxmox";
import { CYCLES, monthly, planState, type VpsPlan } from "@/lib/vps-plan";

type Data = Infra & { plans: VpsPlan[] };
type Client = { _id?: string; id?: string; name?: string; businessName?: string };

const GOOD = "border-green-600 bg-green-50 text-green-700";
const WARN = "border-amber-500 bg-amber-50 text-amber-700";
const BAD = "border-red-600 bg-red-50 text-red-700";
const GREY = "border-gray-400 bg-gray-50 text-gray-600";
const PLAN_TONE = { active: GOOD, due: WARN, overdue: BAD };
const STALE_BACKUP = 2 * 86_400_000;

const size = (b: number) => {
  const i = b > 0 ? Math.min(4, Math.floor(Math.log(b) / Math.log(1024))) : 0;
  return `${(b / 1024 ** i).toFixed(i > 2 && b / 1024 ** i < 100 ? 1 : 0)} ${["B", "KB", "MB", "GB", "TB"][i]}`;
};
const span = (s: number) => (s >= 86400 ? `${Math.floor(s / 86400)}d` : s >= 3600 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 60)}m`);
const when = (t: number) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const day = (d: string) => new Date(d).toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });

const Tag = ({ tone, children }: { tone: string; children: React.ReactNode }) => <span className={`inline-block whitespace-nowrap border-2 px-2 py-0.5 text-xs font-bold ${tone}`}>{children}</span>;

function Meter({ label, used, total, text }: { label: string; used: number; total: number; text?: string }) {
  const pct = total ? Math.min(100, Math.round((used / total) * 100)) : 0;
  return (
    <div className="min-w-[130px]">
      <div className="flex justify-between gap-2 text-xs"><span className="font-bold">{label}</span><span className="tabular-nums">{text ?? `${size(used)} / ${size(total)}`} ({pct}%)</span></div>
      <div role="meter" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="mt-1 h-2 border border-black bg-white">
        <div className={`h-full ${pct >= 90 ? "bg-red-600" : pct >= 75 ? "bg-amber-500" : "bg-[#024BAB]"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function BackupCell({ g }: { g: Guest }) {
  const last = g.backups?.[0];
  const missed = g.disks.filter((d) => !d.backedUp);
  return (
    <div className="space-y-1 text-xs">
      {!g.backups ? <Tag tone={GREY}>Unknown</Tag> : !last ? <Tag tone={BAD}>No backup</Tag> : (
        <>
          <Tag tone={Date.now() - last.time > STALE_BACKUP ? WARN : GOOD}>{when(last.time)}</Tag>
          <p>{g.backups.length} kept · {size(g.backups.reduce((t, b) => t + b.size, 0))}</p>
          <p className="text-muted-foreground">Latest {size(last.size)} on {last.storage}</p>
          {last.verified && last.verified !== "ok" && <p className="font-bold text-red-700">Verification failed</p>}
        </>
      )}
      {g.inBackupJob === false && <p className="font-bold text-red-700">Not in any schedule</p>}
      {missed.length > 0 && <p className="font-bold text-amber-700">Skips disk {missed.map((d) => d.key).join(", ")}</p>}
    </div>
  );
}

export default function InfrastructurePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [data, setData] = useState<Data | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<(Omit<VpsPlan, "price"> & { price: string; exists: boolean }) | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/infrastructure");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load");
      setData(json);
      setError("");
    } catch (e: any) {
      setError(e.message || "Could not load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    load();
    apiFetch("/api/clients?slim=1").then((r) => (r.ok ? r.json() : [])).then(setClients).catch(() => {});
  }, [isAdmin, load]);

  if (!isAdmin) return <p className="p-6 font-bold">Only admins can see the servers.</p>;

  const send = async (url: string, init: RequestInit) => {
    setSaving(true);
    setFormError("");
    try {
      const res = await apiFetch(url, init);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save");
      setForm(null);
      await load();
    } catch (e: any) {
      setFormError(e.message);
    } finally {
      setSaving(false);
    }
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const { exists, ...plan } = form;
    send("/api/infrastructure", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...plan, price: Number(plan.price) }) });
  };
  const remove = () => {
    if (form && confirm(`Remove the plan of ${form.vmName}? The VM itself is not touched.`)) send(`/api/infrastructure?vmid=${form.vmid}`, { method: "DELETE" });
  };
  const edit = (vmid: number, vmName: string, p?: VpsPlan) => {
    setFormError("");
    setForm({ vmid, clientId: p?.clientId ?? "", clientName: p?.clientName ?? "", plan: p?.plan ?? "", price: p ? String(p.price) : "", cycle: p?.cycle ?? "monthly", renewsOn: p?.renewsOn ?? "", notes: p?.notes ?? "", vmName, exists: !!p });
  };

  const guests = data?.guests ?? [];
  const planOf = new Map((data?.plans ?? []).map((p) => [p.vmid, p]));
  const orphans = (data?.plans ?? []).filter((p) => !guests.some((g) => g.vmid === p.vmid));
  const backupsKnown = guests.every((g) => g.backups);
  const atRisk = guests.filter((g) => g.backups && (!g.backups[0] || Date.now() - g.backups[0].time > STALE_BACKUP)).length;
  const dueSoon = (data?.plans ?? []).filter((p) => planState(p.renewsOn).key !== "active").length;
  const mrr = (data?.plans ?? []).reduce((t, p) => t + monthly(p), 0);

  return (
    <div className="space-y-6 font-headline">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Servers &amp; VPS</h1>
          <p className="text-muted-foreground">Live from Proxmox{data ? `, read ${when(data.at)}` : ""}. Nothing here can change a server.</p>
        </div>
        <Button onClick={load} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button>
      </header>

      {error && <p role="alert" className="border-2 border-red-600 bg-red-50 p-4 text-sm font-bold text-red-800">{error}{data ? " (showing the last good reading)" : ""}</p>}
      {!data && !error && <p className="py-12 text-center text-muted-foreground">Loading…</p>}

      {data && (
        <>
          {data.warnings.length > 0 && (
            <ul className="border-2 border-amber-500 bg-amber-50 p-4 text-sm text-amber-900">{data.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
          )}

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard icon={Server} label="VMs running" value={`${guests.filter((g) => g.status === "running").length} / ${guests.length}`} />
            <StatCard icon={Users} label="VMs with a plan" value={guests.filter((g) => planOf.has(g.vmid)).length} iconVariant="secondary" />
            <StatCard icon={IndianRupee} label="Income per month" value={formatCurrencyWeb(mrr, "summary")} />
            <StatCard icon={AlertTriangle} label="Due or overdue" value={dueSoon} iconVariant="secondary" />
            <StatCard icon={ShieldAlert} label="No backup in 2 days" value={backupsKnown ? atRisk : "?"} />
          </div>

          {data.nodes.map((n) => {
            const mine = guests.filter((g) => g.node === n.name);
            return (
              <section key={n.name} className="space-y-4 border-2 border-black bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold">{n.name}</h2>
                  <Tag tone={n.online ? GOOD : BAD}>{n.online ? `Online ${span(n.uptime)}` : "Offline"}</Tag>
                  {n.subscription && (
                    <Tag tone={n.subscription.status === "active" ? GOOD : GREY}>
                      Proxmox licence: {n.subscription.status === "active" ? `${n.subscription.plan}, due ${n.subscription.due}` : n.subscription.status === "notfound" ? "none (free version)" : n.subscription.status}
                    </Tag>
                  )}
                  <span className="text-xs text-muted-foreground">{[n.cpuModel, n.version, n.load.length && `load ${n.load.join(" ")}`].filter(Boolean).join(" · ")}</span>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Meter label="CPU" used={n.cpu} total={1} text={`${n.cores} threads`} />
                  <Meter label="RAM" used={n.mem} total={n.maxmem} />
                  <Meter label="System disk" used={n.rootUsed} total={n.rootTotal} />
                </div>
                <p className="text-sm">
                  <b>Given to VMs:</b> {mine.reduce((t, g) => t + g.cores, 0)} vCPU of {n.cores} threads · {size(mine.reduce((t, g) => t + g.maxmem, 0))} RAM of {size(n.maxmem)} · {size(mine.reduce((t, g) => t + g.diskTotal, 0))} disk
                </p>
                {(n.pools.length > 0 || n.disks.length > 0) && (
                  <div className="flex flex-wrap gap-2">
                    {n.pools.map((p) => <Tag key={p.name} tone={p.health === "ONLINE" ? GOOD : BAD}>ZFS {p.name}: {p.health}</Tag>)}
                    {n.disks.map((d) => (
                      <Tag key={d.dev} tone={/^(PASSED|OK)$/.test(d.health) ? GOOD : d.health === "UNKNOWN" ? GREY : BAD}>
                        {d.model || d.dev} {size(d.size)}: {d.health}{d.wearout !== null ? `, ${d.wearout}% life left` : ""}
                      </Tag>
                    ))}
                  </div>
                )}
              </section>
            );
          })}

          <section className="space-y-2">
            <h2 className="text-lg font-bold">VPS list</h2>
            <div className="overflow-x-auto border-2 border-black bg-white">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>VM</TableHead><TableHead>Customer &amp; plan</TableHead><TableHead>CPU &amp; RAM</TableHead><TableHead>Disk</TableHead><TableHead>Network since start</TableHead><TableHead>Backup</TableHead><TableHead><span className="sr-only">Edit</span></TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {guests.length === 0 && <TableRow><TableCell colSpan={7} className="py-12 text-center text-muted-foreground">The token sees no VMs.</TableCell></TableRow>}
                  {guests.map((g) => {
                    const p = planOf.get(g.vmid);
                    const state = p && planState(p.renewsOn);
                    return (
                      <TableRow key={g.vmid}>
                        <TableCell className="space-y-1 align-top">
                          <p className="text-sm font-bold">{g.name} <span className="font-normal text-muted-foreground">#{g.vmid}</span></p>
                          <Tag tone={g.status === "running" ? GOOD : GREY}>{g.status === "running" ? `Running ${span(g.uptime)}` : g.status}</Tag>
                          {g.ips.length > 0 && <p className="text-xs text-muted-foreground">{g.ips.join(", ")}</p>}
                          {!g.onboot && <p className="text-xs text-amber-700">Does not start with the host</p>}
                        </TableCell>
                        <TableCell className="space-y-1 align-top text-xs">
                          {p && state ? (
                            <>
                              <p className="text-sm font-bold">{p.clientName}</p>
                              <p>{p.plan} · {formatCurrencyWeb(p.price, "summary")} {p.cycle}</p>
                              <Tag tone={PLAN_TONE[state.key]}>{state.label}</Tag>
                              <p className="text-muted-foreground">Renews {day(p.renewsOn)}</p>
                              {/* Proxmox reuses ids of deleted VMs */}
                              {p.vmName !== g.name && <p className="font-bold text-red-700">Plan was saved for &quot;{p.vmName}&quot;, please check</p>}
                            </>
                          ) : <span className="text-muted-foreground">No plan</span>}
                        </TableCell>
                        <TableCell className="space-y-2 align-top">
                          <Meter label="CPU" used={g.cpu} total={1} text={`${g.cores} vCPU`} />
                          <Meter label="RAM" used={g.mem} total={g.maxmem} />
                        </TableCell>
                        <TableCell className="space-y-1 align-top text-xs">
                          {g.diskUsed !== null && g.diskFsTotal ? <Meter label="Used" used={g.diskUsed} total={g.diskFsTotal} /> : <p className="text-muted-foreground">Usage unknown: {g.diskNote}</p>}
                          <p>{size(g.diskTotal)} allotted on {[...new Set(g.disks.map((d) => d.storage))].join(", ") || "—"}</p>
                        </TableCell>
                        <TableCell className="align-top text-xs tabular-nums"><p>In {size(g.netin)}</p><p>Out {size(g.netout)}</p></TableCell>
                        <TableCell className="align-top"><BackupCell g={g} /></TableCell>
                        <TableCell className="align-top"><Button size="icon" variant="ghost" aria-label={`Edit plan of ${g.name}`} onClick={() => edit(g.vmid, g.name, p)}><Pencil className="h-4 w-4" /></Button></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            {orphans.map((p) => (
              <p key={p.vmid} className="border-2 border-amber-500 bg-amber-50 p-3 text-sm text-amber-900">
                {p.clientName} has the plan &quot;{p.plan}&quot; for {p.vmName} #{p.vmid}, but that VM is not on the server.{" "}
                <button type="button" className="font-bold underline" onClick={() => edit(p.vmid, p.vmName, p)}>Review</button>
              </p>
            ))}
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-3 border-2 border-black bg-white p-4">
              <h2 className="text-lg font-bold">Storage</h2>
              {data.storages.map((s) => (
                <div key={`${s.node}/${s.name}`}>
                  {s.online ? <Meter label={`${s.name} (${s.type})`} used={s.used} total={s.total} /> : <p className="text-sm"><b>{s.name}</b> <Tag tone={BAD}>Not available</Tag></p>}
                  <p className="mt-1 text-xs text-muted-foreground">Holds {s.content.split(",").join(", ")}</p>
                </div>
              ))}
            </section>
            <section className="space-y-3 border-2 border-black bg-white p-4">
              <h2 className="text-lg font-bold">Backup schedule</h2>
              {!data.jobs ? <p className="text-sm text-muted-foreground">Could not be read.</p> : data.jobs.length === 0 ? <p className="text-sm font-bold text-red-700">No backup is scheduled.</p> : data.jobs.map((j) => (
                <div key={j.id} className="border-t pt-2 text-sm">
                  <p className="font-bold">{j.schedule} to {j.storage} {!j.enabled && <Tag tone={BAD}>Switched off</Tag>}</p>
                  <p className="text-xs text-muted-foreground">VMs: {j.vms}{j.keep && ` · ${j.keep}`}{j.enabled && j.next ? ` · next ${when(j.next)}` : ""}</p>
                </div>
              ))}
            </section>
          </div>
        </>
      )}

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Plan for {form?.vmName} #{form?.vmid}</DialogTitle></DialogHeader>
          {form && (
            <form onSubmit={save} className="space-y-3 text-sm">
              <label className="block font-bold">Customer
                <select required value={form.clientId} className="mt-1 h-10 w-full border-2 border-black bg-white px-2 font-normal"
                  onChange={(e) => { const c = clients.find((x) => String(x._id ?? x.id) === e.target.value); setForm({ ...form, clientId: e.target.value, clientName: c?.businessName || c?.name || "" }); }}>
                  <option value="">Choose…</option>
                  {form.clientId && !clients.some((c) => String(c._id ?? c.id) === form.clientId) && <option value={form.clientId}>{form.clientName}</option>}
                  {clients.map((c) => <option key={String(c._id ?? c.id)} value={String(c._id ?? c.id)}>{c.businessName || c.name}</option>)}
                </select>
              </label>
              <label className="block font-bold">Plan name
                <Input required maxLength={100} list="vps-plans" placeholder="VPS 2 vCPU / 4 GB / 80 GB" value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })} />
                <datalist id="vps-plans">{[...new Set(data?.plans.map((p) => p.plan))].map((p) => <option key={p} value={p} />)}</datalist>
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block font-bold">Price (₹)<Input required type="number" min={0} step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
                <label className="block font-bold">Billed
                  <select value={form.cycle} onChange={(e) => setForm({ ...form, cycle: e.target.value as VpsPlan["cycle"] })} className="h-10 w-full border-2 border-black bg-white px-2 font-normal">{Object.keys(CYCLES).map((c) => <option key={c}>{c}</option>)}</select>
                </label>
                <label className="block font-bold">Renews on<Input required type="date" value={form.renewsOn} onChange={(e) => setForm({ ...form, renewsOn: e.target.value })} /></label>
              </div>
              <label className="block font-bold">Notes<Textarea maxLength={1000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
              {formError && <p role="alert" className="font-bold text-red-700">{formError}</p>}
              <div className="flex justify-between">
                <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save plan"}</Button>
                {form.exists && <Button type="button" variant="outline" disabled={saving} onClick={remove}>Remove plan</Button>}
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
