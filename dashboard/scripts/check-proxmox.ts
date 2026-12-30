// Run: npx tsx scripts/check-proxmox.ts          (pure helpers only)
//      npx tsx scripts/check-proxmox.ts --live   (also reads the real host using .env)
import assert from "node:assert";
import { config } from "dotenv";
import { loadInfra, parseDisks, sumFilesystems, sumTransfer } from "../src/lib/proxmox";
import { addMonths, monthly, payState, planSchema, planState, planUsage } from "../src/lib/vps-plan";

const G = 1024 ** 3;
const disks = parseDisks({ scsi0: "kts-data:vm-1-disk-0,size=32G", scsi1: "kts-data:vm-1-disk-1,backup=0,size=1T", ide2: "local:iso/u.iso,media=cdrom,size=3G", unused0: "kts-data:old", scsihw: "virtio-scsi-pci", rootfs: "a:b,size=512M", mp0: "a:c,mp=/x,size=1G" });
assert.deepEqual(disks.map((d) => [d.key, d.size, d.backedUp]), [["scsi0", 32 * G, true], ["scsi1", 1024 * G, false], ["rootfs", G / 2, true], ["mp0", G, false]]);

assert.deepEqual(sumFilesystems([{ name: "sda1", type: "ext4", "used-bytes": 5, "total-bytes": 10 }, { name: "sda1", type: "ext4", "used-bytes": 5, "total-bytes": 10 }, { name: "loop0", type: "squashfs", "used-bytes": 9, "total-bytes": 9 }]), { used: 5, total: 10 });
assert.equal(sumFilesystems([]), null);

assert.equal(planState("2026-12-23", "2026-12-24").key, "overdue");
assert.equal(planState("2026-12-24", "2026-12-24").label, "Due today");
assert.equal(planState("2026-12-31", "2026-12-24").key, "due");
assert.equal(planState("2027-01-01", "2026-12-24").key, "active");
assert.equal(monthly({ price: 12000, cycle: "yearly" }), 1000);
assert.ok(!planSchema.safeParse({ vmid: 1, vmName: "a", clientId: "", clientName: "c", plan: "p", price: -1, cycle: "monthly", renewsOn: "2026-12-24" }).success);

// 10 B/s for 100 s before the month started and 50 s after it
assert.equal(sumTransfer([{ time: 0 }, { time: 150, netin: 4, netout: 6 }], 100), 500);
assert.equal(sumTransfer([{ time: 0 }, { time: 50, netin: 9 }], 100), 0);
assert.deepEqual([addMonths("2027-01-31", 1), addMonths("2026-12-31", 12), addMonths("2026-11-15", 3)], ["2027-02-28", "2027-12-31", "2027-02-15"]);
const bill = (status: string, due: string) => ({ from: due, to: "2027-02-01", due, price: 1, status });
const pay = (renewsOn: string, ...bills: any[]) => payState({ renewsOn, bills }, "2027-01-10").key;
assert.deepEqual([pay("2027-02-01"), pay("2027-02-01", bill("PAID", "2027-01-01")), pay("2027-02-01", bill("DUE", "2027-01-01")), pay("2027-02-01", bill("PARTIAL", "2027-01-15")), pay("2027-01-01")], ["active", "active", "overdue", "due", "overdue"]);
const use = (diskUsed: number | null, netMonth: number | null, diskGB = 10, transferGB = 100) => planUsage({ diskGB, transferGB, vcpu: 2, ramGB: 4 }, { diskUsed, netMonth, cores: 2, maxmem: 4 * G }).state.key;
assert.deepEqual([use(G, G), use(8 * G, G), use(G, 100 * G), use(null, G), use(null, 200 * G), use(null, null, 0, 0)], ["ok", "near", "over", "unknown", "over", "none"]);
assert.equal(planUsage({ diskGB: 0, transferGB: 0, vcpu: 1, ramGB: 2 }, { diskUsed: 0, netMonth: 0, cores: 2, maxmem: 4 * G }).extra.length, 2);
console.log("proxmox checks passed");

if (process.argv.includes("--live")) {
  config({ path: [".env.local", ".env"] });
  loadInfra().then((d) => {
    console.table(d.guests.map((g) => ({ id: g.vmid, name: g.name, status: g.status, diskGB: g.diskTotal / G, usedGB: g.diskUsed === null ? g.diskNote : +(g.diskUsed / G).toFixed(1), backups: g.backups?.length ?? "unknown", inJob: g.inBackupJob })));
    console.table(d.storages.map((s) => ({ name: s.name, usedGB: Math.round(s.used / G), totalGB: Math.round(s.total / G) })));
    console.log("warnings:", d.warnings);
  }).catch((e) => { console.error("live check failed:", e.message); process.exit(1); });
}
