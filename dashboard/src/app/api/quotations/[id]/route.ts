import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { verifyToken } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { createQuotationJourneyEvent } from "@/lib/journey-helpers";
import { sendClientWelcome } from "@/lib/client-welcome";
import { requireAuth } from "@/lib/require-auth";
import { convertQuotation } from "@/lib/quote-accept";
import { signatureOf } from "@/lib/quotation-sign";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const quote = await svc.findById("quotations", id);
    if (!quote)
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    const signed = (quote as any).clientSignature && (await signatureOf(id));
    if (signed) return NextResponse.json({ ...quote, clientSignature: { name: signed.name, signedAt: signed.signedAt, image: `data:image/png;base64,${signed.image}` } });
    return NextResponse.json(quote);
  } catch (error: any) {
    console.error("Error fetching quotation:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch quotation" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await request.json();

    delete body.clientSignature; // only the sign page sets it

    const existing = await svc.findById("quotations", id);
    if ((existing as any)?.clientSignature && Object.keys(body).some((k) => k !== "status"))
      return NextResponse.json({ error: "The client has signed this quotation, so it cannot be edited. Please make a new one." }, { status: 409 });
    const prevStatus = (existing as any)?.status ?? "DRAFT";
    const newStatus = body.status ?? prevStatus;

    await svc.updateById("quotations", id, { ...body, updatedAt: new Date() });

    const updated = await svc.findById("quotations", id);

    if (
      updated &&
      (updated as any).clientId &&
      prevStatus === "DRAFT" &&
      newStatus !== "DRAFT"
    ) {
      try {
        const db = await getDb();

        const alreadyExists = await db.collection("journey_events").findOne({
          "metadata.quotationId": id,
        });
        if (!alreadyExists) {
          await createQuotationJourneyEvent(
            db,
            id,
            updated as Record<string, any>,
          );
        }
      } catch (journeyErr) {
        console.error(
          "Failed to auto-create journey event on update:",
          journeyErr,
        );
      }
    }

    // Approved -> project + advance invoice (once)
    let conversion = "";
    if (updated && newStatus === "APPROVED" && prevStatus !== "APPROVED") {
      conversion = await convertQuotation(id).catch((e) => `failed: ${e.message}`);
    }

    // Approved -> create the client's portal login (if missing) and email the welcome, once per quotation.
    if (updated && newStatus === "APPROVED" && prevStatus !== "APPROVED" && !(updated as any).welcomeSentAt) {
      let welcome = "";
      try {
        welcome = await sendClientWelcome(updated);
        if (welcome.includes("email sent")) await svc.updateById("quotations", id, { welcomeSentAt: new Date() });
      } catch (e: any) {
        console.error("Client welcome failed:", e);
        welcome = `failed: ${e.message}`;
      }
      return NextResponse.json({ ...updated, welcome, conversion });
    }

    return NextResponse.json({ ...updated, conversion });
  } catch (error: any) {
    console.error("Error updating quotation:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update quotation" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    const auth = request.headers.get("authorization") || "";
    const token = auth.replace(/^Bearer\s*/, "") || "";
    const decoded: any = verifyToken(token);
    if (!decoded)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (decoded.role !== "admin")
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const resolvedParams: any = await params;
    const id = resolvedParams.id;

    const ok = await svc.softDeleteById("quotations", id);
    if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting quotation:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete quotation" },
      { status: 500 },
    );
  }
}
