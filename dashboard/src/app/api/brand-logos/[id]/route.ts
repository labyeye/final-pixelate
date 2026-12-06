import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";
import { BRAND_LOGO_CATEGORY_VALUES } from "@/lib/brand-logo-categories";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: CORS_HEADERS });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireRole(request, ["admin", "staff"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await request.json();
    const patch: any = { updatedAt: new Date() };
    if (typeof body.name === "string") {
      if (!body.name.trim()) throw new Error("Company name is required");
      patch.name = body.name.trim().slice(0, 120);
    }
    if (typeof body.image === "string") {
      if (!/^data:image\/|^https?:\/\//.test(body.image)) throw new Error("Invalid image");
      if (body.image.length > 1_500_000) throw new Error("Logo image is too large");
      patch.image = body.image;
    }
    if (Array.isArray(body.categories)) {
      patch.categories = body.categories
        .map(String)
        .filter((c: string) => BRAND_LOGO_CATEGORY_VALUES.includes(c));
    }
    if (typeof body.active === "boolean") patch.active = body.active;
    if (Number.isFinite(Number(body.order)) && body.order !== undefined) patch.order = Number(body.order);
    const updated = await svc.updateById("brandLogos", id, patch);
    return NextResponse.json(updated || patch, { headers: CORS_HEADERS });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || String(e) }, { status: 400, headers: CORS_HEADERS });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireRole(request, ["admin", "staff"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    await svc.deleteById("brandLogos", id);
    return NextResponse.json({ success: true }, { headers: CORS_HEADERS });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || String(e) }, { status: 500, headers: CORS_HEADERS });
  }
}
