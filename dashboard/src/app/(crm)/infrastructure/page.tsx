"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, IndianRupee, Pencil, RefreshCw, Server, ShieldAlert, Users } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { formatCurrencyWeb } from "@/lib/currency";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { PlanDialog } from "@/components/hosting/plan-dialog";
import { BAD, GOOD, GREY, LIMIT_TONE, Meter, PAY_TONE, Tag, WARN, day, size } from "@/components/hosting/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Guest, Infra } from "@/lib/proxmox";
import { hasServer, monthly, payState, planUsage, type VpsPlan } from "@/lib/vps-plan";

type Data = Infra & { plans: VpsPlan[] };

const STALE_BACKUP = 2 * 86_400_000;

const span = (s: number) => (s >= 86400 ? `${Math.floor(s / 86400)}d` : s >= 3600 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 60)}m`);
const when = (t: number) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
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
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [edit, setEdit] = useState<{ vm: { vmid: number; name: string }; plan?: VpsPlan } | null>(null);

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
    if (isAdmin) load();
  }, [isAdmin, load]);

  if (!isAdmin) return <p className="p-6 font-bold">Only admins can see the servers.</p>;

  const guests = data?.guests ?? [];
  const planOf = new Map((data?.plans ?? []).map((p) => [p.vmid, p]));
  const orphans = (data?.plans ?? []).filter((p) => hasServer(p.vmid) && !guests.some((g) => g.vmid === p.vmid));
  const backupsKnown = guests.every((g) => g.backups);
  const atRisk = guests.filter((g) => g.backups && (!g.backups[0] || Date.now() - g.backups[0].time > STALE_BACKUP)).length;
  const dueSoon = (data?.plans ?? []).filter((p) => payState(p).key !== "active").length;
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
                  <TableHead>VM</TableHead><TableHead>Customer &amp; plan</TableHead><TableHead>CPU &amp; RAM</TableHead><TableHead>Disk</TableHead><TableHead>Network</TableHead><TableHead>Backup</TableHead><TableHead><span className="sr-only">Edit</span></TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {guests.length === 0 && <TableRow><TableCell colSpan={7} className="py-12 text-center text-muted-foreground">The token sees no VMs.</TableCell></TableRow>}
                  {guests.map((g) => {
                    const p = planOf.get(g.vmid);
                    const state = p && payState(p);
                    const use = p && planUsage(p, g);
                    return (
                      <TableRow key={g.vmid}>
                        <TableCell className="space-y-1 align-top">
                          <p className="text-sm font-bold">{g.name} <span className="font-normal text-muted-foreground">#{g.vmid}</span></p>
                          <Tag tone={g.status === "running" ? GOOD : GREY}>{g.status === "running" ? `Running ${span(g.uptime)}` : g.status}</Tag>
                          {g.ips.length > 0 && <p className="text-xs text-muted-foreground">{g.ips.join(", ")}</p>}
                          {!g.onboot && <p className="text-xs text-amber-700">Does not start with the host</p>}
                        </TableCell>
                        <TableCell className="space-y-1 align-top text-xs">
                          {p && state && use ? (
                            <>
                              <Link href={`/hosting/${p.vmid}`} className="block text-sm font-bold underline">{p.clientName}</Link>
                              <p>{p.plan} · {formatCurrencyWeb(p.price, "summary")} {p.cycle}</p>
                              <div className="flex flex-wrap gap-1"><Tag tone={PAY_TONE[state.key]}>{state.label}</Tag><Tag tone={LIMIT_TONE[use.state.key]}>{use.state.label}</Tag></div>
                              <p className="text-muted-foreground">Next bill {day(p.renewsOn)}</p>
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
                        <TableCell className="align-top text-xs tabular-nums"><p><b>This month</b> {g.netMonth === null ? "unknown" : size(g.netMonth)}</p><p>Since start: in {size(g.netin)}, out {size(g.netout)}</p></TableCell>
                        <TableCell className="align-top"><BackupCell g={g} /></TableCell>
                        <TableCell className="align-top"><Button size="icon" variant="ghost" aria-label={`Edit plan of ${g.name}`} onClick={() => setEdit({ vm: g, plan: p })}><Pencil className="h-4 w-4" /></Button></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            {orphans.map((p) => (
              <p key={p.vmid} className="border-2 border-amber-500 bg-amber-50 p-3 text-sm text-amber-900">
                {p.clientName} has the plan &quot;{p.plan}&quot; for {p.vmName} #{p.vmid}, but that VM is not on the server.{" "}
                <button type="button" className="font-bold underline" onClick={() => setEdit({ vm: { vmid: p.vmid, name: p.vmName }, plan: p })}>Review</button>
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

      {edit && <PlanDialog vm={edit.vm} plan={edit.plan} known={data?.plans.map((p) => p.plan)} onClose={() => setEdit(null)} onSaved={load} />}
    </div>
  );
}
