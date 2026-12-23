// Read-only view of the Proxmox host. Only ever sends GET requests.
// Env: PROXMOX_URL (https://ip:8006), PROXMOX_TOKEN (user@realm!name=uuid),
//      PROXMOX_CA_FILE (copy of /etc/pve/pve-root-ca.pem, because Proxmox signs its own certificate).
import https from "node:https";
import { readFileSync } from "node:fs";

export type Disk = { key: string; storage: string; size: number; backedUp: boolean };
export type Backup = { vmid: number; time: number; size: number; storage: string; protected: boolean; verified: string | null };
export type Guest = {
  vmid: number; name: string; type: "qemu" | "lxc"; node: string; status: string; uptime: number;
  cpu: number; cores: number; mem: number; maxmem: number; netin: number; netout: number;
  disks: Disk[]; diskTotal: number;
  /** null = not known (guest agent missing or VM is off), never "0 used" */
  diskUsed: number | null; diskFsTotal: number | null; diskNote: string;
  ips: string[]; onboot: boolean; inBackupJob: boolean | null; backups: Backup[] | null;
};
export type Infra = Awaited<ReturnType<typeof fetchInfra>>;

function get(path: string, timeout = 8000): Promise<any> {
  const { PROXMOX_URL, PROXMOX_TOKEN, PROXMOX_CA_FILE } = process.env;
  if (!PROXMOX_URL || !PROXMOX_TOKEN) throw new Error("Proxmox is not connected yet: set PROXMOX_URL and PROXMOX_TOKEN on the dashboard server");
  const ca = PROXMOX_CA_FILE ? readFileSync(PROXMOX_CA_FILE) : undefined;
  return new Promise((resolve, reject) => {
    const req = https.get(new URL(`/api2/json${path}`, PROXMOX_URL), { ca, headers: { Authorization: `PVEAPIToken=${PROXMOX_TOKEN}` } }, (res) => {
      const parts: Buffer[] = [];
      res.on("data", (c) => parts.push(c));
      res.on("error", reject);
      res.on("end", () => {
        if (res.statusCode !== 200) return reject(new Error(`${res.statusCode} ${res.statusMessage || ""}`.trim()));
        try { resolve(JSON.parse(Buffer.concat(parts).toString()).data); } catch { reject(new Error("Unreadable reply from Proxmox")); }
      });
    });
    // whole-request deadline; the socket "timeout" option only covers idle time
    const timer = setTimeout(() => req.destroy(new Error("Proxmox did not answer in time")), timeout);
    req.on("close", () => clearTimeout(timer));
    req.on("error", reject);
  });
}

const UNIT: Record<string, number> = { "": 1, K: 1024, M: 1024 ** 2, G: 1024 ** 3, T: 1024 ** 4 };

/** "scsi0": "kts-data:vm-100-disk-0,size=32G" -> one entry per real disk (CD drives and detached disks skipped). */
export function parseDisks(config: Record<string, unknown>): Disk[] {
  return Object.entries(config).flatMap(([key, raw]) => {
    if (!/^((scsi|virtio|sata|ide|mp)\d+|rootfs)$/.test(key)) return [];
    const [volume, ...rest] = String(raw).split(",");
    const opt = Object.fromEntries(rest.map((o) => o.split("=")));
    if (opt.media === "cdrom" || volume === "none") return [];
    const m = /^([\d.]+)([KMGT]?)$/.exec(opt.size ?? "");
    // VM disks are backed up unless backup=0; container mount points only when backup=1
    const backedUp = key.startsWith("mp") ? opt.backup === "1" : opt.backup !== "0";
    return [{ key, storage: volume.split(":")[0], size: m ? Number(m[1]) * UNIT[m[2]] : 0, backedUp }];
  });
}

/** Guest-agent filesystem list -> bytes used, each device counted once (snap images and bind mounts skipped). */
export function sumFilesystems(list: any[]) {
  const seen = new Set<string>();
  let used = 0, total = 0;
  for (const fs of list) {
    if (!fs["total-bytes"] || /squashfs|iso9660|udf/i.test(fs.type ?? "") || seen.has(fs.name)) continue;
    seen.add(fs.name);
    used += fs["used-bytes"] ?? 0;
    total += fs["total-bytes"];
  }
  return total ? { used, total } : null;
}

