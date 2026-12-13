import { ObjectId } from "mongodb";
import * as svc from "@/lib/services";
import { getDb } from "@/lib/mongodb";
import { tellInvoiceDue } from "@/lib/wa-text";

export const FREE_REVISIONS = 2;

const ids = (id: string) => (ObjectId.isValid(id) ? [id, new ObjectId(id)] : [id]);

/** Money still unpaid on a quoted project; 0 means it may be delivered. */
export async function unpaidOnProject(project: any): Promise<number> {
  const rows = await (await getDb()).collection("invoices").find({ projectId: { $in: ids(String(project._id)) as any[] }, deletedAt: { $exists: false } }).toArray();
  const paid = rows.reduce((s: number, i: any) => s + Number(i.paidAmount || 0), 0);
  return Math.max(0, Number(project.amount || 0) - paid);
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
