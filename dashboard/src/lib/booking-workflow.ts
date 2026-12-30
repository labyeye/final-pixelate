import { randomUUID } from "node:crypto";
import { ObjectId, type Db } from "mongodb";
import * as services from "@/lib/services";

type ScheduleSlot = {
  date: string;
  startTime?: string;
  endTime?: string;
  teamMemberIds: string[];
  inventoryItems: Array<{ inventoryId: string; quantity: number }>;
};

type BookingResourceLock = {
  _id: string;
  lockId: string;
  lockedUntil: Date;
};

function slotMinutes(slot: ScheduleSlot): [number, number] {
  const toMinutes = (time: string | undefined, fallback: number) => {
    if (!time) return fallback;
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };
  return [toMinutes(slot.startTime, 0), toMinutes(slot.endTime, 24 * 60)];
}

export function scheduleSlotsOverlap(a: ScheduleSlot, b: ScheduleSlot) {
  if (a.date !== b.date) return false;
  const [aStart, aEnd] = slotMinutes(a);
  const [bStart, bEnd] = slotMinutes(b);
  return aStart < bEnd && bStart < aEnd;
}

async function withResourceLocks<T>(
  db: Db,
  resourceKeys: string[],
  action: () => Promise<T>,
): Promise<T> {
  const locks = db.collection<BookingResourceLock>("booking_resource_locks");
  const lockId = randomUUID();
  const acquired: string[] = [];

  try {
    for (const resourceKey of resourceKeys) {
      const now = new Date();
      const lockedUntil = new Date(now.getTime() + 60_000);
      const existing = await locks.findOneAndUpdate(
        {
          _id: resourceKey,
          $or: [
            { lockedUntil: { $lte: now } },
            { lockedUntil: { $exists: false } },
          ],
        },
        { $set: { lockId, lockedUntil } },
        { returnDocument: "after" },
      );
      if (existing) {
        acquired.push(resourceKey);
        continue;
      }

      try {
        await locks.insertOne({
          _id: resourceKey,
          lockId,
          lockedUntil,
        });
        acquired.push(resourceKey);
      } catch (error) {
        if ((error as any)?.code === 11000) {
          throw new BookingConflictError(
            "A booking is currently reserving one of the selected resources. Please retry.",
          );
        }
        throw error;
      }
    }

    return await action();
  } finally {
    for (const resourceKey of acquired) {
      try {
        await locks.deleteOne({ _id: resourceKey, lockId });
      } catch (error) {
        console.error("Failed to release booking resource lock:", resourceKey, error);
      }
    }
  }
}

export function withBookingResourceLocks<T>(
  db: Db,
  schedule: ScheduleSlot[],
  action: () => Promise<T>,
  extraKeys: string[] = [],
) {
  const resourceKeys = Array.from(
    new Set([
      ...extraKeys,
      ...schedule.flatMap((slot) =>
        slot.teamMemberIds.map((id) => `member:${id}`),
      ),
      ...schedule.flatMap((slot) =>
        slot.inventoryItems.map((item) => `inventory:${item.inventoryId}`),
      ),
    ]),
  ).sort();
  return withResourceLocks(db, resourceKeys, action);
}

export function withInventoryResourceLock<T>(
  db: Db,
  inventoryId: string,
  action: () => Promise<T>,
) {
  return withResourceLocks(db, [`inventory:${inventoryId}`], action);
}