async function fetchInfra() {
  const warnings: string[] = [];
  const soft = <T,>(label: string, p: Promise<T>): Promise<T | null> =>
    p.catch((e) => { warnings.push(`${label}: ${e.message}`); return null; });

  // The first call must work; everything after it may fail on its own without hiding the rest.
  const resources: any[] = await get("/cluster/resources");
  const [jobs, uncovered, perms] = await Promise.all([
    soft("Backup schedule", get("/cluster/backup")),
    soft("Backup coverage", get("/cluster/backup-info/not-backed-up")),
    soft("Token permissions", get("/access/permissions")),
  ]);

  // Proxmox silently hides backups the token may not see, so check the permission instead of showing a false "no backup".
  const has = (prefix: string, priv: string) => Object.entries(perms ?? {}).some(([p, v]: any) => (p === "/" || p.startsWith(prefix)) && v[priv] !== undefined);
  const mayListBackups = has("/storage", "Datastore.Allocate") || (has("/storage", "Datastore.AllocateSpace") && has("/vms", "VM.Backup"));
  if (perms && !mayListBackups) warnings.push("Backups are hidden: the token needs VM.Backup and Datastore.AllocateSpace");

  const nodes = await Promise.all(
    resources.filter((r) => r.type === "node").map(async (r) => {
      const n = `/nodes/${encodeURIComponent(r.node)}`;
      const up = r.status === "online";
      const [status, sub, disks, pools] = up
        ? await Promise.all([
            soft(`${r.node} status`, get(`${n}/status`)),
            soft(`${r.node} subscription`, get(`${n}/subscription`)),
            soft(`${r.node} disks`, get(`${n}/disks/list`, 20000)),
            soft(`${r.node} ZFS`, get(`${n}/disks/zfs`)),
          ])
        : [null, null, null, null];
      return {
        name: r.node as string, online: up, uptime: r.uptime ?? 0,
        cpu: r.cpu ?? 0, cores: r.maxcpu ?? 0, mem: r.mem ?? 0, maxmem: r.maxmem ?? 0,
        rootUsed: status?.rootfs?.used ?? 0, rootTotal: status?.rootfs?.total ?? 0,
        cpuModel: (status?.cpuinfo?.model ?? "") as string, version: (status?.pveversion ?? "") as string,
        load: (status?.loadavg ?? []) as string[],
        subscription: sub && { status: sub.status as string, plan: (sub.productname ?? "") as string, due: (sub.nextduedate ?? "") as string },
        disks: ((disks ?? []) as any[]).map((d) => ({ dev: d.devpath, model: d.model ?? "", size: Number(d.size) || 0, health: d.health ?? "UNKNOWN", wearout: typeof d.wearout === "number" ? d.wearout : null })),
        pools: ((pools ?? []) as any[]).map((p) => ({ name: p.name, health: p.health, size: p.size, used: p.alloc })),
      };
    }),
  );

  // A shared storage is listed once per node; keep one.
  const seen = new Set<string>();
  const storages = resources.filter((r) => {
    if (r.type !== "storage") return false;
    const id = r.shared ? r.storage : `${r.node}/${r.storage}`;
    return !seen.has(id) && !!seen.add(id);
  }).map((s) => ({ name: s.storage as string, node: s.node as string, type: (s.plugintype ?? "") as string, content: (s.content ?? "") as string, online: s.status === "available", used: s.disk ?? 0, total: s.maxdisk ?? 0 }));

  let backups: Backup[] | null = perms && mayListBackups ? [] : null;
  if (backups) {
    const lists = await Promise.all(
      storages.filter((s) => s.online && s.content.split(",").includes("backup"))
        .map((s) => soft(`Backups on ${s.name}`, get(`/nodes/${encodeURIComponent(s.node)}/storage/${encodeURIComponent(s.name)}/content?content=backup`, 20000))
          .then((l) => l && l.map((b: any): Backup => ({ vmid: Number(b.vmid), time: (b.ctime ?? 0) * 1000, size: b.size ?? 0, storage: s.name, protected: !!b.protected, verified: b.verification?.state ?? null })))),
    );
    // One unreadable storage makes every count wrong, so report "unknown" rather than too few.
    backups = lists.some((l) => l === null) ? null : lists.flat().sort((a, b) => b.time - a.time);
  }

  const notCovered = uncovered && new Set((uncovered as any[]).map((g) => Number(g.vmid)));
  const guests: Guest[] = await Promise.all(
    resources.filter((r) => (r.type === "qemu" || r.type === "lxc") && !r.template).map(async (r) => {
      const base = `/nodes/${encodeURIComponent(r.node)}/${r.type}/${r.vmid}`;
      const config = (await soft(`${r.name ?? r.vmid} config`, get(`${base}/config`))) ?? {};
      const disks = parseDisks(config);
      const running = r.status === "running";
      let fs: { used: number; total: number } | null = null, note = "", ips: string[] = [];

      if (!running) note = "VM is off";
      else if (r.type === "lxc") {
        fs = { used: r.disk ?? 0, total: r.maxdisk ?? 0 };
        const list = await get(`${base}/interfaces`).catch(() => []);
        ips = (list ?? []).filter((i: any) => i.name !== "lo" && i.inet).map((i: any) => i.inet.split("/")[0]);
      } else if (!/(^|,)(enabled=)?1(,|$)/.test(String(config.agent ?? ""))) note = "Guest agent is off";
      else {
        const [f, net] = await Promise.all([
          get(`${base}/agent/get-fsinfo`).catch((e) => { note = /^403/.test(e.message) ? "Token may not read the agent" : "Guest agent not answering"; return null; }),
          get(`${base}/agent/network-get-interfaces`).catch(() => null),
        ]);
        if (f) { fs = sumFilesystems(f.result ?? []); if (!fs) note = "Agent sent no disk data"; }
        ips = (net?.result ?? []).filter((i: any) => !/^(lo|docker|br-|veth)/.test(i.name)).flatMap((i: any) => (i["ip-addresses"] ?? []).filter((a: any) => a["ip-address-type"] === "ipv4").map((a: any) => a["ip-address"]));
      }
      return {
        vmid: r.vmid, name: r.name ?? String(r.vmid), type: r.type, node: r.node, status: r.status, uptime: r.uptime ?? 0,
        cpu: r.cpu ?? 0, cores: r.maxcpu ?? 0, mem: r.mem ?? 0, maxmem: r.maxmem ?? 0, netin: r.netin ?? 0, netout: r.netout ?? 0,
        disks, diskTotal: disks.reduce((t, d) => t + d.size, 0),
        diskUsed: fs?.used ?? null, diskFsTotal: fs?.total ?? null, diskNote: note,
        ips, onboot: !!Number(config.onboot ?? 0),
        inBackupJob: notCovered ? !notCovered.has(r.vmid) : null,
        backups: backups && backups.filter((b) => b.vmid === r.vmid),
      };
    }),
  );

  return {
    at: Date.now(), warnings, nodes, storages,
    guests: guests.sort((a, b) => a.vmid - b.vmid),
    jobs: !jobs ? null : (jobs as any[]).map((j) => ({
      id: j.id as string, enabled: j.enabled === undefined || !!Number(j.enabled), schedule: (j.schedule ?? "") as string,
      storage: (j.storage ?? "") as string, vms: j.all ? `All${j.exclude ? ` except ${j.exclude}` : ""}` : String(j.vmid ?? (j.pool ? `Pool ${j.pool}` : "")),
      keep: String(j["prune-backups"] ? (typeof j["prune-backups"] === "object" ? Object.entries(j["prune-backups"]).map(([k, v]) => `${k}=${v}`).join(", ") : j["prune-backups"]) : ""),
      next: j["next-run"] ? j["next-run"] * 1000 : null,
    })),
  };
}

// Several admins (or an impatient refresh) share one sweep of the host.
let cached: { at: number; p: Promise<Infra> } | null = null;
export function loadInfra(): Promise<Infra> {
  if (!cached || Date.now() - cached.at > 15_000) {
    const entry = { at: Date.now(), p: fetchInfra() };
    cached = entry;
    entry.p.catch(() => { if (cached === entry) cached = null; });
  }
  return cached.p;
}
