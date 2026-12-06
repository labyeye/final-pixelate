(async () => {})();
import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { verifyToken } from "@/lib/auth";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "10");
    const approved = searchParams.get("approved");

    const col = await svc.getCollection("reviews");
    const filter: any = {};
    if (approved !== null && approved !== undefined) {
      filter.approved = approved === "true";
    }

    const reviews = await col
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();

    const token = (request.headers.get("authorization") || "").replace("Bearer ", "");
    const isStaff = !!token && !!verifyToken(token);
    const out = reviews.map((r: any) => {
      const { email, ...pub } = r;
      return { ...(isStaff ? r : pub), _id: String(r._id) };
    });
    return NextResponse.json(out, { headers: CORS_HEADERS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS_HEADERS },
    );
  }
}

const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const hits = new Map<string, number[]>(); // ponytail: per-instance limiter, move to Mongo if running several instances

export async function POST(request: Request) {
  try {
    const ip = (request.headers.get("x-forwarded-for") || "?").split(",")[0].trim();
    const token = (request.headers.get("authorization") || "").replace("Bearer ", "");
    const isStaff = !!token && !!verifyToken(token); // team adding a client's review from the dashboard
    const recent = (hits.get(ip) || []).filter((t) => Date.now() - t < 3600_000);
    if (!isStaff && recent.length >= 5) {
      return NextResponse.json({ error: "Too many reviews. Try again later." }, { status: 429, headers: CORS_HEADERS });
    }
    const b = await request.json();
    const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
    const rating = Number(b.rating);
    const doc: any = {
      name: str(b.name, 80),
      email: str(b.email, 120),
      brand: str(b.brand, 120),
      workDone: str(b.workDone, 80),
      message: str(b.message, 1500),
      rating: Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : 5,
    };
    if (!doc.name || !doc.message) {
      return NextResponse.json({ error: "Name and testimonial are required" }, { status: 400, headers: CORS_HEADERS });
    }
    if (b.photo) {
      if (typeof b.photo !== "string" || b.photo.length > 150_000 || !PHOTO_RE.test(b.photo)) {
        return NextResponse.json({ error: "Photo must be a small JPG, PNG or WebP image" }, { status: 400, headers: CORS_HEADERS });
      }
      doc.photo = b.photo;
    }
    if (!isStaff) {
      recent.push(Date.now());
      hits.set(ip, recent);
    }
    const col = await svc.getCollection("reviews");
    const res = await col.insertOne({ ...doc, createdAt: new Date(), approved: isStaff && b.approved === true });
    return NextResponse.json({ _id: String(res.insertedId) }, { status: 201, headers: CORS_HEADERS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS_HEADERS },
    );
  }
}
