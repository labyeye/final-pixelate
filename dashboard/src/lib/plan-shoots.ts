import { ObjectId, type Db } from "mongodb";
import { planMonths, suggestMonthly, type PlanRow } from "@/lib/plan-usage";

/** Approved social plans with their use so far; one client's only when clientId is given. */
export async function planRows(db: Db, clientId?: string): Promise<PlanRow[]> {
  const plans: any[] = await db.collection("social_plans").find({ status: "APPROVED", ...(clientId && { clientId }) }).sort({ createdAt: -1 }).toArray();
  if (!plans.length) return [];
  const clientIds = [...new Set(plans.map((p) => String(p.clientId)))].filter((id) => ObjectId.isValid(id));
  const [bookings, clients] = await Promise.all([
    db.collection("bookings").find({ planId: { $in: plans.map((p) => String(p._id)) } }).project({ planId: 1, planUse: 1, status: 1, "schedule.date": 1, reelsDone: 1 }).toArray(),
    db.collection("clients").find({ _id: { $in: clientIds.map((id) => new ObjectId(id)) } }).project({ name: 1, businessName: 1 }).toArray(),
  ]);
  const names = new Map(clients.map((c) => [String(c._id), String(c.businessName || c.name || "Client")]));
  return plans.map((p) => ({
    planId: String(p._id),
    code: String(p.planId || ""),
    title: String(p.title || ""),
    clientId: String(p.clientId),
    clientName: names.get(String(p.clientId)) || "Client",
    monthly: p.monthly || null,
    suggested: suggestMonthly(p.deliverables),
    months: p.monthly ? planMonths(p.monthly, bookings.filter((b) => b.planId === String(p._id))) : [],
  }));
}
