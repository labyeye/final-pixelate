// Hosting plans end to end, on a throwaway database only.
// Run: MONGODB_URI=mongodb://127.0.0.1:27099/crm npx tsx scripts/check-hosting.ts
import assert from "node:assert";
import jwt from "jsonwebtoken";

const uri = process.env.MONGODB_URI ?? "";
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(uri)) throw new Error("Point MONGODB_URI at a local test database");
process.env.MONGODB_DB = "check_hosting";
process.env.JWT_SECRET = "test";
delete process.env.PROXMOX_URL;

(async () => {
  const { getDb } = await import("../src/lib/mongodb");
  const { runHosting } = await import("../src/lib/hosting");
  const { NO_SERVER_ID, addMonths, todayIST } = await import("../src/lib/vps-plan");
  const route: any = await import("../src/app/api/infrastructure/route");
  const api = route.PUT ? route : route.default;
  const db = await getDb();
  await db.dropDatabase();
  const clientId = String((await db.collection("clients").insertOne({ name: "Test School" })).insertedId);
  const token = jwt.sign({ id: "a", role: "admin" }, "test");
  const call = async (method: string, body?: any) => {
    const res = await api[method](new Request("http://x/api/infrastructure", { method, headers: { authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) }));
    return { status: res.status, ...(await res.json()) };
  };
  const today = todayIST();
  const form = { vmid: 0, was: 0, vmName: "School website", clientId, clientName: "Test School", plan: "Basic", price: 1000, cycle: "monthly", renewsOn: today, startedOn: "2026-01-05", website: "school.example" };

  // two new plans at the same moment get their own ids, with Proxmox not connected
  const [a, b] = await Promise.all([call("PUT", form), call("PUT", { ...form, plan: "Email", renewsOn: addMonths(today, 1) })]);
  assert.deepEqual([a.vmid, b.vmid].sort(), [NO_SERVER_ID, NO_SERVER_ID + 1]);
  const get = async (id: number) => (await call("GET")).plans.find((p: any) => p.vmid === id);
  assert.equal((await get(a.vmid)).website, "school.example");

  // automatic invoice works without a server, once
  assert.equal((await call("PUT", { ...form, vmid: a.vmid, autoInvoice: true })).vmid, a.vmid);
  assert.equal((await runHosting()).made.length, 1);
  assert.equal((await runHosting()).made.length, 0);
  const billed = await get(a.vmid);
  assert.deepEqual([billed.bills.length, billed.bills[0].total, billed.bills[0].paid, billed.bills[0].status, billed.renewsOn], [1, 1180, 0, "DUE", addMonths(today, 1)]);

  // linking it to a VM keeps the invoices; a VM that has a plan is refused and nothing is lost
  const next = { ...form, renewsOn: billed.renewsOn };
  assert.equal((await call("PUT", { ...next, vmid: 101, vmName: "vm-school", was: a.vmid })).vmid, 101);
  assert.deepEqual([(await get(101)).bills.length, await get(a.vmid)], [1, undefined]);
  assert.equal((await call("PUT", { ...next, vmid: 101, was: b.vmid })).status, 409);
  assert.equal((await get(b.vmid)).plan, "Email");
  assert.equal((await call("PUT", { ...next, vmid: 102, was: 101 })).status, 400);
  assert.equal((await call("PUT", { ...next, vmid: a.vmid })).status, 404);

  // a plan on a VM is never billed while Proxmox cannot be read
  await db.collection("vps_subscriptions").updateOne({ _id: 101 as any }, { $set: { renewsOn: today, bills: [], autoInvoice: true } });
  assert.equal((await runHosting()).made.length, 0);

  await db.dropDatabase();
  console.log("PASS check-hosting");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
