import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";

// Receives ticket data pushed from NestDoc when a support ticket is created
// or updated there. Mirrors /api/nestleads/support-tickets.
export async function POST(request: NextRequest) {
  const apiKey = request.headers.get("x-api-key");
  if (!apiKey || apiKey !== process.env.NESTCARE_CRM_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      nestdocTicketId,
      ticketNumber,
      companyName,
      submittedBy,
      subject,
      issueType,
      priority,
      description,
      status,
      createdAt,
    } = body;

    if (!nestdocTicketId) {
      return NextResponse.json(
        { error: "nestdocTicketId is required" },
        { status: 400 }
      );
    }

    const col = await svc.getCollection("supportTickets");

    // Follow-up comment from the clinic on an existing ticket
    if (body.reply?.message) {
      await col.updateOne(
        { nestdocTicketId },
        {
          $push: { activity: { type: "comment", user: body.reply.senderName || companyName || "Clinic", message: String(body.reply.message).slice(0, 4000), timestamp: new Date() } } as any,
          $set: { status: "new" },
        }
      );
      return NextResponse.json(await col.findOne({ nestdocTicketId }));
    }

    // Upsert so duplicate pushes from NestDoc are idempotent
    await col.updateOne(
      { nestdocTicketId },
      {
        $setOnInsert: {
          nestdocTicketId,
          ticketNumber,
          source: "nestdoc",
          client: companyName,
          submittedBy,
          title: subject,
          issueType,
          priority: priority || "medium",
          description,
          status: status || "new",
          createdAt: createdAt ? new Date(createdAt) : new Date(),
          activity: [],
        },
      },
      { upsert: true }
    );

    if (status === "closed") await col.updateOne({ nestdocTicketId }, { $set: { status, updatedAt: new Date() } });

    const ticket = await col.findOne({ nestdocTicketId });
    return NextResponse.json(ticket, { status: 201 });
  } catch (error: any) {
    console.error("Error receiving NestDoc support ticket:", error);
    return NextResponse.json(
      { error: error.message || "Failed to store ticket" },
      { status: 500 }
    );
  }
}
