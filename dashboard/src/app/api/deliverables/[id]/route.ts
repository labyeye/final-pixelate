import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Context) {
  const auth = requireRole(request, ["admin", "client", "staff", "project_manager"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const body = await request.json();
  const allowedStatus = ["draft", "internal-review", "client-review", "approved", "revision"];
  if (body.status && !allowedStatus.includes(body.status)) {
    return NextResponse.json({ error: "Invalid deliverable status" }, { status: 400 });
  }
  const role = String((auth.decoded as any).role);
  if (role === "client" && !["approved", "revision"].includes(body.status)) {
    return NextResponse.json({ error: "Client can only approve or request revision" }, { status: 403 });
  }
  const updates: Record<string, unknown> = {
    updatedBy: String((auth.decoded as any).id),
    updatedAt: new Date(),
  };
  if (body.status) updates.status = body.status;
  if (body.feedback !== undefined) updates.feedback = body.feedback;
  if (body.status === "approved") {
    updates.approvedBy = String((auth.decoded as any).id);
    updates.approvedAt = new Date();
  }
  if (body.status === "revision") {
    updates.revisionNo = zRevision(body.revisionNo);
  }
  const col = await svc.getCollection("deliverables");
  const filter = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { id };
  const result = await col.findOneAndUpdate(filter, { $set: updates }, { returnDocument: "after" });
  if (!result) return NextResponse.json({ error: "Deliverable not found" }, { status: 404 });
  return NextResponse.json(result);
}

function zRevision(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 1;
}
