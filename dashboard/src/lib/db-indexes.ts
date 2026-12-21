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
    { collection: "expenses", index: { date: -1, createdAt: -1 } },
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
    { collection: "projects", index: { status: 1, createdAt: -1 } },
    { collection: "projects", index: { clientId: 1 } },
    { collection: "clients", index: { name: 1 } },
    // Users & Audit Logs
    { collection: "users", index: { email: 1 } },
    { collection: "users", index: { jobRole: 1, name: 1 } },
    { collection: "audit_logs", index: { at: -1 } },
    { collection: "audit_logs", index: { entityType: 1, entityId: 1 } },
    // Reels & Work Gallery
    { collection: "reels", index: { createdAt: -1 } },
    { collection: "workGallery", index: { showOn: 1, createdAt: -1 } },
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
