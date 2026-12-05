import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";
import { requireRole } from "@/lib/require-auth";
import { writeAuditLog } from "@/lib/audit";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const item = await svc.findById("invoices", id);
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
  const auth = requireRole(request, ["admin", "finance"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await request.json();
    const before = await svc.findById("invoices", id);
    delete body.invoiceNo;
    delete body._id;
    delete body.id;
    const updated = await svc.updateById("invoices", id, {
      ...body,
      updatedAt: new Date(),
    });
    await writeAuditLog({
      actorId: String((auth.decoded as any).id),
      action: "update",
      entityType: "invoice",
      entityId: id,
      before,
      after: updated,
    });
    return NextResponse.json(updated);
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const auth = requireRole(request, ["admin", "finance"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const ok = await svc.deleteById("invoices", id);
    if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}
