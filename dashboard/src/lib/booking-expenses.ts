import { ObjectId, type Db } from "mongodb";
import { z } from "zod";
import { BookingConflictError } from "@/lib/booking-workflow";
import * as svc from "@/lib/services";

/** What a shoot costs us. Rent and outside people also become expenses; "other" lines are only a note on the booking. */
export const costsSchema = z.array(z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  kind: z.enum(["rent", "person", "other"]).default("other"),
  label: z.string().trim().min(1).max(120),
  /** Who the thing is rented from. */
  vendor: z.string().trim().max(120).default(""),
  phone: z.string().trim().max(20).default(""),
  amount: z.coerce.number().finite().nonnegative().max(100000000),
})).max(30);
export type BookingCost = z.infer<typeof costsSchema>[number];

/** Give new lines an id, so each keeps its own expense when it is edited later. A repeated id counts as new. */
export function withIds(costs: BookingCost[]) {
  const seen = new Set<string>();
  return costs.map((c) => {
    const id = c.id && !seen.has(c.id) ? c.id : new ObjectId().toHexString();
    seen.add(id);
    return { ...c, id };
  });
}

const toExpense = (c: BookingCost) => c.kind !== "other" && c.amount > 0;
const paid = (e: any) => !e.status || e.status === "paid";
const linked = (db: Db, bookingId: unknown) => db.collection("expenses").find({ sourceBookingId: String(bookingId) }).toArray();

/** A line whose expense is already paid is money spent: it can't be changed or removed from the booking. */
export async function assertPaidCostsKept(db: Db, booking: any, next: BookingCost[]) {
  const done = new Set((await linked(db, booking._id)).filter(paid).map((e) => e.sourceCostId));
  for (const old of (booking.costs || []) as BookingCost[]) {
    if (!old.id || !done.has(old.id)) continue;
    const now = next.find((c) => c.id === old.id);
    if (!now || now.kind !== old.kind || now.label !== old.label || now.amount !== old.amount)
      throw new BookingConflictError(`"${old.label}" is already marked paid in Expenses, so it cannot be changed here. Change it in Expenses first.`);
  }
}

/**
 * Make the Expenses list match the booking's rent and outside-people lines. New ones start as Pending; mark them paid in
 * Expenses. A removed line, or a cancelled booking, takes its unpaid expense to Trash. Safe to run again.
 */
export async function syncBookingExpenses(db: Db, booking: any, by: { createdBy: string; createdByName: string }) {
  const wanted: BookingCost[] = booking.status === "cancelled" ? [] : (booking.costs || []).filter(toExpense);
  const existing = await linked(db, booking._id);
  const byCost = new Map(existing.map((e) => [String(e.sourceCostId), e]));
  const now = new Date();
  const date = (booking.schedule || []).map((s: any) => String(s.date)).sort()[0] || now.toISOString().slice(0, 10);

  for (const c of wanted) {
    const old = byCost.get(c.id!);
    if (old && paid(old)) continue;
    const doc = {
      title: c.kind === "rent" ? `Rent: ${c.label} (${booking.title})` : `${c.label}, for shoot (${booking.title})`,
      category: c.kind === "rent" ? "equipment" : "freelancer",
      vendor: c.kind === "rent" ? c.vendor : c.label,
      amount: c.amount,
      note: [`Shoot of ${booking.clientName}`, c.phone && `Phone ${c.phone}`].filter(Boolean).join(". "),
      updatedAt: now,
    };
    if (old) await db.collection("expenses").updateOne({ _id: old._id }, { $set: doc });
    else await db.collection("expenses").insertOne({ ...doc, date, status: "pending", paymentMethod: "", reference: "", sourceBookingId: String(booking._id), sourceCostId: c.id, createdAt: now, ...by });
  }
  const keep = new Set(wanted.map((c) => c.id));
  for (const e of existing) if (!keep.has(e.sourceCostId) && e.status === "pending") await svc.softDeleteById("expenses", String(e._id));
}
