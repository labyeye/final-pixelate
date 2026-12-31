// Hosting customers: plan per VM, one invoice per period, one disk reading per day.
import { getDb } from "@/lib/mongodb";
import * as svc from "@/lib/services";
import { writeAuditLog } from "@/lib/audit";
import { getInvoicePaymentSummary, invoiceStatus } from "@/lib/invoice-payments";
import { loadInfra } from "@/lib/proxmox";
import { CYCLES, DEFAULT_PRICING, NO_SERVER_ID, addMonths, couponError, hasServer, isHostingInvoice, periodPrice, planState, todayIST, type HostingBill, type Pricing, type VpsPlan } from "@/lib/vps-plan";

const GST = 18;
/** Same name and HSN as the service in the New Invoice dialog. */
const SERVICE = { name: "Hosting Subscription", hsnCode: "998315" };

type PlanDoc = Omit<VpsPlan, "vmid"> & { _id: number; updatedAt: Date; updatedBy: string };
// The VM id is the _id, so a VM can never hold two plans.
export const plans = async () => (await getDb()).collection<PlanDoc>("vps_subscriptions");
export const diskDays = async () => (await getDb()).collection<{ _id: string; vmid: number; date: string; used: number; total: number }>("vps_disk_daily");

const pricingDoc = async () => (await getDb()).collection<Pricing & { _id: string }>("vps_pricing");
export async function getPricing(): Promise<Pricing> {
  const doc = await (await pricingDoc()).findOne({ _id: "current" });
  if (!doc) return DEFAULT_PRICING;
  const { _id, ...pricing } = doc;
  // saved before packages had specs
  return { ...pricing, plans: pricing.plans.map((p) => (p.vcpu === undefined ? { ...DEFAULT_PRICING.plans.find((d) => d.name === p.name), ...p } : p)) as Pricing["plans"] };
}
export const savePricing = async (p: Pricing) => (await pricingDoc()).replaceOne({ _id: "current" }, p, { upsert: true });

/** The discount to store with a plan. It is fixed when the coupon is first used, so later edits of the coupon do not change it. */
export async function redeem(id: number, plan: { coupon: string; plan: string; cycle: string; clientId: string }): Promise<number> {
  if (!plan.coupon) return 0;
  const col = await plans();
  const old = id ? await col.findOne({ _id: id }) : null;
  if (old?.coupon === plan.coupon && old.clientId === plan.clientId && old.plan === plan.plan && old.cycle === plan.cycle) return old.couponPercent ?? 0;
  if (old?.bills?.length) throw new HostingError("A coupon only discounts the first invoice, which is already made", 400);
  const coupon = (await getPricing()).coupons.find((c) => c.code === plan.coupon);
  // ponytail: counted from the plans, so a removed plan frees its use; keep a redemption log if that matters
  const [uses, others] = await Promise.all([
    col.countDocuments({ coupon: plan.coupon, _id: { $ne: id } }),
    col.countDocuments({ clientId: plan.clientId, _id: { $ne: id } }),
  ]);
  const error = couponError(coupon, { ...plan, uses, isNew: !others, today: todayIST() });
  if (error) throw new HostingError(error, 400);
  return coupon!.percent;
}

export class HostingError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function listPlans(): Promise<VpsPlan[]> {
  const rows = await (await plans()).find().sort({ clientName: 1, _id: 1 }).toArray();
  const invoices = await svc.findManyByIds("invoices", rows.flatMap((r) => (r.bills ?? []).map((b) => b.invoiceId || "")));
  return rows.map(({ _id, ...p }) => ({
    ...p, vmid: _id,
    bills: (p.bills ?? []).map((b) => {
      const invoice: any = invoices.get(b.invoiceId || "");
      const { total, paid } = getInvoicePaymentSummary(invoice ?? {});
      return { ...b, status: invoiceStatus(invoice), total, paid };
    }).sort((a, b) => b.from.localeCompare(a.from)),
  }));
}

/** The bill of that period, unless its invoice was cancelled or deleted. */
export async function invoicedAlready(vmid: number, from: string): Promise<HostingBill | null> {
  const bill = (await (await plans()).findOne({ _id: vmid }))?.bills?.find((b) => b.from === from);
  const invoice = bill?.invoiceId ? await svc.findById("invoices", bill.invoiceId) : null;
  return bill && !["CANCELLED", "DELETED"].includes(invoiceStatus(invoice)) ? bill : null;
}

const taken = (e: any) => e?.code === 11000;

