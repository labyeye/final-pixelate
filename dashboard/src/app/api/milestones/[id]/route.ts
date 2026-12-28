import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Context) {
  const auth = requireRole(request, ["admin", "staff", "project_manager", "client"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const body = await request.json();
  const role = String((auth.decoded as any).role).toLowerCase();
  const allowed = ["planned", "in-progress", "submitted", "approved", "revision", "paid"];
  if (body.status && !allowed.includes(body.status)) {
    return NextResponse.json({ error: "Invalid milestone status" }, { status: 400 });
  }
  if (role === "client" && !["approved", "revision"].includes(body.status)) {
    return NextResponse.json({ error: "Client can only approve or request revision" }, { status: 403 });
  }
  const updates: Record<string, unknown> = {
    updatedBy: String((auth.decoded as any).id),
    updatedAt: new Date(),
  };
  if (body.status) updates.status = body.status;
  if (body.status === "approved") {
    updates.approvedByClientAt = new Date();
  }
  if (body.amount !== undefined) updates.amount = Number(body.amount);
  if (body.invoiceId !== undefined) updates.invoiceId = body.invoiceId;
  const col = await svc.getCollection("milestones");
  const filter = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { id };
  if (((await col.findOne(filter)) as any)?.kind === "work")
    return NextResponse.json({ error: "Use the project page to check this milestone" }, { status: 409 });
  const result = await col.findOneAndUpdate(filter, { $set: updates }, { returnDocument: "after" });
  if (!result) return NextResponse.json({ error: "Milestone not found" }, { status: 404 });

  if (body.status === "approved") {
    const milestone = result as any;
    if (milestone.amount > 0 && !milestone.invoiceId) {
      const invoice = await svc.createInvoice({
        clientId: milestone.clientId || null,
        projectId: milestone.projectId,
        milestoneId: id,
        title: milestone.title,
        amount: milestone.amount,
        status: "PENDING",
        createdBy: String((auth.decoded as any).id),
      });
      await col.updateOne(filter, { $set: { invoiceId: String(invoice._id || invoice.id), updatedAt: new Date() } });
      (result as any).invoiceId = String(invoice._id || invoice.id);
    }
  }
  return NextResponse.json(result);
}
