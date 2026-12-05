import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";
import { getDb } from "@/lib/mongodb";
import {
  BookingConflictError,
  getMaxReservedInventoryQuantity,
  withInventoryResourceLock,
} from "@/lib/booking-workflow";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const item = await svc.findById("inventory", id);
    if (!item)
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(item);
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await request.json();
    if (
      body.quantityAvailable !== undefined &&
      (!Number.isFinite(Number(body.quantityAvailable)) ||
        Number(body.quantityAvailable) < 0)
    ) {
      return NextResponse.json(
        { error: "Available quantity must be a non-negative number" },
        { status: 400 },
      );
    }

    const db = await getDb();
    const result = await withInventoryResourceLock(db, id, async () => {
      if (body.quantityAvailable !== undefined) {
        const reserved = await getMaxReservedInventoryQuantity(db, id);
        if (Number(body.quantityAvailable) < reserved) {
          return {
            conflict: true as const,
            reserved,
          };
        }
      }
      return {
        conflict: false as const,
        updated: await svc.updateInventory(id, body),
      };
    });
    if (result.conflict) {
      return NextResponse.json(
        {
          error: `Quantity cannot be lower than the ${result.reserved} units already reserved for active bookings`,
        },
        { status: 409 },
      );
    }
    return NextResponse.json(result.updated);
  } catch (e: any) {
    if (e instanceof BookingConflictError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    console.error("PUT /api/inventory/[id] failed:", e);
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const db = await getDb();
    const result = await withInventoryResourceLock(db, id, async () => {
      const reserved = await getMaxReservedInventoryQuantity(db, id);
      if (reserved > 0) return { deleted: false, reserved };
      return {
        deleted: await svc.deleteInventory(id),
        reserved: 0,
      };
    });
    if (result.reserved > 0) {
      return NextResponse.json(
        {
          error: `This item cannot be deleted while ${result.reserved} units are reserved for active bookings`,
        },
        { status: 409 },
      );
    }
    if (!result.deleted) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (e: any) {
    if (e instanceof BookingConflictError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    console.error("DELETE /api/inventory/[id] failed:", e);
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}
