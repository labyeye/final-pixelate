import { Db, ObjectId } from "mongodb";
import { ActionActor, logProjectAction } from "@/lib/action-logger";

export type FlowStage = "Intake" | "Kickoff" | "Execution" | "Delivery";

export interface FlowStepDef {
  key: string;
  stage: FlowStage;
  label: string;
  description: string;
  href?: string;
  hrefLabel?: string;
}

export interface FlowStepState {
  completed: boolean;
  mode: "manual" | "auto";
  manualOverride?: boolean;
  completedAt?: string;
  completedBy?: string;
  completedByName?: string;
  note?: string;
}

export const PROJECT_FLOW_STAGES: FlowStage[] = [
  "Intake",
  "Kickoff",
  "Execution",
  "Delivery",
];

export const PROJECT_FLOW_STEPS: FlowStepDef[] = [
  {
    key: "project_created",
    stage: "Intake",
    label: "Project Intake & Brief Recorded",
    description: "Project record created with client, deliverables, and pricing.",
  },
  {
    key: "client_onboarded",
    stage: "Intake",
    label: "Client Onboarding Completed",
    description: "Client onboarding form and business details submitted.",
    href: "/onboarding",
    hrefLabel: "Onboarding",
  },
  {
    key: "quotation_approved",
    stage: "Intake",
    label: "Quotation Sent & Approved",
    description: "Scope, timeline, and quotation approved by the client.",
    href: "/quotations",
    hrefLabel: "Quotations",
  },
  {
    key: "nda_agreement_signed",
    stage: "Intake",
    label: "NDA & Service Agreement Signed",
    description: "Confidentiality NDA and service agreement executed.",
    href: "/nda-approval",
    hrefLabel: "NDA & Agreements",
  },
  {
    key: "advance_payment_received",
    stage: "Kickoff",
    label: "Advance Invoice & Payment Received",
    description: "Kickoff invoice generated and initial advance payment logged.",
    href: "/invoicing",
    hrefLabel: "Invoicing",
  },
  {
    key: "brand_guide_collected",
    stage: "Kickoff",
    label: "Brand Guide & Assets Collected",
    description: "Brand colors, typography, logos, and assets uploaded.",
    href: "/brand-guide",
    hrefLabel: "Brand Guide",
  },
  {
    key: "team_assigned",
    stage: "Kickoff",
    label: "Team Assigned & Delivery Date Locked",
    description: "Team members assigned with payouts and delivery deadline set.",
  },
  {
    key: "kickoff_tasks_created",
    stage: "Kickoff",
    label: "Execution Tasks Planned",
    description: "Project tasks broken down and assigned to the execution team.",
    href: "/tasks",
    hrefLabel: "Tasks",
  },
  {
    key: "milestones_in_progress",
    stage: "Execution",
    label: "Core Build / Production Completed",
    description: "Main development, design, or production work finished (>=80% or milestones done).",
  },
  {
    key: "internal_qa_passed",
    stage: "Execution",
    label: "Internal QA & Staging Review Passed",
    description: "Internal testing, responsiveness, and quality checks cleared.",
  },
  {
    key: "client_review_approved",
    stage: "Execution",
    label: "Client Review & Sign-Off Approved",
    description: "Client reviewed staging/deliverables and approved for final launch.",
  },
  {
    key: "final_payment_settled",
    stage: "Delivery",
    label: "Final Invoice & Full Payment Settled",
    description: "All project invoices marked PAID with zero pending balance.",
    href: "/dashboard/payments",
    hrefLabel: "Payments",
  },
  {
    key: "final_delivery_handover",
    stage: "Delivery",
    label: "Final Delivery, Live URL & Handover Sent",
    description: "Live link/files delivered, credentials handed over, project marked Completed.",
  },
  {
    key: "review_feedback_collected",
    stage: "Delivery",
    label: "Client Review / Testimonial Collected",
    description: "Feedback or testimonial collected after project delivery.",
    href: "/reviews",
    hrefLabel: "Reviews",
  },
];

function idMatches(fieldVal: any, targetId: string): boolean {
  if (!fieldVal || !targetId) return false;
  return String(fieldVal) === String(targetId);
}

function clientQuery(clientId: string) {
  const vals: Array<string | ObjectId> = [clientId];
  if (ObjectId.isValid(clientId)) vals.push(new ObjectId(clientId));
  return { $or: [{ clientId: { $in: vals } }, { client: { $in: vals } }] };
}

