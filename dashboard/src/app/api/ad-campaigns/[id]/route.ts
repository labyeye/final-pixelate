import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Context) {
  const auth = requireRole(request, ["admin", "marketing", "staff"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const body = await request.json();
  delete body._id;
  delete body.createdAt;
  delete body.createdBy;
  const updates: Record<string, unknown> = {
    ...body,
    updatedBy: String((auth.decoded as any).id),
    updatedAt: new Date(),
  };
  for (const key of ["spend", "leads", "revenue", "budget"]) {
    if (updates[key] !== undefined) updates[key] = Number(updates[key]);
  }
  const col = await svc.getCollection("ad_campaigns");
  const filter = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { id };
  const result = await col.findOneAndUpdate(filter, { $set: updates }, { returnDocument: "after" });
  if (!result) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  return NextResponse.json(result);
}