/** Save a plan and return its id. `vmid` 0 = new, without a server. `was` = the server-less plan that now moves to `vmid`, bills included. */
export async function savePlan(vmid: number, was: number, plan: Omit<PlanDoc, "_id">): Promise<number> {
  const col = await plans();
  if (!vmid) {
    for (let tries = 0; tries < 5; tries++) {
      const last = await col.find({ _id: { $gte: NO_SERVER_ID } }).sort({ _id: -1 }).limit(1).next();
      const id = (last?._id ?? NO_SERVER_ID - 1) + 1;
      try { await col.insertOne({ _id: id, ...plan }); return id; } catch (e) { if (!taken(e)) throw e; }
    }
    throw new HostingError("Could not save, please try again", 409);
  }
  if (!was) {
    // a server-less plan is made above, never by naming its id
    const { matchedCount, upsertedCount } = await col.updateOne({ _id: vmid }, { $set: plan }, { upsert: hasServer(vmid) });
    if (!matchedCount && !upsertedCount) throw new HostingError("This plan was removed. Refresh the page.", 404);
    return vmid;
  }
  if (hasServer(was) || !hasServer(vmid)) throw new HostingError("Only a plan without a server can be moved to one", 400);
  // Taken out before it is put back, so it can never be billed twice.
  const old = await col.findOneAndDelete({ _id: was });
  if (!old) throw new HostingError("This plan was removed. Refresh the page.", 404);
  try {
    await col.insertOne({ ...old, ...plan, _id: vmid });
  } catch (e) {
    await col.insertOne(old);
    throw taken(e) ? new HostingError("That server already has a plan", 409) : e;
  }
  return vmid;
}

const day = (d: any) => (d ? new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "");
export type ClientInvoice = { id: string; invoiceNo: string; date: string; title: string; price: number; total: number; status: string; vmid: number | null };

/** Every live hosting invoice of a customer, with the plan it is already counted on (null = none). */
export async function hostingInvoices(clientId: string): Promise<ClientInvoice[]> {
  if (!clientId) return [];
  const [rows, used] = await Promise.all([
    (await getDb()).collection("invoices").find({ clientId }).sort({ issueDate: -1 }).limit(200).toArray(),
    (await plans()).find({ clientId }).toArray(),
  ]);
  const planOf = new Map(used.flatMap((p) => (p.bills ?? []).map((b) => [b.invoiceId, p._id] as const)));
  return rows.filter((i: any) => isHostingInvoice(i) && !["CANCELLED", "DELETED"].includes(invoiceStatus(i))).map((i: any) => ({
    id: String(i._id), invoiceNo: String(i.invoiceNo ?? ""), date: day(i.issueDate ?? i.createdAt),
    title: String(i.title || i.lineItems?.[0]?.description || "Invoice"), price: Number(i.amount) || 0,
    total: getInvoicePaymentSummary(i).total, status: invoiceStatus(i),
    vmid: planOf.get(String(i._id)) ?? (typeof i.hostingVmid === "number" ? i.hostingVmid : null),
  }));
}

/** Customers who were invoiced for hosting by hand and have no plan yet, newest invoice first. */
export async function invoicedWithoutPlan() {
  const withPlan = new Set((await (await plans()).find().toArray()).map((p) => p.clientId));
  const rows = await (await getDb()).collection("invoices").find({ clientId: { $nin: ["", null, ...withPlan] } }).sort({ issueDate: -1 }).limit(5000).toArray();
  const found = new Map<string, { clientId: string; clientName: string; invoiceNo: string; date: string; title: string; total: number; status: string; count: number }>();
  for (const i of rows as any[]) {
    if (!isHostingInvoice(i) || ["CANCELLED", "DELETED"].includes(invoiceStatus(i))) continue;
    const seen = found.get(i.clientId);
    if (seen) seen.count++;
    else found.set(i.clientId, { clientId: i.clientId, clientName: i.clientName || "", invoiceNo: String(i.invoiceNo ?? ""), date: day(i.issueDate ?? i.createdAt), title: String(i.title || i.lineItems?.[0]?.description || ""), total: getInvoicePaymentSummary(i).total, status: invoiceStatus(i), count: 1 });
  }
  return [...found.values()];
}

/** Count an existing invoice as the period starting on `from`. No new invoice is made and validity moves forward. */
export async function linkInvoice(vmid: number, invoiceId: string, from: string) {
  const col = await plans();
  const plan = await col.findOne({ _id: vmid });
  if (!plan) throw new HostingError("This plan was not found", 404);
  const invoice = (await hostingInvoices(plan.clientId)).find((i) => i.id === invoiceId);
  if (!invoice) throw new HostingError("That invoice is not a hosting invoice of this customer", 400);
  if (plan.bills?.some((b) => b.invoiceId === invoiceId) || (invoice.vmid !== null && invoice.vmid !== vmid)) throw new HostingError("This invoice is already counted", 409);
  if (plan.bills?.some((b) => b.from === from)) throw new HostingError("A period starting on that date already has an invoice", 409);
  const to = addMonths(from, CYCLES[plan.cycle]);
  const bill: HostingBill = { from, to, due: invoice.date || from, price: invoice.price, invoiceId, invoiceNo: invoice.invoiceNo };
  await col.updateOne({ _id: vmid }, { $push: { bills: bill }, $set: { renewsOn: to > plan.renewsOn ? to : plan.renewsOn } });
  return bill;
}

