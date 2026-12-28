import { NextResponse } from "next/server";
import { isMediaName, mediaListResponse } from "@/lib/media-cache";

const CORS = { "Access-Control-Allow-Origin": "*" };

/** Reels, blogs or photos for the website: small list with image links, served from the saved copy. */
export async function GET(request: Request, { params }: { params: Promise<{ collection: string }> }) {
  const { collection } = await params;
  if (!isMediaName(collection)) return NextResponse.json({ error: "not found" }, { status: 404, headers: CORS });
  try {
    return await mediaListResponse(request, collection, CORS);
  } catch {
    return NextResponse.json({ error: "not available right now" }, { status: 503, headers: CORS });
  }
}
