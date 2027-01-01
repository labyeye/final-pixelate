import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAuth } from "@/lib/require-auth";
import { getDb } from "@/lib/mongodb";
import { quotationPdf } from "@/lib/quotation-sign";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { quotationId } = await request.json();
    if (!quotationId) {
      return NextResponse.json({ error: "quotationId required" }, { status: 400 });
    }

    const db = await getDb();

    let quotation: any = null;
    try {
      quotation = await db.collection("quotations").findOne({ _id: new ObjectId(quotationId) });
    } catch {
      quotation = await db.collection("quotations").findOne({ _id: quotationId as any });
    }
    if (!quotation) {
      return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
    }

    const { bytes: pdfBytes, filename } = await quotationPdf(quotation);

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "X-Filename": filename,
        "Content-Length": String(pdfBytes.length),
      },
    });
  } catch (e: any) {
    console.error("generate-quotation-pdf error:", e);
    return NextResponse.json({ error: e.message || "PDF generation failed" }, { status: 500 });
  }
}
