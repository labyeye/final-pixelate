import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { requireRole } from "@/lib/require-auth";
import { writeAuditLog } from "@/lib/audit";
import { createDraftInvoiceForBooking } from "@/lib/booking-workflow";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid booking id" }, { status: 400 });
    }
    const db = await getDb();
    const bookings = db.collection("bookings");
    const bookingId = new ObjectId(id);
    const booking = await bookings.findOne({ _id: bookingId });
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    if (booking.status === "cancelled") {
      return NextResponse.json(
        { error: "A cancelled booking cannot generate an invoice" },
        { status: 409 },
      );
    }

    if (booking.planUse === "included") {
      return NextResponse.json({ error: "This shoot is part of the client's monthly plan, so it has no invoice" }, { status: 409 });
    }

    const invoice = await createDraftInvoiceForBooking(db, booking);
    if (!invoice) {
      throw new Error("Invoice creation returned no invoice");
    }
    await bookings.updateOne(
      { _id: bookingId },
      {
        $set: {
          invoiceId: String(invoice._id),
          invoiceNo: String(invoice.invoiceNo || invoice.id || ""),
          invoiceStatus: "created",
          invoiceError: null,
          updatedAt: new Date(),
        },
      },
    );
    try {
      await writeAuditLog({
        actorId: String((auth.decoded as any).id),
        action: "create",
        entityType: "booking_invoice",
        entityId: String(invoice._id),
        after: { bookingId: id, invoiceNo: invoice.invoiceNo },
      });
    } catch (auditError) {
      console.error("Failed to audit booking invoice generation:", auditError);
    }
    return NextResponse.json(invoice, { status: 201 });
  } catch (error) {
    console.error("POST /api/bookings/[id]/invoice failed:", error);
    return NextResponse.json(
      { error: "Failed to generate the booking invoice" },
      { status: 500 },
    );
  }
}
