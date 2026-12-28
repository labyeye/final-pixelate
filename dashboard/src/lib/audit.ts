import { getDb } from "@/lib/mongodb";
import { logger } from "@/lib/logger";

export async function writeAuditLog(input: {
  actorId?: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  ip?: string;
}) {
  const db = await getDb();
  await db.collection("audit_logs").insertOne({
    actorId: input.actorId || null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    before: input.before ?? null,
    after: input.after ?? null,
    ip: input.ip || null,
    at: new Date(),
  });
  logger.info("audit", input.action, {
    userId: input.actorId,
    meta: { entityType: input.entityType, entityId: input.entityId, ip: input.ip || null },
  });
}
