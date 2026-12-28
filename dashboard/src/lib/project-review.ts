import { ObjectId } from "mongodb";
import * as svc from "@/lib/services";
import { getDb } from "@/lib/mongodb";
import { tellInvoiceDue } from "@/lib/wa-text";
import { getInvoicePaymentSummary } from "@/lib/invoice-payments";

export const FREE_REVISIONS = 2;
export const ADVANCE_PERCENT = 50;

const ids = (id: string) => (ObjectId.isValid(id) ? [id, new ObjectId(id)] : [id]);

/** Money still unpaid on a quoted project, before GST; 0 means it may be delivered. */
export async function unpaidOnProject(project: any): Promise<number> {
  const rows = await (await getDb()).collection("invoices").find({ projectId: { $in: ids(String(project._id)) as any[] }, deletedAt: { $exists: false } }).toArray();
  // project.amount carries no GST, so only the non-GST share of each payment counts towards it
  const paid = rows.reduce((sum: number, i: any) => {
    const { total, paid } = getInvoicePaymentSummary(i);
    const base = Math.max(0, Number(i.amount || 0) - Number(i.discount || 0));
    return sum + (total > 0 ? (paid * base) / total : paid);
  }, 0);
  const due = Math.round((Number(project.amount || 0) - paid) * 100) / 100;
  return due >= 1 ? due : 0;
}

/** True when a quoted project has not received its advance yet, so no work may be planned on it. */
export async function depositMissing(projectId: string): Promise<boolean> {
  if (!ObjectId.isValid(projectId)) return false;
  const project: any = await (await getDb()).collection("projects").findOne({ _id: new ObjectId(projectId) });
  const amount = Number(project?.amount || 0);
  if (!project?.quotationId || !(amount > 0)) return false;
  const paid = amount - (await unpaidOnProject(project));
  return paid + 1 < (amount * ADVANCE_PERCENT) / 100;
}

/** Balance invoice after the client approves testing, once. */
export async function raiseFinalInvoice(project: any): Promise<string> {
  const db = await getDb();
  const _id = new ObjectId(String(project._id));
  const claim = await db.collection("projects").updateOne({ _id, finalInvoicedAt: { $exists: false } }, { $set: { finalInvoicedAt: new Date() } });
  if (!claim.modifiedCount) return "";
  try {
    const rows = await db.collection("invoices").find({ projectId: { $in: ids(String(_id)) as any[] }, deletedAt: { $exists: false } }).toArray();
    const billed = rows.reduce((s: number, i: any) => s + Number(i.amount || 0), 0);
    const amount = Math.round((Number(project.amount || 0) - billed) * 100) / 100;
    if (!(amount > 0)) return "";
    const label = `Final payment for ${project.title}`;
    const invoice: any = await svc.createInvoice({
      clientId: String(project.clientId || ""),
      clientName: project.clientName,
      projectId: String(_id),
      title: label,
      items: [{ description: label, quantity: 1, unitPrice: amount, amount }],
      amount,
      tax: 0,
      applyGst: false,
      status: "DUE",
      issueDate: new Date().toISOString(),
      dueDate: new Date(Date.now() + 7 * 864e5).toISOString(),
    });
    await tellInvoiceDue(String(project.clientId || ""), invoice.invoiceNo, amount);
    return invoice.invoiceNo;
  } catch (e) {
    await db.collection("projects").updateOne({ _id }, { $unset: { finalInvoicedAt: "" } });
    throw e;
  }
}
