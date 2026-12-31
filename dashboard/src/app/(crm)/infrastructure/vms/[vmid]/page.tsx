"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Telemetry, span, useInfra, when } from "@/components/hosting/infra";
import { GOOD, GREY, Meter, Tag, size } from "@/components/hosting/ui";

const BOX = "space-y-3 border-2 border-black bg-white p-4";

export default function VirtualServerPage() {
  const vmid = Number(useParams().vmid);
  const { data } = useInfra();
  const g = data.guests.find((x) => x.vmid === vmid);
  const plan = data.plans.find((p) => p.vmid === vmid);
  const back = <Link href="/infrastructure/vms" className="inline-flex items-center gap-1 text-sm font-bold hover:underline"><ArrowLeft className="h-4 w-4" />All virtual servers</Link>;
  if (!g) return <div className="space-y-4">{back}<p className="py-12 text-center text-muted-foreground">This VM is not on the server.</p></div>;

  const facts: [string, React.ReactNode][] = [
    ["Type", g.type === "qemu" ? "Virtual machine" : "Container"], ["Host", g.node], ["Uptime", g.status === "running" ? span(g.uptime) : "Off"],
    ["IP address", g.ips.join(", ") || "Unknown"], ["Starts with the host", g.onboot ? "Yes" : "No"], ["In a backup schedule", g.inBackupJob === null ? "Unknown" : g.inBackupJob ? "Yes" : "No"],
    ["Data this month", g.netMonth === null ? "Unknown" : size(g.netMonth)], ["Since start", `in ${size(g.netin)}, out ${size(g.netout)}`],
    ["Customer", plan ? <Link href={`/hosting/${vmid}`} className="underline">{plan.clientName}, {plan.plan}</Link> : "No plan"],
  ];

  return (
    <div className="space-y-4">
      {back}
      <h2 className="flex flex-wrap items-center gap-2 text-2xl font-bold">{g.name} <span className="font-normal text-muted-foreground">#{g.vmid}</span><Tag tone={g.status === "running" ? GOOD : GREY}>{g.status}</Tag></h2>
      <section className={BOX}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Meter label="CPU now" used={g.cpu} total={1} text={`${g.cores} vCPU`} />
          <Meter label="RAM now" used={g.mem} total={g.maxmem} />
          {g.diskUsed !== null && g.diskFsTotal ? <Meter label="Disk used" used={g.diskUsed} total={g.diskFsTotal} /> : <p className="text-xs"><b>Disk used</b> unknown: {g.diskNote}</p>}
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          {facts.map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="break-words font-bold">{v}</dd></div>)}
        </dl>
      </section>
      <Telemetry of={`vmid=${vmid}`} />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={BOX}>
          <h3 className="font-bold">Disks</h3>
          {g.disks.map((d) => <p key={d.key} className="border-t pt-2 text-sm"><b>{d.key}</b> {size(d.size)} on {d.storage}{!d.backedUp && <b className="text-amber-700"> · not backed up</b>}</p>)}
        </section>
        <section className={BOX}>
          <h3 className="font-bold">Backups</h3>
          {!g.backups ? <p className="text-sm text-muted-foreground">Could not be read.</p> : !g.backups.length ? <p className="text-sm font-bold text-red-700">No backup.</p>
            : g.backups.map((b) => <p key={`${b.storage}${b.time}`} className="border-t pt-2 text-sm"><b>{when(b.time)}</b> · {size(b.size)} on {b.storage}{b.protected && " · protected"}{b.verified && ` · verify ${b.verified}`}</p>)}
        </section>
      </div>
    </div>
  );
}
