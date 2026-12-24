import { mediaChanged, mediaListResponse } from "@/lib/media-cache";
import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { creator } from "@/lib/created-by";
import { requireRole } from "@/lib/require-auth";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: CORS });
}

export async function GET(request: Request) {
  try {
    return await mediaListResponse(request, "photos", CORS);
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
    );
  }
}

export async function POST(request: Request) {
  const auth = requireRole(request, ["admin", "staff"]);
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const doc = {
      title: body.title || "",
      description: body.description || "",
      category: body.category || "",
      thumbnailBase64: body.thumbnailBase64 || "",
      thumbnail: body.thumbnail || "",
      url: body.url || "",
      link: body.link || "",
      showOn: body.showOn || [],
      createdAt: new Date(),
      updatedAt: new Date(),
      ...(await creator(auth)),
    };
    const col = await svc.getCollection("photos");
    const res = await col.insertOne(doc);
    mediaChanged("photos");
    return NextResponse.json(
      { ...doc, _id: res.insertedId },
      { status: 201, headers: CORS },
    );
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
    );
  }
}
