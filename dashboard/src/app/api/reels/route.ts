import { mediaChanged, mediaListResponse } from "@/lib/media-cache";
import { requireAuth } from "@/lib/require-auth";
import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { logger, withApiLogging } from "@/lib/logger";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: CORS });
}

export const GET = withApiLogging("reels", async function GET(request: Request) {
  try {
    return await mediaListResponse(request, "reels", CORS);
  } catch (e: any) {
    logger.error("reels", "list_failed", { error: e });
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
    );
  }
});

export async function POST(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const col = await svc.getCollection("reels");
    const toInsert = { ...body, createdAt: new Date() };
    const res = await col.insertOne(toInsert);
    mediaChanged("reels");
    return NextResponse.json(
      { ...toInsert, _id: res.insertedId },
      { status: 201, headers: CORS },
    );
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
    );
  }
}
