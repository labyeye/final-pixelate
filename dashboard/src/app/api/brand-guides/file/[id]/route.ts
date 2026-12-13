import { NextRequest, NextResponse } from "next/server";
import { readBrandGuidePdf } from "@/lib/brand-guide-storage";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, { headers: CORS });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const found = await readBrandGuidePdf(`/api/brand-guides/file/${id}`);
    if (!found) {
      return NextResponse.json({ error: "PDF not found" }, { status: 404, headers: CORS });
    }

    const safeName = found.filename.replace(/[^a-zA-Z0-9._-]/g, "-");
    return new NextResponse(Buffer.from(found.buffer), {
      status: 200,
      headers: {
        ...CORS,
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${safeName}"`,
        "Content-Length": String(found.buffer.length),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err: any) {
    console.error("[brand-guides/file]", err);
    return NextResponse.json(
      { error: err.message || "Failed to read PDF" },
      { status: 500, headers: CORS },
    );
  }
}
