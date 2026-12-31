"use client";

import { useInfra, when } from "@/components/hosting/infra";
import { BAD, GOOD, GREY, Meter, Tag, size } from "@/components/hosting/ui";

export default function StoragePage() {
  const { data } = useInfra();
  return (
    <>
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
          <section className="space-y-3 border-2 border-black bg-white p-4">
            <h2 className="text-lg font-bold">Physical disks and ZFS</h2>
            {data.nodes.map((n) => (
              <div key={n.name} className="flex flex-wrap gap-2">
                <b className="w-full text-sm">{n.name}</b>
                {n.pools.map((p) => <Tag key={p.name} tone={p.health === "ONLINE" ? GOOD : BAD}>ZFS {p.name}: {p.health}, {size(p.used)} of {size(p.size)}</Tag>)}
                {n.disks.map((d) => <Tag key={d.dev} tone={/^(PASSED|OK)$/.test(d.health) ? GOOD : d.health === "UNKNOWN" ? GREY : BAD}>{d.model || d.dev} {size(d.size)}: {d.health}{d.wearout !== null ? `, ${d.wearout}% life left` : ""}</Tag>)}
              </div>
            ))}
          </section>
    </>
  );
}
