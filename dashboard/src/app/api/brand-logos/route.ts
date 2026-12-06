import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";
import { BRAND_LOGO_CATEGORY_VALUES } from "@/lib/brand-logo-categories";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, Cache-Control, X-Requested-With",
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: CORS_HEADERS });
}

// Public: the website calls GET /api/brand-logos?category=attendance
// Without ?category (admin) every logo is returned, including inactive ones (?all=1).
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const category = url.searchParams.get("category");
    const all = url.searchParams.get("all") === "1";
    const col = await svc.getCollection("brandLogos");
    const filter: any = {};
    if (category) {
      filter.categories = category;
      filter.active = { $ne: false };
    } else if (!all) {
      filter.active = { $ne: false };
    }
    const items = await col.find(filter).sort({ order: 1, createdAt: 1 }).toArray();
    return NextResponse.json(items, {
      headers: {
        ...CORS_HEADERS,
        "Cache-Control": category
          ? "public, s-maxage=60, stale-while-revalidate=300"
          : "no-store",
      },
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS_HEADERS },
    );
  }
}

function clean(body: any) {
  const name = String(body?.name || "").trim().slice(0, 120);
  const image = String(body?.image || "");
  const categories = (Array.isArray(body?.categories) ? body.categories : [])
    .map(String)
    .filter((c: string) => BRAND_LOGO_CATEGORY_VALUES.includes(c));
  if (!name) throw new Error("Company name is required");
  if (!/^data:image\/|^https?:\/\//.test(image)) throw new Error("Logo image is required");
  if (image.length > 1_500_000) throw new Error("Logo image is too large");
  return {
    name,
    image,
    categories,
    active: body?.active !== false,
    order: Number.isFinite(Number(body?.order)) ? Number(body.order) : 0,
  };
}

export async function POST(request: Request) {
  const auth = requireRole(request, ["admin", "staff"]);
  if (auth.error) return auth.error;
  try {
    const data = clean(await request.json());
    const col = await svc.getCollection("brandLogos");
    const last = await col.find({}).sort({ order: -1 }).limit(1).toArray();
    const order = data.order || ((last[0] as any)?.order ?? 0) + 1;
    const doc = { ...data, order, createdAt: new Date() };
    const res = await col.insertOne(doc as any);
    return NextResponse.json({ ...doc, _id: res.insertedId }, { status: 201, headers: CORS_HEADERS });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || String(e) }, { status: 400, headers: CORS_HEADERS });
  }
}
