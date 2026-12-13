import { NextRequest, NextResponse } from "next/server";
import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { ObjectId } from "mongodb";
import { requireAuth } from "@/lib/require-auth";
import { getDb } from "@/lib/mongodb";
import { QuotationPDFDocument } from "@/components/quotations/quotation-pdf-document";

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

    let client: any = null;
    if (quotation.clientId) {
      try {
        client = await db.collection("clients").findOne({ _id: new ObjectId(quotation.clientId) });
      } catch {
        client = await db.collection("clients").findOne({ _id: quotation.clientId as any });
      }
    }

    const settings =
      (await db.collection("agencySettings").findOne({})) ||
      (await db.collection("settings").findOne({}));

    const pdfBuffer = await renderToBuffer(
      React.createElement(QuotationPDFDocument, {
        quotation,
        client,
        settings,
      }) as any,
    );

    const safeTitle = ((quotation.title || "Quotation") as string).replace(/[^a-zA-Z0-9-_]/g, "-");
    const filename = `${quotation.quoteId || quotationId}-${safeTitle}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "X-Filename": filename,
        "Content-Length": String(pdfBuffer.length),
      },
    });
  } catch (e: any) {
    console.error("generate-quotation-pdf error:", e);
    return NextResponse.json({ error: e.message || "PDF generation failed" }, { status: 500 });
  }
}
