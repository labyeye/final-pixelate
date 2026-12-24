import { mediaChanged, mediaListResponse } from "@/lib/media-cache";
import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  try {
    return await mediaListResponse(request, "blogs", CORS_HEADERS);
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS_HEADERS },
    );
  }
}

export async function POST(request: Request) {
  const auth = requireRole(request, ["admin", "marketing", "staff"]);
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const col = await svc.getCollection("blogs");
    const res = await col.insertOne({ ...body, createdAt: new Date() });
    mediaChanged("blogs");
    return NextResponse.json(
      { ...body, _id: res.insertedId },
      { status: 201, headers: CORS_HEADERS },
    );
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS_HEADERS },
    );
  }
}
