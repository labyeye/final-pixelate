import { mediaChanged } from "@/lib/media-cache";
import { requireAuth } from "@/lib/require-auth";
import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { ObjectId } from "mongodb";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: CORS });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const col = await svc.getCollection("reels");
    const item = await col.findOne({ _id: new ObjectId(id) });
    return NextResponse.json(item, { headers: CORS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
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
    const col = await svc.getCollection("reels");
    const updates = { ...body, updatedAt: new Date() };
    const { acknowledged } = await col.updateOne(
      { _id: new ObjectId(id) },
      { $set: updates },
    );
    if (!acknowledged)
      return NextResponse.json(
        { error: "update failed" },
        { status: 500, headers: CORS },
      );
    mediaChanged("reels");
    const updated = await col.findOne({ _id: new ObjectId(id) });
    return NextResponse.json(updated, { headers: CORS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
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
    const ok = await svc.softDeleteById("reels", id);
    if (!ok)
      return NextResponse.json(
        { error: "delete failed" },
        { status: 500, headers: CORS },
      );
    mediaChanged("reels");
    return NextResponse.json({ success: true }, { headers: CORS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
    );
  }
}
