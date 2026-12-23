// Run: npx tsx scripts/check-proxmox.ts          (pure helpers only)
//      npx tsx scripts/check-proxmox.ts --live   (also reads the real host using .env)
import assert from "node:assert";
import { config } from "dotenv";
import { loadInfra, parseDisks, sumFilesystems } from "../src/lib/proxmox";
import { monthly, planSchema, planState } from "../src/lib/vps-plan";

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
console.log("proxmox checks passed");

if (process.argv.includes("--live")) {
  config({ path: [".env.local", ".env"] });
  loadInfra().then((d) => {
    console.table(d.guests.map((g) => ({ id: g.vmid, name: g.name, status: g.status, diskGB: g.diskTotal / G, usedGB: g.diskUsed === null ? g.diskNote : +(g.diskUsed / G).toFixed(1), backups: g.backups?.length ?? "unknown", inJob: g.inBackupJob })));
    console.table(d.storages.map((s) => ({ name: s.name, usedGB: Math.round(s.used / G), totalGB: Math.round(s.total / G) })));
    console.log("warnings:", d.warnings);
  }).catch((e) => { console.error("live check failed:", e.message); process.exit(1); });
}
