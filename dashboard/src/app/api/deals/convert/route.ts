import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";
import { writeAuditLog } from "@/lib/audit";

const ConvertSchema = z.object({
  leadId: z.string().min(1),
  dealId: z.string().optional(),
  quotationId: z.string().optional(),
  projectTitle: z.string().trim().optional(),
  advanceAmount: z.coerce.number().finite().nonnegative().default(0),
  contractValue: z.coerce.number().finite().nonnegative().optional(),
});

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "sales", "staff"]);
  if (auth.error) return auth.error;
  const parsed = ConvertSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid conversion payload", details: parsed.error.flatten() }, { status: 400 });
  }
  const { leadId, dealId, quotationId, projectTitle, advanceAmount, contractValue } = parsed.data;
  const leads = await svc.getCollection("leads");
  const lead = ObjectId.isValid(leadId)
    ? await leads.findOne({ _id: new ObjectId(leadId) })
    : await leads.findOne({ id: leadId });
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  if (lead.convertedAt && lead.convertedClientId) {
    return NextResponse.json({
      idempotent: true,
      clientId: lead.convertedClientId,
      projectId: lead.convertedProjectId,
      invoiceId: lead.convertedInvoiceId,
    });
  }

  const now = new Date();
  const actorId = String((auth.decoded as any).id);
  const clientDoc = {
    code: `CL-${Date.now().toString().slice(-8)}`,
    legalName: lead.company || lead.name,
    name: lead.name,
    brandName: lead.company || lead.name,
    email: lead.email || "",
    phone: lead.phone || "",
    status: "active",
    accountManagerId: lead.ownerId || actorId,
    acquiredSource: lead.source || "",
    since: now,
    createdBy: actorId,
    updatedBy: actorId,
    createdAt: now,
    updatedAt: now,
  };
  const clients = await svc.getCollection("clients");
  const clientResult = await clients.insertOne(clientDoc);
  const clientId = String(clientResult.insertedId);

  const projectDoc = {
    code: `PR-${Date.now().toString().slice(-8)}`,
    title: projectTitle || lead.company || lead.name || "New Project",
    clientId,
    leadId,
    dealId: dealId || null,
    quotationId: quotationId || null,
    pmId: lead.ownerId || actorId,
    contractValue: contractValue ?? 0,
    status: "planned",
    billingType: "fixed",
    health: "green",
    createdBy: actorId,
    updatedBy: actorId,
    createdAt: now,
    updatedAt: now,
  };
  const projects = await svc.getCollection("projects");
  const projectResult = await projects.insertOne(projectDoc);
  const projectId = String(projectResult.insertedId);

  const onboardings = await svc.getCollection("onboardings");
  const onboardingResult = await onboardings.insertOne({
    clientId,
    projectId,
    leadId,
    status: "pending",
    checklist: [],
    createdBy: actorId,
    createdAt: now,
    updatedAt: now,
  });

  let invoiceId: string | null = null;
  if (advanceAmount > 0) {
    const invoice = await svc.createInvoice({
      clientId,
      projectId,
      dealId: dealId || null,
      title: `${projectTitle || "Project"} - Advance`,
      amount: advanceAmount,
      status: "PENDING",
      issueDate: now,
      createdBy: actorId,
    });
    invoiceId = String(invoice._id || invoice.id);
  }

  await leads.updateOne(
    { _id: lead._id },
    {
      $set: {
        stage: "won",
        status: "won",
        convertedAt: now,
        convertedClientId: clientId,
        convertedProjectId: projectId,
        convertedInvoiceId: invoiceId,
        convertedOnboardingId: String(onboardingResult.insertedId),
        updatedBy: actorId,
        updatedAt: now,
      },
    },
  );

  if (dealId) {
    const deals = await svc.getCollection("deals");
    const dealFilter = ObjectId.isValid(dealId) ? { _id: new ObjectId(dealId) } : { id: dealId };
    await deals.updateOne(dealFilter, { $set: { stage: "won", status: "won", clientId, closedAt: now, updatedAt: now, updatedBy: actorId } });
  }
  if (quotationId) {
    const quotations = await svc.getCollection("quotations");
    const quoteFilter = ObjectId.isValid(quotationId) ? { _id: new ObjectId(quotationId) } : { id: quotationId };
    await quotations.updateOne(quoteFilter, { $set: { status: "ACCEPTED", acceptedAt: now, dealId: dealId || null, updatedAt: now } });
  }

  await writeAuditLog({
    actorId,
    action: "convert",
    entityType: "lead",
    entityId: leadId,
    before: lead,
    after: { clientId, projectId, invoiceId },
  });

  return NextResponse.json({ clientId, projectId, invoiceId, onboardingId: String(onboardingResult.insertedId) }, { status: 201 });
}
