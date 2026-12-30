import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "@/lib/mongodb";
import { requireRole } from "@/lib/require-auth";
import { costsSchema, syncBookingExpenses, withIds } from "@/lib/booking-expenses";
import { creator } from "@/lib/created-by";
import { planRows } from "@/lib/plan-shoots";
import { planRoomError, shootDays } from "@/lib/plan-usage";
import { writeAuditLog } from "@/lib/audit";
import {
  assertBookingResourcesAvailable,
  BookingConflictError,
  BookingValidationError,
  createDraftInvoiceForBooking,
  ensureBookingIndexes,
  withBookingResourceLocks,
} from "@/lib/booking-workflow";

const inventorySelectionSchema = z.object({
  inventoryId: z.string().regex(/^[a-f\d]{24}$/i),
  quantity: z.coerce.number().int().min(1).max(100),
});

const isValidDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

const scheduleSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(isValidDate),
  startTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")),
  endTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")),
  functionName: z.string().trim().max(120).default(""),
  venueName: z.string().trim().max(160).default(""),
  venueAddress: z.string().trim().max(500).default(""),
  teamMemberIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(30),
  inventoryItems: z.array(inventorySelectionSchema).max(30),
}).superRefine((slot, context) => {
  if (Boolean(slot.startTime) !== Boolean(slot.endTime)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Add both a start and end time, or leave both blank.",
      path: ["endTime"],
    });
  }
  if (slot.startTime && slot.endTime && slot.endTime <= slot.startTime) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "End time must be after start time.",
      path: ["endTime"],
    });
  }
  if (new Set(slot.teamMemberIds).size !== slot.teamMemberIds.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "A team member can only be selected once per slot.",
      path: ["teamMemberIds"],
    });
  }
  const inventoryIds = slot.inventoryItems.map((item) => item.inventoryId);
  if (new Set(inventoryIds).size !== inventoryIds.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "An inventory item can only be selected once per slot.",
      path: ["inventoryItems"],
    });
  }
});

const createBookingSchema = z.object({
  clientId: z.string().regex(/^[a-f\d]{24}$/i),
  projectId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
  title: z.string().trim().min(2).max(160),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(isValidDate).or(z.literal("")).optional(),
  schedule: z.array(scheduleSchema).min(1).max(20),
  items: z.array(z.object({
    name: z.string().trim().min(1).max(160),
    description: z.string().trim().max(500).default(""),
    hsnCode: z.string().trim().max(20).default(""),
    quantity: z.coerce.number().finite().positive().max(10000),
    rate: z.coerce.number().finite().nonnegative().max(100000000),
  })).min(1).max(30),
  discount: z.coerce.number().finite().nonnegative().max(100000000).default(0),
  gstRate: z.coerce.number().finite().min(0).max(100).default(0),
  notes: z.string().trim().max(2000).default(""),
  isDemo: z.boolean().default(false),
  costs: costsSchema.default([]),
  shootType: z.enum(["social", "event"]).default("social"),
  eventType: z.string().trim().max(80).default(""),
  /** "included": uses up a shoot of this social plan, no invoice. "extra": on top of the plan, invoiced as usual. */
  planId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
  planUse: z.enum(["included", "extra"]).default("included"),
});

