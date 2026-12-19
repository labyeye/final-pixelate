import { quotationTotal } from "@/lib/quotation-total";
import { ObjectId } from "mongodb";
import * as svc from "@/lib/services";
import { getDb } from "@/lib/mongodb";
import { tellInvoiceDue } from "@/lib/wa-text";
import { ADVANCE_PERCENT } from "@/lib/project-review";
import { syncProjectFlow } from "@/lib/project-flow";
import { createProjectJourneyEvent } from "@/lib/journey-helpers";


/**
 * Accepted quotation -> project + advance invoice, once. Safe to call again (returns "already created").
 * ponytail: no GST is added (quotations carry none); the invoice is left unsent so it can be checked first.
 */
export async function convertQuotation(quotationId: string): Promise<string> {
  const db = await getDb();
  const _id: any = ObjectId.isValid(quotationId) ? new ObjectId(quotationId) : quotationId;
  const quotes = db.collection("quotations");
  // atomic claim, so a WhatsApp tap and a dashboard click can't both create
  const claim = await quotes.updateOne({ _id, status: "APPROVED", convertedAt: { $exists: false } }, { $set: { convertedAt: new Date() } });
  if (!claim.modifiedCount) {
    // an earlier run may have made the project but failed before the advance invoice
    const q: any = await quotes.findOne({ _id, status: "APPROVED" });
    const project: any = q && (await db.collection("projects").findOne({ quotationId }));
    const no = project ? await raiseAdvance(_id, quotationId, project, String(project._id)) : "";
    return no ? `advance invoice ${no} created` : "already created (or quotation not approved)";
  }

  let projectId = "";
  try {
    const q: any = await quotes.findOne({ _id });
    const client: any = q.clientId ? await svc.findById("clients", String(q.clientId)) : null;
    const total = quotationTotal(q);
    const clientName = client?.businessName || client?.name || q.clientName || "Client";
    const title = q.title || `Project for ${clientName}`;
    const project: any = {
      title,
      clientId: String(q.clientId || ""),
      clientName,
      description: `From quotation ${q.quoteId || quotationId}. ${(q.services || []).map((x: any) => x.serviceName).filter(Boolean).join(", ")}`,
      status: "BACKLOG",
      progress: 0,
      amount: total,
      quotationId,
      createdAt: new Date(),
    };
    projectId = String((await db.collection("projects").insertOne(project)).insertedId);

    await quotes.updateOne({ _id }, { $set: { projectId } });
    const invoiceNo = await raiseAdvance(_id, quotationId, project, projectId);

    // nice-to-have timeline entries; never undo the project for these
    try {
      await syncProjectFlow(db, { ...project, _id: new ObjectId(projectId) }, undefined as any, true);
      await createProjectJourneyEvent(db, projectId, project, "created");
    } catch (e) {
      console.error("[quote-accept] timeline sync failed:", e);
    }
    return invoiceNo ? `project and advance invoice ${invoiceNo} created` : "project created (quotation total is 0, no invoice)";
  } catch (e) {
    console.error("[quote-accept] failed:", e);
    // release the claim only if nothing was created, so a retry can't duplicate the project
    if (!projectId) await quotes.updateOne({ _id }, { $unset: { convertedAt: "" } });
    throw e;
  }
}

/** The advance invoice for an accepted quotation, once. Returns "" when there is nothing to raise. */
async function raiseAdvance(_id: any, quotationId: string, project: any, projectId: string): Promise<string> {
  const db = await getDb();
  const total = Number(project.amount || 0);
  if (!(total > 0)) return "";
  if (await db.collection("invoices").findOne({ quotationId })) return "";
  const quotes = db.collection("quotations");
  const claim = await quotes.updateOne({ _id, advanceInvoicedAt: { $exists: false } }, { $set: { advanceInvoicedAt: new Date() } });
  if (!claim.modifiedCount) return "";
  try {
    const amount = Math.round(total * ADVANCE_PERCENT) / 100;
    const label = `${ADVANCE_PERCENT}% advance for ${project.title}`;
    const invoice: any = await svc.createInvoice({
      clientId: project.clientId,
      clientName: project.clientName,
      projectId,
      quotationId,
      title: label,
      items: [{ description: label, quantity: 1, unitPrice: amount, amount }],
      amount,
      tax: 0,
      applyGst: false,
      status: "DUE",
      issueDate: new Date().toISOString(),
      dueDate: new Date(Date.now() + 7 * 864e5).toISOString(),
    });
    await tellInvoiceDue(project.clientId, invoice.invoiceNo, amount);
    return invoice.invoiceNo;
  } catch (e) {
    await quotes.updateOne({ _id }, { $unset: { advanceInvoicedAt: "" } });
    throw e;
  }
}
