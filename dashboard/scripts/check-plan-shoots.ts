// Run against an empty local MongoDB: MONGODB_URI=mongodb://127.0.0.1:27099/crm npx tsx scripts/check-plan-shoots.ts
// Drops its own database. Sends nothing.
import assert from "node:assert";
import { ObjectId } from "mongodb";
import jwt from "jsonwebtoken";
import { addMonths, monthlyError, planMonths, suggestMonthly } from "../src/lib/plan-usage";
import { jewelleryPlan } from "../src/lib/social-plan";

if (process.env.MONGODB_URI !== "mongodb://127.0.0.1:27099/crm") throw new Error("Only runs on the local test database");
delete process.env.MONGODB_DB;
delete process.env.MONGO_DB;
delete process.env.META_ACCESS_TOKEN;
process.env.JWT_SECRET = "test-secret";

assert.equal(addMonths("2027-01-31", 1), "2027-02-28");
assert.equal(addMonths("2027-01-31", 2), "2027-03-31");
assert.equal(addMonths("2026-12-15", 1), "2027-01-15");
assert.deepEqual(suggestMonthly(jewelleryPlan().deliverables), { shoots: 1, reels: 12 });
assert.ok(monthlyError({ shoots: 1, reels: 1, start: "2027-02-31", months: 1 }) && monthlyError({ shoots: 1.5, reels: 1, start: "2027-02-01", months: 1 }) && monthlyError(null));
assert.equal(planMonths({ shoots: 2, reels: 0, start: "2027-01-10", months: 2 }, [{ planUse: "included", schedule: [{ date: "2027-02-09" }, { date: "2027-02-09" }, { date: "2027-02-10" }] }]).map((m) => m.shootsUsed).join(), "1,1");

