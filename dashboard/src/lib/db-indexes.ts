import type { Db } from "mongodb";
import { logger } from "@/lib/logger";

const g = globalThis as typeof globalThis & { __pnIndexesEnsured?: boolean };

/**
 * Creates MongoDB B-Tree indexes once per server process so lookups, filters,
 * and sorts execute in O(log n) instead of O(n) collection scans (COLLSCAN).
 */
export function ensureDbIndexes(db: Db): void {
  if (g.__pnIndexesEnsured) return;
  g.__pnIndexesEnsured = true;

  const start = Date.now();
  const specs: { collection: string; index: Record<string, 1 | -1>; unique?: boolean }[] = [
    // Expenses & Fixed Expenses
    { collection: "expenses", index: { date: -1, createdAt: -1, _id: -1 } },
    { collection: "expenses", index: { category: 1, date: -1 } },
    { collection: "expenses", index: { status: 1, date: -1 } },
    { collection: "expenses", index: { fixedExpenseId: 1, fixedExpenseMonth: 1 } },
    { collection: "fixedExpenses", index: { active: 1, createdAt: -1 } },
    { collection: "fixedExpenses", index: { "payments.month": 1 } },
    // Invoices, Projects, Clients
    { collection: "invoices", index: { createdAt: -1, _id: -1 } },
    { collection: "invoices", index: { clientId: 1, createdAt: -1 } },
    { collection: "invoices", index: { status: 1 } },
    { collection: "invoices", index: { invoiceNo: 1 } },
    { collection: "invoices", index: { projectId: 1 } },
    { collection: "invoices", index: { quotationId: 1 } },
    { collection: "invoices", index: { retainerId: 1, billingPeriod: 1 } },
    { collection: "invoices", index: { renewalDate: 1 } },
    { collection: "invoices", index: { whatsapp_message_id: 1 } },
    { collection: "projects", index: { status: 1, createdAt: -1 } },
    { collection: "projects", index: { clientId: 1 } },
    { collection: "projects", index: { createdAt: -1, _id: -1 } },
    { collection: "projects", index: { quotationId: 1 } },
    { collection: "projects", index: { "assignees.id": 1 } },
    { collection: "clients", index: { name: 1 } },
    // Users & Audit Logs
    { collection: "users", index: { email: 1 } },
    { collection: "users", index: { jobRole: 1, name: 1 } },
    { collection: "audit_logs", index: { at: -1 } },
    { collection: "audit_logs", index: { entityType: 1, entityId: 1 } },
    // Reels & Work Gallery
    { collection: "reels", index: { createdAt: -1 } },
    { collection: "workGallery", index: { showOn: 1, createdAt: -1 } },
    // Tasks, milestones and other project records
    { collection: "tasks", index: { createdAt: -1, _id: -1 } },
    { collection: "tasks", index: { assigneeId: 1, createdAt: -1, _id: -1 } },
    { collection: "tasks", index: { projectId: 1 } },
    { collection: "milestones", index: { projectId: 1, dueDate: 1 } },
    { collection: "milestones", index: { ownerId: 1, dueDate: 1 } },
    { collection: "deliverables", index: { projectId: 1, createdAt: -1 } },
    { collection: "deliverables", index: { createdBy: 1, updatedAt: -1 } },
    { collection: "time_entries", index: { employeeId: 1, date: -1 } },
    { collection: "time_entries", index: { projectId: 1, date: -1 } },
    { collection: "project_action_logs", index: { projectId: 1, createdAt: -1 } },
    { collection: "project_action_logs", index: { createdAt: -1 } },
    { collection: "journey_events", index: { "metadata.projectId": 1, type: 1 } },
    { collection: "journey_events", index: { "metadata.quotationId": 1 } },
    // Quotations, onboarding, approvals (looked up by `clientId` or the older `client`)
    { collection: "quotations", index: { createdAt: -1, _id: -1 } },
    { collection: "quotations", index: { clientId: 1, createdAt: -1 } },
    { collection: "quotations", index: { client: 1 } },
    { collection: "quotations", index: { projectId: 1 } },
    { collection: "onboardings", index: { clientId: 1, createdAt: -1 } },
    { collection: "onboardings", index: { client: 1 } },
    { collection: "nda_approvals", index: { clientId: 1, createdAt: -1 } },
    { collection: "nda_approvals", index: { client: 1 } },
    { collection: "brand_guides", index: { clientId: 1, createdAt: -1 } },
    { collection: "ai_brand_guides", index: { userId: 1, createdAt: -1 } },
    { collection: "ai_brand_guides", index: { createdAt: -1 } },
    // Sales and support
    { collection: "leads", index: { stage: 1, createdAt: -1 } },
    { collection: "leads", index: { createdAt: -1 } },
    { collection: "deals", index: { stage: 1, createdAt: -1 } },
    { collection: "deals", index: { createdAt: -1 } },
    { collection: "activities", index: { entityType: 1, entityId: 1, at: -1 } },
    { collection: "enquiries", index: { createdAt: -1 } },
    { collection: "supportTickets", index: { createdAt: -1 } },
    { collection: "supportTickets", index: { clientId: 1, createdAt: -1 } },
    { collection: "supportTickets", index: { source: 1, createdAt: -1 } },
    { collection: "supportTickets", index: { hrmsTicketId: 1 } },
    { collection: "supportTickets", index: { nestleadsTicketId: 1 } },
    { collection: "supportTickets", index: { nestgymTicketId: 1 } },
    { collection: "supportTickets", index: { nestdocTicketId: 1 } },
    { collection: "supportTickets", index: { source: 1, sourceTicketId: 1 } },
    { collection: "nesthr_wa_campaigns", index: { product: 1, createdAt: -1 } },
    { collection: "reviews", index: { approved: 1, createdAt: -1 } },
    { collection: "reviews", index: { createdAt: -1 } },
    { collection: "bookings", index: { createdAt: -1 } },
    // Payments
    { collection: "payments", index: { receivedAt: -1 } },
    { collection: "payment_links", index: { token: 1 } },
    { collection: "quotation_sign_links", index: { token: 1 } },
    { collection: "quotation_sign_links", index: { quotationId: 1 } },
    { collection: "payment_proofs", index: { invoiceId: 1, status: 1 } },
    { collection: "retainers", index: { status: 1, billingDay: 1 } },
    { collection: "portal_passes", index: { codeHash: 1 } },
    // WhatsApp: the webhook looks up every message by its id
    { collection: "whatsapp_messages", index: { messageId: 1 } },
    { collection: "whatsapp_messages", index: { quotationId: 1 } },
    { collection: "whatsapp_messages", index: { phone: 1, timestamp: 1 } },
    { collection: "whatsapp_messages", index: { timestamp: -1 } },
    { collection: "whatsapp_messages", index: { campaignId: 1, status: 1 } },
    { collection: "whatsapp_templates", index: { name: 1 } },
    // Sessions, notifications and logs
    { collection: "auth_sessions", index: { userId: 1, createdAt: -1 } },
    { collection: "auth_sessions", index: { revoked: 1, exp: 1 } },
    { collection: "notifications", index: { userId: 1, readAt: 1, createdAt: -1 } },
    { collection: "erp_events", index: { createdAt: -1 } },
    { collection: "data_changes", index: { at: -1 } },
    { collection: "data_changes", index: { entity: 1, at: -1 } },
    // Careers and media
    { collection: "applications", index: { jobId: 1, appliedAt: -1 } },
    { collection: "application_onboarding", index: { token: 1 } },
    { collection: "offboarding", index: { token: 1 } },
    { collection: "photos", index: { createdAt: -1 } },
    { collection: "meetings", index: { startAt: -1 } },
    { collection: "content_items", index: { clientId: 1, scheduledAt: 1 } },
    // Older records are looked up by their own `id`
    ...["clients", "users", "projects", "invoices", "quotations", "supportTickets", "inventory", "tasks", "services"].map((collection) => ({
      collection,
      index: { id: 1 } as Record<string, 1 | -1>,
    })),
    { collection: "inventory", index: { itemName: 1 } },
    { collection: "erp_events", index: { type: 1, createdAt: -1 } },
    { collection: "invoices", index: { "paymentHistory.receiptNo": 1 } },
    { collection: "invoices", index: { whatsapp_sent_at: -1 } },
    { collection: "payment_proofs", index: { createdAt: -1 } },
    { collection: "retainers", index: { clientId: 1, createdAt: -1 } },
    { collection: "milestones", index: { projectId: 1, kind: 1, order: 1 } },
    { collection: "users", index: { "passkeys.id": 1 } },
    { collection: "socialMediaAccounts", index: { clientId: 1, platform: 1 } },
    { collection: "ad_campaigns", index: { clientId: 1, createdAt: -1 } },
    { collection: "account_deletions", index: { product: 1, state: 1, purgeAt: 1 } },
    { collection: "agreements", index: { seq: -1 } },
    { collection: "aboutTeam", index: { order: 1 } },
    { collection: "brandLogos", index: { order: 1, createdAt: 1 } },
    { collection: "goals", index: { period: 1, createdAt: -1 } },
    { collection: "sops", index: { updatedAt: -1 } },
    { collection: "_trash", index: { deletedAt: -1 } },
    ...["campaigns", "emi", "social_plans", "photoGalleries", "portal_assets", "portal_passes", "onboardings", "nda_approvals", "brand_guides", "whatsapp_templates"].map(
      (collection) => ({ collection, index: { createdAt: -1 } as Record<string, 1 | -1> }),
    ),
  ];

  Promise.allSettled(
    specs.map((s) =>
      db
        .collection(s.collection)
        .createIndex(s.index, { background: true, ...(s.unique ? { unique: true } : {}) }),
    ),
  )
    .then((results) => {
      const failed = results.filter((r) => r.status === "rejected");
      if (failed.length > 0) {
        logger.warn("db-indexes", "ensure_partial", {
          durationMs: Date.now() - start,
          meta: { total: specs.length, failed: failed.length },
        });
      } else {
        logger.info("db-indexes", "ensure_complete", {
          durationMs: Date.now() - start,
          meta: { total: specs.length },
        });
      }
    })
    .catch((error) => {
      logger.error("db-indexes", "ensure_failed", { error });
    });
}
