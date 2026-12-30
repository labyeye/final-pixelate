// Hosting customers: plan per VM, one invoice per period, one disk reading per day.
import { getDb } from "@/lib/mongodb";
import * as svc from "@/lib/services";
import { writeAuditLog } from "@/lib/audit";
import { invoiceStatus } from "@/lib/invoice-payments";
import { loadInfra } from "@/lib/proxmox";
import { CYCLES, addMonths, planState, todayIST, type HostingBill, type VpsPlan } from "@/lib/vps-plan";

const GST = 18;
/** Same name and HSN as the service in the New Invoice dialog. */
const SERVICE = { name: "Hosting Subscription", hsnCode: "998315" };

type PlanDoc = Omit<VpsPlan, "vmid"> & { _id: number; updatedAt: Date; updatedBy: string };
// The VM id is the _id, so a VM can never hold two plans.
export const plans = async () => (await getDb()).collection<PlanDoc>("vps_subscriptions");
export const diskDays = async () => (await getDb()).collection<{ _id: string; vmid: number; date: string; used: number; total: number }>("vps_disk_daily");

export class HostingError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function listPlans(): Promise<VpsPlan[]> {
  const rows = await (await plans()).find().sort({ clientName: 1, _id: 1 }).toArray();
  const invoices = await svc.findManyByIds("invoices", rows.flatMap((r) => (r.bills ?? []).map((b) => b.invoiceId || "")));
  return rows.map(({ _id, ...p }) => ({
    ...p, vmid: _id,
    bills: (p.bills ?? []).map((b) => ({ ...b, status: invoiceStatus(invoices.get(b.invoiceId || "")) })).sort((a, b) => b.from.localeCompare(a.from)),
  }));
}

/** The bill of that period, unless its invoice was cancelled or deleted. */
export async function invoicedAlready(vmid: number, from: string): Promise<HostingBill | null> {
  const bill = (await (await plans()).findOne({ _id: vmid }))?.bills?.find((b) => b.from === from);
  const invoice = bill?.invoiceId ? await svc.findById("invoices", bill.invoiceId) : null;
  return bill && !["CANCELLED", "DELETED"].includes(invoiceStatus(invoice)) ? bill : null;
}

/** Invoice the period that starts on `from`, which must still be the plan's next bill date. */
export async function billPlan(vmid: number, from: string, by: { createdBy: string; createdByName: string }) {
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
  const to = addMonths(from, CYCLES[plan.cycle]);
  const bill: HostingBill = { from, to, due: from > today ? from : today, price: plan.price };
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
      lineItems: [{ description, hsnCode: SERVICE.hsnCode, quantity: 1, price: plan.price, unit: "Plan", discount: 0, amount: plan.price }],
      amount: plan.price,
      discount: 0,
      hsnCode: SERVICE.hsnCode,
      applyGst: true,
      gstPercent: GST,
      tax: Math.round(plan.price * GST) / 100,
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

/** Hourly. Nothing is billed while Proxmox cannot be read, or for a VM that is gone or was replaced. */
export async function runHosting() {
  const { guests } = await loadInfra();
  const date = todayIST();
  const readings = guests.filter((g) => g.diskUsed !== null);
  if (readings.length) {
    await (await diskDays()).bulkWrite(readings.map((g) => ({
      updateOne: { filter: { _id: `${g.vmid}:${date}` }, update: { $set: { vmid: g.vmid, date, used: g.diskUsed!, total: g.diskFsTotal ?? 0 } }, upsert: true },
    })));
  }

  const made: string[] = [], failed: string[] = [];
  // Only the week before the date. An older date is left for a person: it may be a typing mistake or a customer who left.
  for (const p of await (await plans()).find({ autoInvoice: true, price: { $gt: 0 } }).toArray()) {
    if (planState(p.renewsOn, date).key !== "due" || !guests.some((g) => g.vmid === p._id && g.name === p.vmName)) continue;
    try {
      made.push((await billPlan(p._id, p.renewsOn, { createdBy: "", createdByName: "Auto (Hosting)" })).invoiceNo);
    } catch (e: any) {
      failed.push(`${p.vmName}: ${e.message}`);
    }
  }
  return { made, failed };
}
