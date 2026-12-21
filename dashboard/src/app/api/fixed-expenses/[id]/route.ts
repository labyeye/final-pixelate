import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const item = await svc.findById("fixedExpenses", id);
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

export async function PUT(request: Request, { params }: RouteContext) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await request.json();
    const update: Record<string, any> = { updatedAt: new Date() };
    const allowed = [
      "title",
      "amount",
      "category",
      "vendor",
      "paymentMethod",
      "note",
      "logo",
      "active",
    ];
    for (const key of allowed) {
      if (key in body) {
        update[key] = key === "amount" ? Number(body[key] || 0) : body[key];
      }
    }
    const updated = await svc.updateById("fixedExpenses", id, update);
    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    // Keep linked expense entries' logo in sync when logo is updated on the template
    if ("logo" in update && typeof update.logo === "string") {
      const expensesCol = await svc.getCollection("expenses");
      await expensesCol.updateMany(
        { fixedExpenseId: String(id) },
        { $set: { photo: update.logo, updatedAt: new Date() } },
      );
    }
    return NextResponse.json(updated);
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const ok = await svc.softDeleteById("fixedExpenses", id);
    if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}
