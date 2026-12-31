import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import * as svc from "@/lib/services";
import { productConfig } from "@/lib/product-config";

const PRODUCTS = ["play", "transport"]; // Nest HR, Leads, Gym and Doc have their own older routes
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const same = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// A product pushes a support ticket here when it is raised, replied to or closed there.
// x-api-key = the same secret the dashboard uses to call that product.
export async function POST(request: NextRequest, { params }: { params: Promise<{ product: string }> }) {
  const { product } = await params;
  const secret = PRODUCTS.includes(product) ? productConfig(product)?.secret : "";
  if (!secret || !same(Buffer.from(request.headers.get("x-api-key") ?? "").toString("hex"), Buffer.from(secret).toString("hex")))
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const b = await request.json().catch(() => ({}));
  const sourceTicketId = text(b.ticketId, 40);
  if (!sourceTicketId) return NextResponse.json({ error: "ticketId is required" }, { status: 400 });
  try {
    const col = await svc.getCollection("supportTickets");
    const key = { source: product, sourceTicketId };
    const created = b.createdAt ? new Date(b.createdAt) : new Date();
    // Upsert, so pushing the same ticket twice changes nothing.
    await col.updateOne(
      key,
      {
        $setOnInsert: {
          ...key,
          ticketNumber: text(b.ticketNumber, 40),
          client: text(b.companyName, 200),
          submittedBy: text(b.submittedBy, 200),
          title: text(b.subject, 300),
          issueType: text(b.issueType, 60),
          priority: text(b.priority, 20) || "medium",
          description: text(b.description, 4000),
          status: "new",
          createdAt: isNaN(+created) ? new Date() : created,
          activity: [],
        },
      },
      { upsert: true },
    );
    const message = text(b.reply?.message, 4000);
    if (message)
      await col.updateOne(key, {
        $push: { activity: { type: "comment", user: text(b.reply.senderName, 80) || "Client", message, timestamp: new Date() } } as any,
        $set: { status: "new", updatedAt: new Date() }, // back on top of the inbox: the client is waiting again
      });
    else if (b.status === "closed") await col.updateOne(key, { $set: { status: "closed", updatedAt: new Date() } });
    return NextResponse.json({ crmTicketId: String((await col.findOne(key))?._id) }, { status: 201 });
  } catch (e: any) {
    console.error(`Could not store a ${product} support ticket:`, e);
    return NextResponse.json({ error: "Failed to store ticket" }, { status: 500 });
  }
}
