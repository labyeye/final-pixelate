import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "@/lib/mongodb";
import { requireRole } from "@/lib/require-auth";
import { writeAuditLog } from "@/lib/audit";
import {
  assertBookingResourcesAvailable,
  BookingConflictError,
} from "@/lib/booking-workflow";

const statusSchema = z.object({
  status: z.enum(["pending", "confirmed", "in_progress", "completed", "cancelled"]),
});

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
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid booking status" }, { status: 400 });
    }

    const db = await getDb();
    const bookings = db.collection("bookings");
    const bookingId = new ObjectId(id);
    const before = await bookings.findOne({ _id: bookingId });
    if (!before) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    if (
      before.status === "cancelled" &&
      parsed.data.status !== "cancelled"
    ) {
      return NextResponse.json(
        { error: "Cancelled bookings cannot be reactivated; create a new booking instead" },
        { status: 409 },
      );
    }

    if (parsed.data.status !== "cancelled") {
      await assertBookingResourcesAvailable(
        db,
        Array.isArray(before.schedule) ? before.schedule : [],
        bookingId,
      );
    }

    const updatedAt = new Date();
    await bookings.updateOne(
      { _id: bookingId },
      { $set: { status: parsed.data.status, updatedAt } },
    );

    if (parsed.data.status === "cancelled") {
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
    return NextResponse.json(after);
  } catch (error) {
    if (error instanceof BookingConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("PATCH /api/bookings/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to update booking" },
      { status: 500 },
    );
  }
}
