// Run against an empty local MongoDB: MONGODB_URI=mongodb://127.0.0.1:27099/crm npx tsx scripts/check-inactive-clients.ts
// Uses and drops its own databases. Sends nothing: the WhatsApp call is replaced.
import assert from "node:assert";
import { MongoClient, ObjectId } from "mongodb";

const base = "mongodb://127.0.0.1:27099";
if (process.env.MONGODB_URI !== `${base}/crm`) throw new Error("Only runs on the local test database");
delete process.env.MONGODB_DB;
delete process.env.MONGO_DB;
process.env.NESTHR_MONGO_URI = `${base}/t_hr`;
process.env.NESTGYM_MONGO_URI = `${base}/t_gym`;
delete process.env.NESTLEADS_MONGO_URI;

const MONDAY = new Date(); // the last Monday before today, 10:30 AM in India
MONDAY.setUTCHours(5, 0, 0, 0);
do MONDAY.setUTCDate(MONDAY.getUTCDate() - 1); while (MONDAY.getUTCDay() !== 1);
const ago = (days: number) => new Date(MONDAY.getTime() - days * 864e5);

(async () => {
  const { getSettings, saveSettings, listInactive, runInactive, templateProblem } = await import("../src/lib/inactive-clients");
  const { getDb } = await import("../src/lib/mongodb");
  const { createInvoice } = await import("../src/lib/services");
  const c = await new MongoClient(base).connect();
  const hr = c.db("t_hr");
  const gym = c.db("t_gym");
  const crm = await getDb();
  assert.equal(crm.databaseName, "crm");
  await Promise.all([hr, gym, crm].map((d) => d.dropDatabase()));

  const company = async (name: string, phone: string, login: number | null, extra: object = {}) => {
    const _id = new ObjectId();
    await hr.collection("companies").insertOne({ _id, name, phone, status: "active", createdAt: ago(60), ...extra });
    if (login !== null) await hr.collection("users").insertOne({ company: _id, lastLogin: ago(login) });
    return _id;
  };
  await company("Six days", "9000000001", 6);
  const seven = await company("Seven days", "9000000002", 7);
  await company("Never opened", "09000000003", null);
  await company("Too new", "9000000004", null, { createdAt: ago(2) });
  await company("Suspended", "9000000005", 40, { status: "inactive" });
  await company("Said stop", "9000000006", 40);
  const muted = await company("Muted", "9000000007", 40);
  await company("No phone", "", 40);
  await company("Twin A", "9000000008", 10);
  await company("Twin B", "9000000008", 20);
  await company("Owner old", "9000000001", 50);
  const screen = await company("Old login, opened yesterday", "9000000009", 40);
  await hr.collection("usageevents").insertOne({ platform: "app", type: "page", tenantId: String(screen), ts: ago(1) });
  const punch = await company("Old login, attendance", "9000000010", 40);
  const leave = await company("Only on leave", "9000000011", 40);
  for (const [owner, status] of [[punch, "present"], [leave, "on_leave"]] as const) {
    const employee = new ObjectId();
    await hr.collection("employees").insertOne({ _id: employee, company: owner, status: "active", createdAt: ago(50) });
    await hr.collection("attendances").insertOne({ employee, status, date: ago(1) });
  }
  const owner = new ObjectId();
  const gymId = new ObjectId();
  await gym.collection("tenants").insertOne({ _id: gymId, name: "Gym", phone: "", ownerUser: owner, status: "active", createdAt: ago(60) });
  await gym.collection("users").insertOne({ _id: owner, tenantId: gymId, phone: "9000000012", lastLogin: ago(12) });
  await crm.collection("whatsapp_messages").insertOne({ messageType: "received", phone: "919000000006", message: "Stop " });
  const t: any = { name: "m", status: "APPROVED", body: "Hi {{1}}, {{2}} unused for {{3}} days" };
  await crm.collection("whatsapp_templates").insertOne({ ...t });

  assert.equal(templateProblem(t), "");
  for (const bad of [null, { ...t, status: "PENDING" }, { ...t, body: "Hi" }, { ...t, body: "{{2}}" }, { ...t, body: "{{name}}" }, { ...t, body: "{{1}}{{2}}{{3}}{{4}}" }, { ...t, headerType: "IMAGE" }]) assert.ok(templateProblem(bad));

  const on = { enabled: true, days: 7, products: ["hrms", "leads", "gym"], template: "m", muted: [`hrms:${muted}`] };
  const { rows, errors } = await listInactive(crm, on, MONDAY);
  const skip = Object.fromEntries(rows.map((r) => [r.name, r.skip]));
  assert.deepEqual(skip, {
    "Seven days": "", "Never opened": "", "Said stop": "Replied STOP", Muted: "Turned off by you", "No phone": "No valid phone number",
    "Twin A": "", "Twin B": "Same number as another account", "Owner old": "Uses another account", "Only on leave": "", Gym: "",
  });
  assert.equal(errors.length, 1); // Nest Leads is not connected, the others still work

  const sent: any[] = [];
  const fake: any = async (p: any, text: string, template: string, vars: string[]) => { sent.push({ ...p, text, template, vars }); return p.name !== "Gym"; };
  assert.equal((await getSettings()).enabled, false);
  assert.deepEqual(await runInactive(MONDAY, fake), { sent: 0, failed: 0 }); // off by default
  await saveSettings(on);
  await runInactive(new Date(MONDAY.getTime() + 864e5), fake); // Tuesday
  await runInactive(new Date(MONDAY.getTime() - 2 * 36e5), fake); // Monday 8:30 AM
  assert.equal(sent.length, 0);
  const both = await Promise.all([runInactive(MONDAY, fake), runInactive(MONDAY, fake)]); // two runs at once
  assert.equal(both[0].sent + both[1].sent, 4);
  assert.equal(both[0].failed + both[1].failed, 1);
  assert.equal(sent.length, 5);
  const s = sent.find((x) => x.name === "Seven days");
  assert.deepEqual([s.phone, s.text, s.vars], ["919000000002", "Hi Seven days, Nest HR unused for 7 days", ["Nest HR", "7"]]);
  assert.equal(sent.find((x) => x.name === "Never opened").phone, "919000000003");
  await runInactive(new Date(MONDAY.getTime() + 36e5), fake); // an hour later
  assert.equal(sent.length, 5);
  await hr.collection("users").updateOne({ company: seven }, { $set: { lastLogin: new Date(MONDAY.getTime() + 864e5) } });
  await runInactive(new Date(MONDAY.getTime() + 7 * 864e5), fake); // next Monday: came back, so no message
  assert.ok(!sent.slice(5).some((x) => x.name === "Seven days"));
  assert.ok(sent.slice(5).some((x) => x.name === "Never opened"));

  // the chosen invoice date is kept
  const inv = await createInvoice({ amount: 1, createdAt: "2026-04-10T00:00:00.000Z" });
  const today = await createInvoice({ amount: 1, createdAt: "junk" });
  const saved = async (i: any) => (await crm.collection("invoices").findOne({ _id: i._id }))!.createdAt as Date;
  assert.equal((await saved(inv)).toISOString().slice(0, 10), "2026-04-10");
  assert.ok(Date.now() - +(await saved(today)) < 60000);

  await Promise.all([hr, gym, crm].map((d) => d.dropDatabase()));
  console.log("inactive client checks passed");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
