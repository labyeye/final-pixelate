"use client";

import Link from "next/link";
import { AlertTriangle, IndianRupee, Server, ShieldAlert, Users } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCurrencyWeb } from "@/lib/currency";
import { StatCard } from "@/components/ui/stat-card";
import { BAD, GOOD, GREY, Meter, Tag, size } from "@/components/hosting/ui";
import { STALE_BACKUP, Telemetry, span, useInfra } from "@/components/hosting/infra";
import { BLUE } from "@/components/trend-chart";
import { hasServer, monthly, payState } from "@/lib/vps-plan";

/** The busiest VMs by one number. */
function Top({ title, unit, rows }: { title: string; unit: string; rows: { name: string; value: number }[] }) {
  const top = [...rows].sort((a, b) => b.value - a.value).slice(0, 6);
  return (
    <div className="border-2 border-black bg-white p-3">
      <h3 className="mb-2 font-bold">{title}</h3>
      {!top.length ? <p className="text-sm text-muted-foreground">No running VM to compare.</p> : (
        <ResponsiveContainer width="100%" height={top.length * 34 + 30}>
          <BarChart data={top} layout="vertical" margin={{ right: 20 }}>
            <XAxis type="number" tick={{ fontSize: 12 }} unit={unit} />
            <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} tickLine={false} />
            <Tooltip formatter={(v) => [`${v}${unit}`, title]} />
            <Bar dataKey="value" fill={BLUE} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export default function InfrastructureInsightsPage() {
  const { data } = useInfra();
  const guests = data.guests;
  const planOf = new Map((data.plans).map((p) => [p.vmid, p]));
  const orphans = (data.plans).filter((p) => hasServer(p.vmid) && !guests.some((g) => g.vmid === p.vmid));
  const backupsKnown = guests.every((g) => g.backups);
  const atRisk = guests.filter((g) => g.backups && (!g.backups[0] || Date.now() - g.backups[0].time > STALE_BACKUP)).length;
  const dueSoon = (data.plans).filter((p) => payState(p).key !== "active").length;
  const mrr = (data.plans).reduce((t, p) => t + monthly(p), 0);

  const running = guests.filter((g) => g.status === "running");
  const GB = 1024 ** 3, one = (v: number) => Math.round(v * 10) / 10;

  return (
    <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard icon={Server} label="VMs running" value={`${guests.filter((g) => g.status === "running").length} / ${guests.length}`} />
            <StatCard icon={Users} label="VMs with a plan" value={guests.filter((g) => planOf.has(g.vmid)).length} iconVariant="secondary" />
            <StatCard icon={IndianRupee} label="Income per month" value={formatCurrencyWeb(mrr, "summary")} />
            <StatCard icon={AlertTriangle} label="Due or overdue" value={dueSoon} iconVariant="secondary" />
            <StatCard icon={ShieldAlert} label="No backup in 2 days" value={backupsKnown ? atRisk : "?"} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Top title="CPU now" unit="%" rows={running.map((g) => ({ name: g.name, value: one(g.cpu * 100) }))} />
            <Top title="RAM in use" unit=" GB" rows={running.map((g) => ({ name: g.name, value: one(g.mem / GB) }))} />
            <Top title="Disk used" unit=" GB" rows={guests.filter((g) => g.diskUsed !== null).map((g) => ({ name: g.name, value: one(g.diskUsed! / GB) }))} />
            <Top title="Data this month" unit=" GB" rows={guests.filter((g) => g.netMonth !== null).map((g) => ({ name: g.name, value: one(g.netMonth! / GB) }))} />
          </div>
          <Link href="/infrastructure/vms" className="inline-block text-sm font-bold underline">All virtual servers</Link>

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
                <Telemetry of={`node=${encodeURIComponent(n.name)}`} />
              </section>
            );
          })}

    </>
  );
}