export async function assertBookingResourcesAvailable(
  db: Db,
  schedule: ScheduleSlot[],
  excludeBookingId?: ObjectId,
) {
  const inventoryIds = Array.from(
    new Set(schedule.flatMap((slot) => slot.inventoryItems.map((item) => item.inventoryId))),
  );
  const memberIds = Array.from(
    new Set(schedule.flatMap((slot) => slot.teamMemberIds)),
  );
  const resourceQueries: Record<string, unknown>[] = [];
  if (inventoryIds.length) {
    resourceQueries.push({
      "schedule.inventoryItems.inventoryId": { $in: inventoryIds },
    });
  }
  if (memberIds.length) {
    resourceQueries.push({ "schedule.teamMemberIds": { $in: memberIds } });
  }

  const bookingQuery: Record<string, unknown> = {
    status: { $nin: ["cancelled", "CANCELLED", "completed", "COMPLETED"] },
  };
  if (excludeBookingId) bookingQuery._id = { $ne: excludeBookingId };
  if (resourceQueries.length) bookingQuery.$or = resourceQueries;

  const existingBookings = resourceQueries.length
    ? await db
        .collection("bookings")
        .find(bookingQuery)
        .project({ schedule: 1 })
        .toArray()
    : [];
  const inventory = await db
    .collection("inventory")
    .find({ _id: { $in: inventoryIds.map((id) => new ObjectId(id)) } })
    .project({ itemName: 1, quantityAvailable: 1 })
    .toArray();
  const inventoryById = new Map(
    inventory.map((item) => [String(item._id), item]),
  );
  const members = await db
    .collection("users")
    .find({
      _id: { $in: memberIds.map((id) => new ObjectId(id)) },
      jobRole: { $exists: true, $ne: "" },
    })
    .project({ name: 1 })
    .toArray();
  const memberNames = new Map(
    members.map((member) => [String(member._id), String(member.name || "Team member")]),
  );

  for (let slotIndex = 0; slotIndex < schedule.length; slotIndex += 1) {
    const slot = schedule[slotIndex];
    for (const memberId of slot.teamMemberIds) {
      const overlapsExisting = existingBookings.some((booking) =>
        (Array.isArray(booking.schedule) ? booking.schedule : []).some(
          (existingSlot: ScheduleSlot) =>
            existingSlot.teamMemberIds?.includes(memberId) &&
            scheduleSlotsOverlap(slot, existingSlot),
        ),
      );
      const overlapsWithinBooking = schedule.some(
        (otherSlot, otherIndex) =>
          otherIndex !== slotIndex &&
          otherSlot.teamMemberIds.includes(memberId) &&
          scheduleSlotsOverlap(slot, otherSlot),
      );
      if (overlapsExisting || overlapsWithinBooking) {
        throw new BookingConflictError(
          `${memberNames.get(memberId) || "A team member"} is already assigned during this time.`,
        );
      }
    }

    for (const selection of slot.inventoryItems) {
      const item = inventoryById.get(selection.inventoryId);
      if (!item) {
        throw new BookingValidationError("Selected inventory item was not found.");
      }
      const overlappingRequested = schedule.reduce((sum, otherSlot) => {
        if (!scheduleSlotsOverlap(slot, otherSlot)) return sum;
        const selected = otherSlot.inventoryItems.find(
          (candidate) => candidate.inventoryId === selection.inventoryId,
        );
        return sum + Number(selected?.quantity || 0);
      }, 0);
      const alreadyReserved = existingBookings.reduce((sum, booking) => {
        const overlapping = (Array.isArray(booking.schedule) ? booking.schedule : [])
          .filter((existingSlot: ScheduleSlot) => scheduleSlotsOverlap(slot, existingSlot))
          .reduce((slotSum: number, existingSlot: ScheduleSlot) => {
            const selected = existingSlot.inventoryItems?.find(
              (candidate) => candidate.inventoryId === selection.inventoryId,
            );
            return slotSum + Number(selected?.quantity || 0);
          }, 0);
        return sum + overlapping;
      }, 0);
      const available = Number(item.quantityAvailable || 0);
      if (alreadyReserved + overlappingRequested > available) {
        throw new BookingConflictError(
          `${item.itemName || "Selected equipment"} does not have enough quantity for this time.`,
        );
      }
    }
  }
}

