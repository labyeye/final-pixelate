"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Pencil } from "lucide-react";
import { formatCurrencyWeb } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { PlanDialog } from "@/components/hosting/plan-dialog";
import { BackupCell, span, useInfra } from "@/components/hosting/infra";
import { GOOD, GREY, LIMIT_TONE, Meter, PAY_TONE, Tag, day, size } from "@/components/hosting/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { hasServer, payState, planUsage, type VpsPlan } from "@/lib/vps-plan";

export default function VirtualServersPage() {
  const { data, load } = useInfra();
  const [edit, setEdit] = useState<{ vm: { vmid: number; name: string }; plan?: VpsPlan } | null>(null);
  const guests = data.guests;
  const planOf = new Map(data.plans.map((p) => [p.vmid, p]));
  const orphans = data.plans.filter((p) => hasServer(p.vmid) && !guests.some((g) => g.vmid === p.vmid));

  return (
    <>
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
                        <TableCell className="whitespace-nowrap align-top"><Button size="icon" variant="ghost" asChild><Link href={`/infrastructure/vms/${g.vmid}`} aria-label={`View ${g.name}`}><Eye className="h-4 w-4" /></Link></Button><Button size="icon" variant="ghost" aria-label={`Edit plan of ${g.name}`} onClick={() => setEdit({ vm: g, plan: p })}><Pencil className="h-4 w-4" /></Button></TableCell>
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

      {edit && <PlanDialog vm={edit.vm} plan={edit.plan} known={data.plans.map((p) => p.plan)} onClose={() => setEdit(null)} onSaved={load} />}
    </>
  );
}
