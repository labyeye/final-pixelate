import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";
import { ObjectId } from "mongodb";

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const col = await svc.getCollection("notifications");
  const items = await col.find({ userId: String((auth.decoded as any).id), readAt: null }).sort({ createdAt: -1 }).limit(100).toArray();
  return NextResponse.json(items);
}

export async function PATCH(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const body = await request.json().catch(() => ({}));
  const col = await svc.getCollection("notifications");
  if (body.all) {
    await col.updateMany({ userId: String((auth.decoded as any).id), readAt: null }, { $set: { readAt: new Date() } });
  } else if (body.id) {
    const filter = ObjectId.isValid(String(body.id))
      ? { _id: new ObjectId(String(body.id)), userId: String((auth.decoded as any).id) }
      : { id: String(body.id), userId: String((auth.decoded as any).id) };
    await col.updateOne(filter, { $set: { readAt: new Date() } });
  } else {
    return NextResponse.json({ error: "id or all is required" }, { status: 400 });
  }
  return NextResponse.json({ success: true });
}
