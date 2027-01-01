import { pageOf, withMore } from "@/lib/page-of";
import { getAgencySettings } from "@/lib/cached-data";
import { NextRequest, NextResponse } from "next/server";
import { creator } from "@/lib/created-by";
import * as svc from "@/lib/services";
import { generateQuotationId } from "@/lib/quotation-models";
import { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { createQuotationJourneyEvent } from "@/lib/journey-helpers";
import { requireAuth } from "@/lib/require-auth";

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const col = await svc.getCollection("quotations");
    const { searchParams } = new URL(request.url);
    const me = auth.decoded as any;
    if (me.role === "client" && !me.clientId) return NextResponse.json([]);
    const clientIdParam = me.role === "client" ? String(me.clientId) : searchParams.get("clientId");

    let filter: Record<string, any> = {};
    if (clientIdParam) {
      try {
        filter = {
          $or: [
            { clientId: new ObjectId(clientIdParam) },
            { clientId: clientIdParam },
          ],
        };
      } catch {
        filter = { clientId: clientIdParam };
      }
    }

    const { skip, limit } = pageOf(request);
    const quotations = await col.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).toArray();
    return withMore(NextResponse.json(quotations), quotations.length, limit);
  } catch (error: any) {
    console.error("Error fetching quotations:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch quotations" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const quotationData = await request.json();
    delete quotationData.clientSignature; // only the sign page sets it
    const col = await svc.getCollection("quotations");

    if (!quotationData.quoteId) {
      const lastQuote = await col.findOne({}, { sort: { createdAt: -1 } });
      const settings = await getAgencySettings();
      const prefix =
        settings?.quotationPrefix ?? `PXL-${new Date().getFullYear()}-`;
      const startNumber = settings?.quotationStartNumber ?? 1;

      quotationData.quoteId = generateQuotationId(
        lastQuote?.quoteId,
        prefix,
        startNumber,
      );
    }

    const newQuotation = {
      ...quotationData,
      status: quotationData.status || "DRAFT",
      date: quotationData.date || new Date(),
      timeline: quotationData.timeline || [],
      lineItems: quotationData.lineItems || [],
      services: quotationData.services || [],
      modules: quotationData.modules || [],
      scope: quotationData.scope || [],
      deliverables: quotationData.deliverables || [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await col.insertOne(Object.assign(newQuotation, await creator(auth)));

    const created = await col.findOne({ _id: result.insertedId });

    if (created && created.clientId && created.status !== "DRAFT") {
      try {
        const db = await getDb();
        await createQuotationJourneyEvent(
          db,
          String(result.insertedId),
          created,
        );
      } catch (journeyErr) {
        console.error("Failed to auto-create journey event:", journeyErr);
      }
    }

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    console.error("Error creating quotation:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create quotation" },
      { status: 500 },
    );
  }
}