const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export async function GET(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;

  try {
    const db = await getDb();
    const bookings = await db
      .collection("bookings")
      .find({})
      .sort({ createdAt: -1 })
      .limit(500)
      .toArray();
    return NextResponse.json(bookings, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/bookings failed:", error);
    return NextResponse.json(
      { error: "Failed to load bookings" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
    }
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid booking details", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const schedule = input.schedule.map((slot) => ({
      ...slot,
      teamMemberIds: Array.from(new Set(slot.teamMemberIds)),
      inventoryItems: slot.inventoryItems.map((selection) => ({
        ...selection,
        inventoryId: selection.inventoryId.toLowerCase(),
      })),
    }));
    const db = await getDb();
    const clients = db.collection("clients");
    const client = await clients.findOne({ _id: new ObjectId(input.clientId) });
    if (!client) {
      return NextResponse.json({ error: "Selected client was not found" }, { status: 404 });
    }

    let project: Record<string, any> | null = null;
    if (input.projectId) {
      project = await db.collection("projects").findOne({
        _id: new ObjectId(input.projectId),
      });
      if (!project) {
        return NextResponse.json({ error: "Selected project was not found" }, { status: 404 });
      }
      if (String(project.clientId ?? project.client ?? "") !== input.clientId) {
        return NextResponse.json(
          { error: "The selected project does not belong to this client" },
          { status: 400 },
        );
      }
    }

    const allMemberIds = Array.from(
      new Set(schedule.flatMap((slot) => slot.teamMemberIds)),
    );
    const allInventoryIds = Array.from(
      new Set(schedule.flatMap((slot) => slot.inventoryItems.map((item) => item.inventoryId))),
    );
    const [teamMembers, inventoryItems] = await Promise.all([
      db.collection("users").find({
        _id: { $in: allMemberIds.map((id) => new ObjectId(id)) },
        jobRole: { $exists: true, $ne: "" },
      }).project({ name: 1, jobRole: 1 }).toArray(),
      db.collection("inventory").find({
        _id: { $in: allInventoryIds.map((id) => new ObjectId(id)) },
      }).project({ itemName: 1, category: 1, quantityAvailable: 1, unit: 1 }).toArray(),
    ]);
    if (teamMembers.length !== allMemberIds.length) {
      return NextResponse.json(
        { error: "One or more selected team members are unavailable" },
        { status: 400 },
      );
    }

    const memberById = new Map(
      teamMembers.map((member) => [String(member._id), member]),
    );
    const inventoryById = new Map(
      inventoryItems.map((item) => [String(item._id), item]),
    );
    const included = !!input.planId && input.planUse === "included";
    // checked again under the lock below, so two people can't both take the last shoot
    const checkPlan = async () => {
      if (!input.planId) return;
      const plan = (await planRows(db, input.clientId)).find((p) => p.planId === input.planId!.toLowerCase());
      if (!plan?.monthly || input.shootType !== "social" || input.isDemo) throw new BookingValidationError("This booking cannot be put on that plan. Refresh the page and try again.");
      const problem = included && planRoomError(plan.monthly, plan.months, shootDays(schedule));
      if (problem) throw new BookingConflictError(problem);
    };
    await checkPlan();
    const bookingItems = input.items.map((item) => ({
      ...item,
      ...(included && { rate: 0 }),
      amount: included ? 0 : roundMoney(item.quantity * item.rate),
    }));
    const subtotal = roundMoney(
      bookingItems.reduce((sum, item) => sum + item.amount, 0),
    );
    if (!included && input.discount > subtotal) {
      return NextResponse.json(
        { error: "Discount cannot be greater than the service subtotal" },
        { status: 400 },
      );
    }
    const discount = included ? 0 : input.discount;
    const taxable = roundMoney(subtotal - discount);
    const tax = roundMoney(taxable * (input.gstRate / 100));
    const totalAmount = roundMoney(taxable + tax);
    // a free demo has nothing to bill, and a plan shoot is paid by the monthly fee
    const needsInvoice = !included && !(input.isDemo && totalAmount === 0);
    const bookingId = new ObjectId();
    const createdAt = new Date();
    const booking = {
      _id: bookingId,
      bookingNo: `BK-${createdAt.getFullYear()}-${bookingId.toHexString().toUpperCase()}`,
      clientId: input.clientId,
      clientName: String(client.name || "Client"),
      clientAddress: String(client.address || ""),
      clientCity: String(client.city || ""),
      clientState: String(client.state || ""),
      clientPin: String(client.pin || ""),
      clientGst: String(client.gst || client.gstin || client.gstNumber || ""),
      projectId: input.projectId || null,
      projectTitle: project ? String(project.title || "") : "",
      title: input.title,
      dueDate: input.dueDate || "",
      schedule: schedule.map((slot) => ({
        ...slot,
        teamMembers: slot.teamMemberIds.map((memberId) => {
          const member = memberById.get(memberId);
          return {
            memberId,
            name: String(member?.name || "Team member"),
            jobRole: String(member?.jobRole || ""),
          };
        }),
        inventoryItems: slot.inventoryItems.map((selection) => {
          const item = inventoryById.get(selection.inventoryId);
          if (!item) throw new BookingValidationError("Selected inventory item was not found.");
          if (selection.quantity > Number(item.quantityAvailable || 0)) {
            throw new BookingConflictError(
              `${item.itemName || "Selected equipment"} does not have enough quantity.`,
            );
          }
          return {
            ...selection,
            itemName: String(item.itemName || "Inventory item"),
            category: String(item.category || ""),
            unit: String(item.unit || "pcs"),
          };
        }),
      })),
      items: bookingItems,
      subtotal,
      discount,
      gstRate: input.gstRate,
      tax,
      totalAmount,
      status: "pending",
      invoiceId: null,
      invoiceNo: null,
      invoiceStatus: needsInvoice ? "pending" : "not_needed",
      isDemo: input.isDemo,
      shootType: input.shootType,
      eventType: input.shootType === "event" ? input.eventType : "",
      ...(input.isDemo && { demoOutcome: "waiting" }),
      ...(input.planId && { planId: input.planId.toLowerCase(), planUse: input.planUse }),
      costs: withIds(input.costs),
      notes: input.notes,
      createdBy: String((auth.decoded as any).id),
      createdAt,
      updatedAt: createdAt,
    };

    await ensureBookingIndexes(db);
    await withBookingResourceLocks(db, schedule, async () => {
      await checkPlan();
      await assertBookingResourcesAvailable(db, schedule);
      await db.collection("bookings").insertOne(booking);
    }, included ? [`plan:${booking.planId}`] : []);
    // the booking is saved: a failure here is reported, and saving its costs again repairs it
    const expensesSaved = await creator(auth).then((by) => syncBookingExpenses(db, booking, by)).then(() => true, (e) => (console.error("Booking expenses not saved:", bookingId, e), false));
    if (!needsInvoice) {
      await writeAuditLog({ actorId: String((auth.decoded as any).id), action: "create", entityType: "booking", entityId: String(bookingId), after: booking })
        .catch((e) => console.error("Failed to audit booking creation:", e));
      return NextResponse.json({ ...booking, expensesSaved }, { status: 201 });
    }
    try {
      const invoice = await createDraftInvoiceForBooking(db, booking);
      if (!invoice) throw new Error("Invoice creation returned no invoice");
      await db.collection("bookings").updateOne(
        { _id: bookingId },
        {
          $set: {
            invoiceId: String(invoice._id),
            invoiceNo: String(invoice.invoiceNo || invoice.id || ""),
            invoiceStatus: "created",
            updatedAt: new Date(),
          },
        },
      );
      try {
        await writeAuditLog({
          actorId: String((auth.decoded as any).id),
          action: "create",
          entityType: "booking",
          entityId: String(bookingId),
          after: { ...booking, invoiceId: String(invoice._id) },
        });
      } catch (auditError) {
        console.error("Failed to audit booking creation:", auditError);
      }
      return NextResponse.json(
        { ...booking, invoiceId: String(invoice._id), invoiceNo: invoice.invoiceNo, invoiceStatus: "created", expensesSaved },
        { status: 201 },
      );
    } catch (error) {
      if ((error as any)?.code === 11000) {
        const existingInvoice = await db.collection("invoices").findOne({
          sourceBookingId: String(bookingId),
        });
        if (existingInvoice) {
          await db.collection("bookings").updateOne(
            { _id: bookingId },
            {
              $set: {
                invoiceId: String(existingInvoice._id),
                invoiceNo: String(existingInvoice.invoiceNo || existingInvoice.id || ""),
                invoiceStatus: "created",
                invoiceError: null,
                updatedAt: new Date(),
              },
            },
          );
          return NextResponse.json(
            {
              ...booking,
              invoiceId: String(existingInvoice._id),
              invoiceNo: existingInvoice.invoiceNo,
              invoiceStatus: "created",
            },
            { status: 201 },
          );
        }
      }
      console.error("Draft invoice generation failed for booking:", bookingId, error);
      await db.collection("bookings").updateOne(
        { _id: bookingId },
        {
          $set: {
            invoiceStatus: "failed",
            invoiceError: "Draft invoice generation failed; retry is available.",
            updatedAt: new Date(),
          },
        },
      );
      return NextResponse.json(
        {
          error: "Booking was saved, but its draft invoice could not be generated.",
          bookingId: String(bookingId),
          invoiceRetryAvailable: true,
          expensesSaved,
        },
        { status: 503 },
      );
    }
  } catch (error) {
    if (error instanceof BookingConflictError || error instanceof BookingValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    console.error("POST /api/bookings failed:", error);
    return NextResponse.json(
      { error: "Failed to create booking" },
      { status: 500 },
    );
  }
}
