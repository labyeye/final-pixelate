import { ObjectId } from "mongodb";
import * as svc from "@/lib/services";
import { getDb } from "@/lib/mongodb";
import { tellInvoiceDue } from "@/lib/wa-text";
import { syncProjectFlow } from "@/lib/project-flow";
import { createProjectJourneyEvent } from "@/lib/journey-helpers";

export const ADVANCE_PERCENT = 50;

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
  if (!claim.modifiedCount) return "already created (or quotation not approved)";

  let projectId = "";
  try {
    const q: any = await quotes.findOne({ _id });
    const client: any = q.clientId ? await svc.findById("clients", String(q.clientId)) : null;
    const total = (q.services || []).reduce((s: number, x: any) => s + Number(x.price || 0) * Number(x.qty || 1), 0);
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

    let invoiceNo = "";
    if (total > 0) {
      const amount = Math.round(total * ADVANCE_PERCENT) / 100;
      const label = `${ADVANCE_PERCENT}% advance for ${title}`;
      const invoice: any = await svc.createInvoice({
        clientId: project.clientId,
        clientName,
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
      invoiceNo = invoice.invoiceNo;
      await tellInvoiceDue(project.clientId, invoiceNo, amount);
    }
    await quotes.updateOne({ _id }, { $set: { projectId } });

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