export async function getMaxReservedInventoryQuantity(
  db: Db,
  inventoryId: string,
) {
  const bookings = await db
    .collection("bookings")
    .find({
      status: { $nin: ["cancelled", "CANCELLED", "completed", "COMPLETED"] },
      "schedule.inventoryItems.inventoryId": inventoryId,
    })
    .project({ schedule: 1 })
    .toArray();
  const eventsByDate = new Map<string, Array<{ minute: number; delta: number }>>();

  for (const booking of bookings) {
    for (const slot of (Array.isArray(booking.schedule) ? booking.schedule : []) as ScheduleSlot[]) {
      const selection = slot.inventoryItems?.find(
        (item) => item.inventoryId === inventoryId,
      );
      if (!selection || Number(selection.quantity) <= 0) continue;
      const [start, end] = slotMinutes(slot);
      const events = eventsByDate.get(slot.date) || [];
      events.push({ minute: start, delta: Number(selection.quantity) });
      events.push({ minute: end, delta: -Number(selection.quantity) });
      eventsByDate.set(slot.date, events);
    }
  }

  let maximum = 0;
  for (const events of eventsByDate.values()) {
    events.sort((a, b) => a.minute - b.minute || a.delta - b.delta);
    let active = 0;
    for (const event of events) {
      active += event.delta;
      maximum = Math.max(maximum, active);
    }
  }
  return maximum;
}

export class BookingConflictError extends Error {
  status = 409;
}

export class BookingValidationError extends Error {
  status = 400;
}

export async function ensureBookingIndexes(db: Db) {
  await Promise.all([
    db.collection("bookings").createIndex(
      { bookingNo: 1 },
      {
        unique: true,
        partialFilterExpression: { bookingNo: { $type: "string" } },
        name: "booking_number_unique",
      },
    ),
    db.collection("invoices").createIndex(
      { sourceBookingId: 1 },
      {
        unique: true,
        partialFilterExpression: { sourceBookingId: { $type: "string" } },
        name: "invoice_source_booking_unique",
      },
    ),
  ]);
}

export async function createDraftInvoiceForBooking(
  db: Db,
  booking: Record<string, any>,
) {
  await ensureBookingIndexes(db);
  const invoices = db.collection("invoices");
  const sourceBookingId = String(booking._id);
  const existing = await invoices.findOne({ sourceBookingId });
  if (existing) {
    if (["DRAFT", "draft"].includes(String(existing.status || ""))) {
      await invoices.updateOne(
        { _id: existing._id },
        {
          $set: {
            balance: Number(booking.totalAmount),
            bookingId: sourceBookingId,
            projectId: booking.projectId || null,
          },
        },
      );
      return (await invoices.findOne({ _id: existing._id })) || existing;
    }
    return existing;
  }

  const invoiceItems = booking.items.map((item: any) => ({
    description: item.description || item.name,
    hsnCode: item.hsnCode || "998314",
    quantity: Number(item.quantity),
    price: Number(item.rate),
    unit: "Nos",
    discount: 0,
    amount: Number(item.amount),
  }));
  const created = await services.createInvoice({
    sourceBookingId,
    bookingId: sourceBookingId,
    bookingNo: booking.bookingNo,
    projectId: booking.projectId || null,
    clientId: booking.clientId,
    clientName: booking.clientName,
    clientAddress: booking.clientAddress || "",
    clientCity: booking.clientCity || "",
    clientState: booking.clientState || "",
    clientPin: booking.clientPin || "",
    clientGst: booking.clientGst || "",
    title: booking.title,
    lineItems: invoiceItems,
    amount: Number(booking.subtotal),
    discount: Number(booking.discount),
    tax: Number(booking.tax),
    applyGst: Number(booking.gstRate) > 0,
    gstPercent: Number(booking.gstRate),
    status: "DRAFT",
    dueDate: booking.dueDate || "",
    createdAt: new Date(booking.createdAt || Date.now()),
    inventoryItems: [],
  });
  await invoices.updateOne(
    { _id: created._id },
    {
      $set: {
        balance: Number(booking.totalAmount),
        bookingId: sourceBookingId,
        sourceBookingId,
        projectId: booking.projectId || null,
      },
    },
  );
  return await invoices.findOne({ _id: created._id });
}
