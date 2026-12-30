import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "@/lib/mongodb";
import { requireRole } from "@/lib/require-auth";
import { writeAuditLog } from "@/lib/audit";
import { tellClient } from "@/lib/wa-text";
import { assertPaidCostsKept, costsSchema, syncBookingExpenses, withIds } from "@/lib/booking-expenses";
import { creator } from "@/lib/created-by";
import { notifyShootTeam } from "@/lib/shoot-team";
import { askFeedback } from "@/lib/client-feedback";
import {
  assertBookingResourcesAvailable,
  BookingConflictError,
  BookingValidationError,
  withBookingResourceLocks,
} from "@/lib/booking-workflow";

const patchSchema = z.object({
  status: z.enum(["pending", "confirmed", "in_progress", "completed", "cancelled"]).optional(),
  costs: costsSchema.optional(),
  demoOutcome: z.enum(["waiting", "converted", "lost"]).optional(),
  reelsDone: z.number().int().min(0).max(500).optional(),
  /** The people on each slot, in slot order. Sending the same people again retries messages that did not go out. */
  team: z.array(z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(30)).max(20).optional(),
}).refine((b) => b.status || b.costs || b.demoOutcome || b.team || b.reelsDone !== undefined);

/** Put other people on the slots, checking that they are free at that time. */
async function changeTeam(db: Awaited<ReturnType<typeof getDb>>, booking: any, team: string[][]) {
  if (["cancelled", "completed"].includes(booking.status)) throw new BookingConflictError(`The team of a ${booking.status} booking cannot be changed`);
  if (team.length !== booking.schedule?.length) throw new BookingValidationError("Send the team for every slot of this booking");
  const ids = [...new Set(team.flat())];
  const users = await db.collection("users").find({ _id: { $in: ids.map((id) => new ObjectId(id)) }, jobRole: { $exists: true, $ne: "" } }).project({ name: 1, jobRole: 1 }).toArray();
  if (users.length !== ids.length) throw new BookingValidationError("One or more selected team members are unavailable");
  const byId = new Map(users.map((u) => [String(u._id), u]));
  const schedule = booking.schedule.map((slot: any, i: number) => {
    const teamMemberIds = [...new Set(team[i])];
    return { ...slot, teamMemberIds, teamMembers: teamMemberIds.map((id) => ({ memberId: id, name: String(byId.get(id)?.name || "Team member"), jobRole: String(byId.get(id)?.jobRole || "") })) };
  });
  await withBookingResourceLocks(db, schedule, async () => {
    await assertBookingResourcesAvailable(db, schedule, booking._id);
    await db.collection("bookings").updateOne({ _id: booking._id }, { $set: { schedule, updatedAt: new Date() } });
  });
}

/** Demo shoots only: tell the client once when it is confirmed, and ask for feedback once when it is done. */
async function messageDemoClient(db: Awaited<ReturnType<typeof getDb>>, booking: any, status: string): Promise<boolean | undefined> {
  if (!booking.isDemo || (status !== "confirmed" && status !== "completed")) return undefined;
  const flag = status === "confirmed" ? "confirmSentAt" : "feedbackAskedAt";
  const claim = await db.collection("bookings").updateOne({ _id: booking._id, [flag]: { $exists: false } }, { $set: { [flag]: new Date() } });
  if (!claim.modifiedCount) return undefined;

  const clientId = String(booking.clientId || "");
  let sent = false;
  if (status === "completed") {
    sent = await askFeedback({ kind: "booking", refId: String(booking._id), about: `the demo shoot "${booking.title}"`, clientId });
  } else {
    const slot = booking.schedule?.[0] || {};
    const day = new Date(`${slot.date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
    const when = slot.startTime ? `${day}, ${slot.startTime} to ${slot.endTime}` : day;
    const venue = [slot.venueName, slot.venueAddress].filter(Boolean).join(", ") || "We will confirm the venue with you";
    sent = await tellClient(
      clientId,
      `Your demo shoot with Pixelate Nest is confirmed 🎬\n\nWhen: ${when}\nWhere: ${venue}\n\nPlease keep your products and location ready. Reply here if you need to change anything.\n\n— Pixelate Nest`,
      "demo_shoot_confirmed",
      [when, venue],
    ).catch(() => false);
  }
  // nothing went out: let the next status change try again
  if (!sent) await db.collection("bookings").updateOne({ _id: booking._id }, { $unset: { [flag]: "" } });
  return sent;
}

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid booking id" }, { status: 400 });
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
    }
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid booking update" }, { status: 400 });
    }

    const db = await getDb();
    const bookings = db.collection("bookings");
    const bookingId = new ObjectId(id);
    const before = await bookings.findOne({ _id: bookingId });
    if (!before) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    const { status, demoOutcome, team, reelsDone } = parsed.data;
    const costs = parsed.data.costs && withIds(parsed.data.costs);
    if (costs) await assertPaidCostsKept(db, before, costs);
    if (
      status &&
      before.status === "cancelled" &&
      status !== "cancelled"
    ) {
      return NextResponse.json(
        { error: "Cancelled bookings cannot be reactivated; create a new booking instead" },
        { status: 409 },
      );
    }

    if (status && status !== "cancelled") {
      await assertBookingResourcesAvailable(
        db,
        Array.isArray(before.schedule) ? before.schedule : [],
        bookingId,
      );
    }

    if (team) await changeTeam(db, before, team.map((ids) => ids.map((memberId) => memberId.toLowerCase())));

    const updatedAt = new Date();
    await bookings.updateOne(
      { _id: bookingId },
      { $set: { ...(status && { status }), ...(costs && { costs }), ...(demoOutcome && { demoOutcome }), ...(reelsDone !== undefined && { reelsDone }), updatedAt } },
    );

    if (status === "cancelled") {
      await db.collection("invoices").updateOne(
        {
          sourceBookingId: String(bookingId),
          status: { $in: ["DRAFT", "draft"] },
        },
        { $set: { status: "CANCELLED", updatedAt } },
      );
      await bookings.updateOne(
        { _id: bookingId },
        { $set: { invoiceStatus: "cancelled", updatedAt } },
      );
    }

    const after = await bookings.findOne({ _id: bookingId });
    if (costs || status === "cancelled") await syncBookingExpenses(db, after, await creator(auth));
    try {
      await writeAuditLog({
        actorId: String((auth.decoded as any).id),
        action: "update",
        entityType: "booking",
        entityId: id,
        before,
        after,
      });
    } catch (auditError) {
      console.error("Failed to audit booking status update:", auditError);
    }
    const notified = status && status !== before.status ? await messageDemoClient(db, after, status) : undefined;
    const teamNotice = after && (team || (status && status !== before.status)) ? await notifyShootTeam(db, after) : undefined;
    return NextResponse.json({ ...after, notified, teamNotice });
  } catch (error) {
    if (error instanceof BookingConflictError || error instanceof BookingValidationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("PATCH /api/bookings/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to update booking" },
      { status: 500 },
    );
  }
}
