import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Context) {
  const auth = requireRole(request, ["admin", "staff"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const body = await request.json();
  delete body._id;
  delete body.createdAt;
  delete body.createdBy;
  const col = await svc.getCollection("sops");
  const filter = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { id };
  const current = await col.findOne(filter);
  if (!current) return NextResponse.json({ error: "SOP not found" }, { status: 404 });
  const updates = {
    ...body,
    version: Number(current.version || 1) + 1,
    updatedBy: String((auth.decoded as any).id),
    updatedAt: new Date(),
  };
  await col.updateOne(filter, { $set: updates });
  const history = await svc.getCollection("sop_history");
  await history.insertOne({
    sopId: id,
    before: current,
    changedBy: String((auth.decoded as any).id),
    changedAt: new Date(),
  });
  return NextResponse.json(await col.findOne(filter));
}
