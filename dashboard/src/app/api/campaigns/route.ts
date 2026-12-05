import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";
import { requireRole } from "@/lib/require-auth";

export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const col = await svc.getCollection("campaigns");
    const campaigns = await col.find().sort({ createdAt: -1 }).toArray();
    const out = campaigns.map((c: any) => ({ ...c, _id: String(c._id) }));
    return NextResponse.json(out);
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = requireRole(request, ["admin", "marketing", "staff"]);
  if (auth.error) return auth.error;
  const body = await request.json();
  if (!body.name) {
    return NextResponse.json({ error: "Campaign name is required" }, { status: 400 });
  }
  const now = new Date();
  const col = await svc.getCollection("campaigns");
  const doc = {
    ...body,
    status: body.status || "draft",
    sent: Number(body.sent || 0),
    delivered: Number(body.delivered || 0),
    failed: Number(body.failed || 0),
    replied: Number(body.replied || 0),
    read: Number(body.read || 0),
    createdBy: String((auth.decoded as any).id),
    createdAt: now,
    updatedAt: now,
  };
  const result = await col.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}
