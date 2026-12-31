// npx tsx scripts/check-vps-pricing.ts
import assert from "node:assert";
import { DEFAULT_PRICING, couponError, isHostingInvoice, periodPrice, validity, pricingSchema } from "../src/lib/vps-plan";

assert(pricingSchema.safeParse(DEFAULT_PRICING).success);
const [launch, year] = DEFAULT_PRICING.coupons.map((c) => ({ ...c, active: true }));
const on = { plan: "Nano VPS", cycle: "monthly", clientId: "a", uses: 0, isNew: true, today: "2027-01-01" };
assert.equal(couponError(launch, on), "");
assert.match(couponError(launch, { ...on, cycle: "yearly" }), /on top/);
assert.equal(couponError(year, { ...on, cycle: "yearly" }), "");
assert.match(couponError(launch, { ...on, isNew: false }), /new customers/);
assert.match(couponError({ ...launch, expires: "2026-12-31" }, on), /expired/);
assert.match(couponError({ ...launch, maxUses: 1 }, { ...on, uses: 1 }), /used up/);
assert.match(couponError({ ...launch, clientId: "b" }, on), /another/);
assert.equal(periodPrice({ price: 1000, introPrice: 800, couponPercent: 10 }, true), 720);
assert.equal(periodPrice({ price: 1000, introPrice: 800, couponPercent: 10 }, false), 1000);
assert.equal(periodPrice({ price: 500 }, true), 500);
assert(isHostingInvoice({ title: "VPS Basic" }));
assert(isHostingInvoice({ lineItems: [{ description: "Yearly", hsnCode: "998315" }] }));
assert(!isHostingInvoice({ title: "Observer app", lineItems: [{ description: "Video shoot" }] }));
assert.equal(validity("2027-01-11", "2027-01-01"), "10 days left");
console.log("ok");
