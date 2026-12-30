// Run against an empty local MongoDB: MONGODB_URI=mongodb://127.0.0.1:27099/crm npx tsx scripts/check-shoot-team.ts
// Drops its own database. Sends nothing: the WhatsApp call is replaced.
import assert from "node:assert";
import { ObjectId } from "mongodb";
import jwt from "jsonwebtoken";

if (process.env.MONGODB_URI !== "mongodb://127.0.0.1:27099/crm") throw new Error("Only runs on the local test database");
delete process.env.MONGODB_DB;
delete process.env.MONGO_DB;
Object.assign(process.env, { META_ACCESS_TOKEN: "t", WHATSAPP_PHONE_NUMBER_ID: "1", JWT_SECRET: "test-secret" });

type Sent = { to: string; name: string; vars: string[] };
let sent: Sent[] = [];
let down = false;
globalThis.fetch = (async (_url: any, init: any) => {
  const b = JSON.parse(init.body);
  if (down) return new Response("{}", { status: 400 });
  sent.push({ to: b.to, name: b.template.name, vars: b.template.components[0].parameters.map((p: any) => p.text) });
  return new Response(JSON.stringify({ messages: [{ id: `w${Math.random()}` }] }));
}) as any;
const take = () => { const s = sent.map((m) => `${m.name}:${m.to}`).sort(); sent = []; return s; };

(async () => {
  const { getDb } = await import("../src/lib/mongodb");
  const { dueReminders } = await import("../src/lib/reminders");
  const { POST } = await import("../src/app/api/bookings/route");
  const { PATCH } = await import("../src/app/api/bookings/[id]/route");
  const db = await getDb();
  assert.equal(db.databaseName, "crm");
  await db.dropDatabase();

  const [admin, asha, ravi, nophone] = [new ObjectId(), new ObjectId(), new ObjectId(), new ObjectId()];
  const client = new ObjectId();
  await db.collection<any>("users").insertMany([
    { _id: admin, name: "Admin", role: "admin" },
    { _id: asha, name: "Asha", jobRole: "Photographer", phone: "9000000001" },
    { _id: ravi, name: "Ravi", jobRole: "Editor", mobile: "9000000002" },
    { _id: nophone, name: "Neha", jobRole: "Editor" },
  ]);
  await db.collection("clients").insertOne({ _id: client, name: "Sharma", phone: "9111111111" });
  const headers = { Authorization: `Bearer ${jwt.sign({ id: String(admin), role: "admin" }, "test-secret")}`, "Content-Type": "application/json" };
  const day = (n: number) => new Date(Date.now() + 5.5 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
  const slot = (n: number, team: ObjectId[], extra: object = {}) => ({ date: day(n), startTime: "10:00", endTime: "12:00", teamMemberIds: team.map(String), inventoryItems: [], ...extra });
  const book = async (schedule: object[], extra: object = {}) => {
    const res = await POST(new Request("http://x/", { method: "POST", headers, body: JSON.stringify({ clientId: String(client), title: "Big day", schedule, items: [{ name: "Shoot", quantity: 1, rate: 0 }], isDemo: true, ...extra }) }));
    const json = await res.json();
    assert.equal(res.status, 201, JSON.stringify(json));
    return json;
  };
  const patch = async (id: string, body: object) => {
    const res = await PATCH(new Request("http://x/", { method: "PATCH", headers, body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });
    return { status: res.status, json: await res.json() };
  };

  // pending: nobody is messaged, not even when the team changes or it is cancelled
  const draft = await book([slot(5, [asha])]);
  await patch(draft._id, { team: [[String(ravi)]] });
  await patch(draft._id, { status: "cancelled" });
  assert.deepEqual(take(), []);

  // event booking, confirmed: one message per slot, with the right details; no phone is reported, not hidden
  const b = await book([slot(1, [asha], { functionName: "Haldi", venueName: "Hotel" }), slot(3, [asha, nophone])], { shootType: "event", eventType: "Wedding" });
  assert.deepEqual([b.shootType, b.eventType], ["event", "Wedding"]);
  assert.deepEqual(take(), []);
  const confirmed = (await patch(b._id, { status: "confirmed" })).json;
  assert.deepEqual(confirmed.teamNotice, { sent: ["Asha"], failed: ["Neha (no phone number saved)"] });
  const haldi = sent.find((m) => m.vars[1].includes("Haldi"))!;
  assert.deepEqual([haldi.vars[0], haldi.vars[1], haldi.vars[2], haldi.vars[4], haldi.vars[5], haldi.vars[6]], ["Asha", "Big day, Haldi", "Event shoot: Wedding", "Hotel", "Sharma", "9111111111"]);
  assert.equal(take().filter((m) => m.startsWith("shoot_assigned")).length, 2);

  // saving the same team again repeats nothing
  const team = [[String(asha)], [String(asha), String(nophone)]];
  assert.deepEqual((await patch(b._id, { team })).json.teamNotice.sent, []);
  assert.deepEqual(take(), []);

  // going back to pending and confirming again repeats nothing, and tomorrow's reminder is held back because she was told today
  await patch(b._id, { status: "pending" });
  await patch(b._id, { status: "confirmed" });
  assert.ok(!take().some((m) => m.startsWith("shoot_assigned")));
  const noon = new Date(`${day(0)}T12:00:00+05:30`);
  const forAsha = async () => (await dueReminders(noon)).filter((r) => r.key.includes(String(asha)));
  assert.equal((await forAsha()).length, 0);
  await db.collection("bookings").updateOne({ _id: new ObjectId(b._id) }, { $set: { [`teamTold.s0_${asha}`]: new Date(noon.getTime() - 2 * 864e5) } });
  assert.equal((await forAsha()).length, 1);

  // swap Asha for Ravi on slot 1 while WhatsApp is down: saved, reported, and sent on the next save
  const swapped = [[String(ravi)], [String(asha)]];
  down = true;
  const failed = (await patch(b._id, { team: swapped })).json;
  assert.deepEqual([failed.schedule[0].teamMembers[0].name, failed.teamNotice.failed.sort()], ["Ravi", ["Asha", "Ravi"]]);
  down = false;
  await patch(b._id, { team: swapped });
  assert.deepEqual(take(), ["shoot_assigned_team:919000000002", "shoot_unassigned_team:919000000001"]);

  // busy person, wrong number of slots
  const other = await book([slot(1, [])]);
  assert.deepEqual([other.shootType, other.eventType], ["social", ""]);
  assert.equal((await patch(other._id, { team: [[String(ravi)]] })).status, 409);
  assert.equal((await patch(other._id, { team: [] })).status, 400);
  assert.deepEqual(take(), []);

  // cancelling tells everyone who had been told, once; the team is then closed
  await patch(b._id, { status: "cancelled" });
  assert.deepEqual(take(), ["shoot_unassigned_team:919000000001", "shoot_unassigned_team:919000000002"]);
  await patch(b._id, { status: "cancelled" });
  assert.deepEqual(take(), []);
  assert.equal((await patch(b._id, { team: swapped })).status, 409);

  // a shoot that is already over messages nobody
  const past = await book([slot(-1, [ravi])]);
  await patch(past._id, { status: "confirmed" });
  assert.deepEqual(take().filter((m) => m.includes("_team:")), []); // the client still gets the demo confirmation

  await db.dropDatabase();
  console.log("shoot team checks passed");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