export async function computeAutoSignals(
  db: Db,
  project: Record<string, any>,
): Promise<Record<string, { detected: boolean; reason: string }>> {
  const projectId = String(project._id ?? project.id ?? "");
  const clientId = String(project.clientId ?? project.client ?? "");

  let clientName = String(project.clientName ?? "").trim();
  if (!clientName && clientId) {
    try {
      const cq = ObjectId.isValid(clientId) ? { _id: new ObjectId(clientId) } : { _id: clientId as any };
      const cDoc = await db.collection("clients").findOne(cq, { projection: { name: 1, businessName: 1 } });
      clientName = String(cDoc?.name || cDoc?.businessName || "");
    } catch {
      // ignore
    }
  }

  const [
    onboardings,
    quotations,
    ndas,
    agreements,
    brandGuides,
    invoices,
    tasks,
    milestones,
    deliverables,
    reviews,
  ] = await Promise.all([
    clientId ? db.collection("onboardings").find(clientQuery(clientId)).toArray() : Promise.resolve([]),
    clientId
      ? db
          .collection("quotations")
          .find({
            $or: [
              ...(ObjectId.isValid(clientId) ? [{ clientId: new ObjectId(clientId) }, { clientId }] : [{ clientId }]),
              { projectId },
            ],
          })
          .toArray()
      : db.collection("quotations").find({ projectId }).toArray(),
    clientId ? db.collection("nda_approvals").find(clientQuery(clientId)).toArray() : Promise.resolve([]),
    clientName
      ? db
          .collection("agreements")
          .find({ name: { $regex: clientName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } })
          .toArray()
      : Promise.resolve([]),
    clientId ? db.collection("brand_guides").find(clientQuery(clientId)).toArray() : Promise.resolve([]),
    db
      .collection("invoices")
      .find({
        $or: [
          { projectId },
          ...(clientId ? clientQuery(clientId).$or : []),
        ],
      })
      .toArray(),
    db.collection("tasks").find({ projectId }).toArray(),
    db.collection("milestones").find({ projectId }).toArray(),
    db.collection("deliverables").find({ projectId }).toArray(),
    clientName
      ? db
          .collection("reviews")
          .find({
            $or: [
              { projectId },
              ...(clientId ? [{ clientId }] : []),
              { name: { $regex: clientName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
            ],
          })
          .toArray()
      : db.collection("reviews").find({ projectId }).toArray(),
  ]);

  const approvedQuote = quotations.find((q: any) =>
    ["APPROVED", "CONVERTED"].includes(String(q.status || "").toUpperCase()),
  );
  const projectInvoices = invoices.filter((i: any) => idMatches(i.projectId, projectId));
  const relevantInvoices = projectInvoices.length ? projectInvoices : invoices;
  const anyPaidInvoice = relevantInvoices.find(
    (i: any) =>
      ["PAID", "PARTIAL"].includes(String(i.status || "").toUpperCase()) ||
      Number(i.paidAmount || 0) > 0 ||
      (Array.isArray(i.paymentHistory) && i.paymentHistory.length > 0),
  );
  const allInvoicesPaid =
    relevantInvoices.length > 0 &&
    relevantInvoices.every((i: any) => String(i.status || "").toUpperCase() === "PAID");

  const milestonesDone =
    milestones.length > 0 &&
    milestones.every((m: any) =>
      ["completed", "approved", "done", "paid"].includes(String(m.status || "").toLowerCase()),
    );
  const qaDeliverable = deliverables.find((d: any) =>
    ["internal-review", "client-review", "approved"].includes(String(d.status || "").toLowerCase()),
  );
  const approvedDeliverable = deliverables.find(
    (d: any) => String(d.status || "").toLowerCase() === "approved",
  );

  const isCompleted = String(project.status || "").toUpperCase() === "COMPLETED";

  return {
    project_created: {
      detected: true,
      reason: "Project record exists",
    },
    client_onboarded: {
      detected: onboardings.length > 0,
      reason: onboardings.length > 0 ? `Detected: ${onboardings.length} onboarding record(s)` : "No onboarding record yet",
    },
    quotation_approved: {
      detected: !!approvedQuote,
      reason: approvedQuote
        ? `Detected: Quotation ${approvedQuote.quoteId || ""} approved`
        : quotations.length > 0
          ? `${quotations.length} quotation(s) pending approval`
          : "No approved quotation yet",
    },
    nda_agreement_signed: {
      detected: ndas.length > 0 || agreements.length > 0,
      reason:
        ndas.length > 0 || agreements.length > 0
          ? `Detected: ${ndas.length} NDA(s), ${agreements.length} agreement(s)`
          : "No NDA or agreement recorded yet",
    },
    advance_payment_received: {
      detected: !!anyPaidInvoice,
      reason: anyPaidInvoice
        ? `Detected: Invoice ${anyPaidInvoice.invoiceNo || ""} (${anyPaidInvoice.status || "Paid"})`
        : relevantInvoices.length > 0
          ? `${relevantInvoices.length} invoice(s) awaiting payment`
          : "No invoice payment recorded yet",
    },
    brand_guide_collected: {
      detected: brandGuides.length > 0,
      reason: brandGuides.length > 0 ? `Detected: ${brandGuides.length} brand guide(s)` : "No brand guide uploaded yet",
    },
    team_assigned: {
      detected: Array.isArray(project.assignees) && project.assignees.length > 0 && !!project.deliveryDate,
      reason:
        Array.isArray(project.assignees) && project.assignees.length > 0 && project.deliveryDate
          ? `Detected: ${project.assignees.length} member(s) & delivery date set`
          : "Assign team members and delivery date",
    },
    kickoff_tasks_created: {
      detected: tasks.length > 0,
      reason: tasks.length > 0 ? `Detected: ${tasks.length} task(s) linked` : "No tasks linked to this project yet",
    },
    milestones_in_progress: {
      detected: Number(project.progress || 0) >= 80 || milestonesDone || isCompleted,
      reason: milestonesDone
        ? "Detected: All milestones completed"
        : Number(project.progress || 0) >= 80
          ? `Detected: Progress at ${project.progress}%`
          : "Mark when main build/production is done",
    },
    internal_qa_passed: {
      detected: !!qaDeliverable || isCompleted,
      reason: qaDeliverable
        ? `Detected: Deliverable in ${qaDeliverable.status}`
        : isCompleted
          ? "Project marked completed"
          : "Tick after internal QA & staging check",
    },
    client_review_approved: {
      detected: !!approvedDeliverable || isCompleted,
      reason: approvedDeliverable
        ? "Detected: Client approved deliverable"
        : isCompleted
          ? "Project marked completed"
          : "Tick once client approves staging/work",
    },
    final_payment_settled: {
      detected: allInvoicesPaid,
      reason: allInvoicesPaid
        ? `Detected: All ${relevantInvoices.length} invoice(s) PAID`
        : relevantInvoices.length > 0
          ? "Pending invoice balance remains"
          : "No final invoice paid yet",
    },
    final_delivery_handover: {
      detected: isCompleted && !!project.workUrl,
      reason:
        isCompleted && project.workUrl
          ? "Detected: Completed with live delivery URL"
          : "Tick once final files/credentials/URL are handed over",
    },
    review_feedback_collected: {
      detected: reviews.length > 0,
      reason: reviews.length > 0 ? `Detected: ${reviews.length} review(s)` : "Tick once client review is collected",
    },
  };
}

export async function syncProjectFlow(
  db: Db,
  project: Record<string, any>,
  actor?: ActionActor,
  persist = true,
) {
  const projectId = String(project._id ?? project.id ?? "");
  const existingSteps: Record<string, FlowStepState> = {
    ...(project.workflowSteps || {}),
  };
  const autoSignals = await computeAutoSignals(db, project);
  const nowIso = new Date().toISOString();
  const newlyAutoCompleted: FlowStepDef[] = [];

  for (const step of PROJECT_FLOW_STEPS) {
    const cur = existingSteps[step.key];
    const sig = autoSignals[step.key];
    if (!cur) {
      existingSteps[step.key] = sig?.detected
        ? {
            completed: true,
            mode: "auto",
            completedAt: nowIso,
            completedByName: "System Auto-Sync",
          }
        : { completed: false, mode: "manual" };
      if (sig?.detected) newlyAutoCompleted.push(step);
    } else if (!cur.completed && !cur.manualOverride && sig?.detected) {
      existingSteps[step.key] = {
        ...cur,
        completed: true,
        mode: "auto",
        completedAt: nowIso,
        completedByName: "System Auto-Sync",
      };
      newlyAutoCompleted.push(step);
    }
  }

  const completedCount = PROJECT_FLOW_STEPS.filter(
    (s) => existingSteps[s.key]?.completed,
  ).length;
  const totalSteps = PROJECT_FLOW_STEPS.length;
  const flowProgress = Math.round((completedCount / totalSteps) * 100);

  if (persist && projectId && (newlyAutoCompleted.length > 0 || !project.workflowSteps)) {
    const query = ObjectId.isValid(projectId)
      ? { _id: new ObjectId(projectId) }
      : { _id: projectId as any };
    const nextProgress = project.hasMilestones ? Number(project.progress || 0) : Math.max(Number(project.progress || 0), flowProgress);
    await db.collection("projects").updateOne(query, {
      $set: {
        workflowSteps: existingSteps,
        flowProgress,
        progress: nextProgress,
        updatedAt: new Date(),
      },
    });

    for (const step of newlyAutoCompleted) {
      await logProjectAction(db, {
        projectId,
        projectTitle: project.title,
        clientId: String(project.clientId ?? project.client ?? ""),
        clientName: project.clientName,
        action: "step_auto_completed",
        stage: step.stage,
        stepKey: step.key,
        stepLabel: step.label,
        mode: "auto",
        actor,
        details: `Auto-checked "${step.label}" (${autoSignals[step.key]?.reason || "CRM signal"})`,
        after: existingSteps[step.key],
      });
    }
  }

  const steps = PROJECT_FLOW_STEPS.map((def) => ({
    ...def,
    state: existingSteps[def.key] || { completed: false, mode: "manual" },
    autoSignal: autoSignals[def.key] || { detected: false, reason: "" },
  }));

  return {
    steps,
    workflowSteps: existingSteps,
    autoSignals,
    completedCount,
    totalSteps,
    progress: flowProgress,
  };
}