/** Invoice the period that starts on `from`, which must still be the plan's next bill date. */
export async function billPlan(vmid: number, from: string, by: { createdBy: string; createdByName: string }, force = false) {
  const col = await plans();
  const plan = await col.findOne({ _id: vmid });
  if (!plan) throw new HostingError("This VM has no plan", 404);
  if (plan.renewsOn !== from) throw new HostingError("This period was already invoiced. Refresh the page.", 409);
  if (!(plan.price > 0)) throw new HostingError("The plan has no price", 400);
  const client: any = plan.clientId ? await svc.findById("clients", plan.clientId) : null;
  if (!client) throw new HostingError("The customer of this plan was not found", 404);
  const done = await invoicedAlready(vmid, from);
  if (done) throw new HostingError(`Already on invoice ${done.invoiceNo}`, 409);

  const today = todayIST();
  // A hand-made invoice from the current period onwards that no plan counts yet may be for this very period.
  const since = addMonths(from, -CYCLES[plan.cycle]);
  const loose = force ? undefined : (await hostingInvoices(plan.clientId)).find((i) => i.vmid === null && i.date >= since);
  if (loose) throw new HostingError(`Invoice ${loose.invoiceNo} of ${loose.date} already bills this customer for hosting. Link it on the plan's page instead.`, 412);
  const to = addMonths(from, CYCLES[plan.cycle]);
  const price = periodPrice(plan, !plan.bills?.some((b) => b.from !== from));
  const bill: HostingBill = { from, to, due: from > today ? from : today, price };
  await col.updateOne({ _id: vmid, renewsOn: from }, { $pull: { bills: { from } } }); // left by a cancelled invoice
  // Move the date first: this write is what stops a second run from making a second invoice.
  const claim = await col.updateOne({ _id: vmid, renewsOn: from, "bills.from": { $ne: from } }, { $set: { renewsOn: to }, $push: { bills: bill } });
  if (!claim.modifiedCount) throw new HostingError("This period was already invoiced. Refresh the page.", 409);

  const title = `${SERVICE.name} - ${plan.plan}`;
  const description = `${title} (${from} to ${addDays(to, -1)})`;
  let invoice: any;
  try {
    invoice = await svc.createInvoice({
      clientId: String(client._id),
      clientName: client.name || "",
      clientAddress: client.address || "",
      clientCity: client.city || "",
      clientState: client.state || "",
      clientPin: client.pin || "",
      clientGst: client.gst || client.gstin || client.gstNumber || "",
      title,
      lineItems: [{ description, hsnCode: SERVICE.hsnCode, quantity: 1, price, unit: "Plan", discount: 0, amount: price }],
      amount: price,
      discount: 0,
      hsnCode: SERVICE.hsnCode,
      applyGst: true,
      gstPercent: GST,
      tax: Math.round(price * GST) / 100,
      status: "DUE",
      issueDate: new Date(),
      dueDate: bill.due,
      hostingVmid: vmid,
      ...by,
    });
  } catch (error) {
    await col.updateOne({ _id: vmid, renewsOn: to }, { $set: { renewsOn: from }, $pull: { bills: { from } } });
    throw error;
  }
  const link = { invoiceId: String(invoice._id), invoiceNo: String(invoice.invoiceNo) };
  await col.updateOne({ _id: vmid, "bills.from": from }, { $set: { "bills.$.invoiceId": link.invoiceId, "bills.$.invoiceNo": link.invoiceNo } });
  await writeAuditLog({ actorId: by.createdBy, action: "create", entityType: "hosting_invoice", entityId: link.invoiceId, after: { vmid, clientId: plan.clientId, ...bill, ...link } });
  return { ...bill, ...link };
}

const addDays = (date: string, n: number) => new Date(Date.parse(date) + n * 86_400_000).toISOString().slice(0, 10);

/** Hourly. A plan on a VM is not billed while Proxmox cannot be read, or when that VM is gone or was replaced. */
export async function runHosting() {
  const made: string[] = [], failed: string[] = [];
  const guests = process.env.PROXMOX_URL ? await loadInfra().then((d) => d.guests, (e) => { failed.push(`Proxmox: ${e.message}`); return []; }) : [];
  const date = todayIST();
  const readings = guests.filter((g) => g.diskUsed !== null);
  if (readings.length) {
    await (await diskDays()).bulkWrite(readings.map((g) => ({
      updateOne: { filter: { _id: `${g.vmid}:${date}` }, update: { $set: { vmid: g.vmid, date, used: g.diskUsed!, total: g.diskFsTotal ?? 0 } }, upsert: true },
    })));
  }

  // Only the week before the date. An older date is left for a person: it may be a typing mistake or a customer who left.
  for (const p of await (await plans()).find({ autoInvoice: true, price: { $gt: 0 } }).toArray()) {
    if (planState(p.renewsOn, date).key !== "due" || (hasServer(p._id) && !guests.some((g) => g.vmid === p._id && g.name === p.vmName))) continue;
    try {
      made.push((await billPlan(p._id, p.renewsOn, { createdBy: "", createdByName: "Auto (Hosting)" })).invoiceNo);
    } catch (e: any) {
      failed.push(`${p.vmName}: ${e.message}`);
    }
  }
  return { made, failed };
}