(async () => {
  const { getDb } = await import("../src/lib/mongodb");
  const { POST } = await import("../src/app/api/bookings/route");
  const { PATCH } = await import("../src/app/api/bookings/[id]/route");
  const invoiceRoute = await import("../src/app/api/bookings/[id]/invoice/route");
  const plansRoute = await import("../src/app/api/social-plans/[id]/route");
  const mine = await import("../src/app/api/my/shoots/route");
  const db = await getDb();
  assert.equal(db.databaseName, "crm");
  await db.dropDatabase();

  const [admin, client, other, plan] = [new ObjectId(), new ObjectId(), new ObjectId(), new ObjectId()];
  await db.collection<any>("users").insertOne({ _id: admin, name: "Admin", role: "admin" });
  await db.collection("clients").insertMany([{ _id: client, name: "Sharma" }, { _id: other, name: "Gupta" }]);
  await db.collection("social_plans").insertOne({ _id: plan, planId: "SMP-1", title: "Growth", clientId: String(client), status: "APPROVED", deliverables: [], createdAt: new Date() });
  const req = (role: string, extra: object, method = "GET", body?: object) =>
    new Request("http://x/api/my/shoots", { method, headers: { Authorization: `Bearer ${jwt.sign({ id: String(admin), role, ...extra }, "test-secret")}`, "Content-Type": "application/json" }, ...(body && { body: JSON.stringify(body) }) });
  const ctx = (id: any) => ({ params: Promise.resolve({ id: String(id) }) });
  const read = async (r: Response) => ({ status: r.status, json: await r.json() });
  const day = (n: number) => new Date(Date.now() + 5.5 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
  const book = async (date: string, extra: object = {}) =>
    read(await POST(req("admin", {}, "POST", {
      clientId: String(client), title: "Reels day", planId: String(plan), notes: "secret note",
      schedule: [{ date, startTime: "10:00", endTime: "12:00", venueName: "Store", teamMemberIds: [], inventoryItems: [] }], items: [{ name: "Shoot", quantity: 1, rate: 5000 }], ...extra,
    })));

  assert.equal((await book(day(1))).status, 400, "no monthly numbers yet");
  const monthly = { shoots: 1, reels: 12, start: day(-3), months: 2 };
  assert.equal((await read(await plansRoute.PUT(req("admin", {}, "PUT", { monthly: { ...monthly, months: 0 } }) as any, ctx(plan)))).status, 400);
  assert.equal((await read(await plansRoute.PUT(req("admin", {}, "PUT", { monthly }) as any, ctx(plan)))).status, 200);

  // two at the same moment: only one gets the single shoot, free and without an invoice
  const both = await Promise.all([book(day(1)), book(day(2))]);
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 409]);
  const first = both.find((r) => r.status === 201)!.json;
  assert.deepEqual([first.totalAmount, first.invoiceStatus], [0, "not_needed"]);
  assert.equal(await db.collection("invoices").countDocuments(), 0);
  assert.equal((await read(await invoiceRoute.POST(req("admin", {}, "POST"), ctx(first._id)))).status, 409);

  // extra shoot is billed and does not use the plan; next plan month has its own shoot; outside the plan is refused
  const extra = await book(day(3), { planUse: "extra" });
  assert.deepEqual([extra.status, extra.json.totalAmount], [201, 5000]);
  assert.equal(await db.collection("invoices").countDocuments(), 1);
  assert.equal((await book(addMonths(day(-3), 1))).status, 201);
  assert.equal((await book(day(-10))).status, 409);
  assert.equal((await book(day(4), { clientId: String(other) })).status, 400, "another client's plan");

  // the client sees own days and use, and nothing internal
  await PATCH(req("admin", {}, "PATCH", { status: "completed", reelsDone: 7 }), ctx(first._id));
  const seen = await read(await mine.GET(req("client", { clientId: String(client) }) as any));
  assert.equal(seen.json.shoots.length, 3);
  assert.deepEqual([seen.json.plans[0].months[0].shootsUsed, seen.json.plans[0].months[0].reelsDone], [1, 7]);
  assert.ok(!/secret note|totalAmount|costs|5000/.test(JSON.stringify(seen.json)));
  assert.equal((await read(await mine.GET(req("client", { clientId: String(other) }) as any))).json.shoots.length, 0);
  assert.equal((await read(await mine.GET(req("client", {}) as any))).json.shoots.length, 0);
  assert.equal((await mine.GET(req("admin", {}) as any)).status, 403);

  // a second shoot on a day already used takes nothing more from the plan
  const again = await book(first.schedule[0].date);
  assert.equal(again.status, 201);

  // rent and outside people become pending expenses, "other" does not; editing updates the same expense
  const costs = [{ kind: "rent", label: "FX3", vendor: "Raj Rentals", amount: 2000 }, { kind: "person", label: "Mohan", phone: "9", amount: 1500 }, { kind: "other", label: "Tea", amount: 50 }];
  const withCosts = (await book(day(6), { planUse: "extra", costs })).json;
  const expenses = () => db.collection("expenses").find({}).sort({ amount: -1 }).toArray();
  assert.equal(withCosts.expensesSaved, true);
  assert.deepEqual((await expenses()).map((e) => [e.vendor, e.category, e.amount, e.status, e.date]), [["Raj Rentals", "equipment", 2000, "pending", day(6)], ["Mohan", "freelancer", 1500, "pending", day(6)]]);
  const save = (rows: any[]) => PATCH(req("admin", {}, "PATCH", { costs: rows }), ctx(withCosts._id)).then(read);
  const [rent, person, tea] = withCosts.costs;
  assert.equal((await save([{ ...rent, amount: 2500 }, person, tea])).status, 200);
  assert.deepEqual((await expenses()).map((e) => e.amount), [2500, 1500]);

  // paid: locked in the booking; unpaid: goes with the line; cancelling keeps only what was paid
  await db.collection("expenses").updateOne({ sourceCostId: rent.id }, { $set: { status: "paid" } });
  assert.equal((await save([person, tea])).status, 409);
  assert.equal((await save([{ ...rent, amount: 1 }, person])).status, 409);
  assert.equal((await save([{ ...rent, amount: 2500 }, { kind: "person", label: "Sita", amount: 900 }])).status, 200);
  assert.deepEqual((await expenses()).map((e) => e.vendor), ["Raj Rentals", "Sita"]);
  await PATCH(req("admin", {}, "PATCH", { status: "cancelled" }), ctx(withCosts._id));
  assert.deepEqual((await expenses()).map((e) => [e.vendor, e.status]), [["Raj Rentals", "paid"]]);

  // cancelling one of two shoots on a day keeps the day used; cancelling both gives it back
  await PATCH(req("admin", {}, "PATCH", { status: "cancelled" }), ctx(again.json._id));
  assert.equal((await book(day(5))).status, 409);
  await PATCH(req("admin", {}, "PATCH", { status: "cancelled" }), ctx(first._id));
  assert.equal((await book(day(5))).status, 201);

  await db.dropDatabase();
  console.log("plan shoot checks passed");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
