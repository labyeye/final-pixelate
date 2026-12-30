(async () => {})();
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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const item = await svc.findById("workGallery", id);
    return NextResponse.json(item || {}, { headers: CORS_HEADERS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS_HEADERS },
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireRole(request, ["admin", "marketing", "staff"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await request.json();
    delete body.createdAt; delete body.createdBy; delete body.createdByName;
    console.debug("[api/work-gallery/[id]] PUT body:", body);
    const updated = await svc.updateById("workGallery", id, {
      ...body,
      updatedAt: new Date(),
    });
    console.debug("[api/work-gallery/[id]] updated doc from DB:", updated);

    const merged = { ...(updated || {}), ...(body || {}) };
    return NextResponse.json(merged, { headers: CORS_HEADERS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS_HEADERS },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const auth = _request.headers.get("authorization") || "";
    const token = auth.replace("Bearer ", "");
    const { verifyToken } = await import("@/lib/auth");
    const decoded: any = verifyToken(token);
    if (!decoded)
      return new NextResponse(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
        headers: CORS_HEADERS,
      });
    if (decoded.role !== "admin")
      return new NextResponse(JSON.stringify({ error: "forbidden" }), {
        status: 403,
        headers: CORS_HEADERS,
      });
    const deleted = await svc.deleteById("workGallery", id);
    if (!deleted)
      return NextResponse.json(
        { error: "Item not found or already deleted" },
        { status: 404, headers: CORS_HEADERS },
      );
    return NextResponse.json({ success: true }, { headers: CORS_HEADERS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS_HEADERS },
    );
  }
}
