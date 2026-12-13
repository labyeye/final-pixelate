import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/mongodb";
import { requireAuth } from "@/lib/require-auth";
import { logWaSent } from "@/lib/wa-log";

function digitsOnly(raw: string): string {
  return String(raw ?? "").replace(/\D/g, "");
}

function phoneVariants(raw: string): string[] {
  const d = digitsOnly(raw);
  if (!d) return [];
  const last10 = d.slice(-10);
  return Array.from(new Set([d, last10, `91${last10}`]));
}

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const db = await getDb();
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get("phone");
    const status = searchParams.get("status");

    const query: any = {};
    if (phone) {
      const variants = phoneVariants(phone);
      query.phone = variants.length > 1 ? { $in: variants } : phone;
    }
    if (status) {
      query.status = status;
    }

    const messages = await db
      .collection("whatsapp_messages")
      .find(query)
      .sort({ timestamp: phone ? 1 : -1 })
      .limit(200)
      .toArray();

    // Group conversations sorted newest-first so $first gets the actual latest message
    const rawConvos = await db
      .collection("whatsapp_messages")
      .aggregate([
        { $sort: { timestamp: -1 } },
        {
          $group: {
            _id: "$phone",
            phone: { $first: "$phone" },
            names: { $push: "$contactName" },
            lastMessage: { $first: "$message" },
            lastType: { $first: "$messageType" },
            lastStatus: { $first: "$status" },
            lastTemplate: { $first: "$templateName" },
            lastAttachment: { $first: "$attachment" },
            lastTimestamp: { $first: "$timestamp" },
            lastInboundAt: {
              $max: {
                $cond: [{ $eq: ["$messageType", "received"] }, "$timestamp", null],
              },
            },
            unreadCount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$messageType", "received"] },
                      { $in: ["$status", ["received", "unread"]] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            messageCount: { $sum: 1 },
          },
        },
        { $sort: { lastTimestamp: -1 } },
        { $limit: 200 },
      ])
      .toArray();

    // Enrich missing contact names from clients collection
    const clients = await db
      .collection("clients")
      .find({}, { projection: { name: 1, businessName: 1, phone: 1, whatsapp: 1 } })
      .toArray();
    const clientByLast10 = new Map<string, string>();
    for (const c of clients) {
      const displayName = (c.businessName || c.name || "").trim();
      if (!displayName) continue;
      for (const p of [c.phone, c.whatsapp]) {
        const d = digitsOnly(String(p || ""));
        if (d.length >= 10) clientByLast10.set(d.slice(-10), displayName);
      }
    }

    const conversations = rawConvos.map((c: any) => {
      const pickedName =
        (Array.isArray(c.names)
          ? c.names.find((n: any) => typeof n === "string" && n.trim() && n.trim().toLowerCase() !== "unknown")
          : null) ||
        clientByLast10.get(digitsOnly(c.phone).slice(-10)) ||
        null;
      const windowOpen =
        !!c.lastInboundAt && Date.now() - new Date(c.lastInboundAt).getTime() < 24 * 3600_000;
      const { names: _drop, ...rest } = c;
      return { ...rest, contactName: pickedName, windowOpen };
    });

    const windowOpen = phone
      ? messages.some(
          (m: any) =>
            m.messageType === "received" &&
            Date.now() - new Date(m.timestamp).getTime() < 24 * 3600_000,
        )
      : false;

    return NextResponse.json({
      success: true,
      messages,
      conversations,
      windowOpen,
    });
  } catch (error: any) {
    console.error("Failed to fetch messages:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { phone } = await request.json();
    const variants = phoneVariants(phone);
    if (!variants.length) {
      return NextResponse.json({ error: "phone is required" }, { status: 400 });
    }
    const db = await getDb();
    await db.collection("whatsapp_messages").updateMany(
      { phone: { $in: variants }, messageType: "received", status: { $in: ["received", "unread"] } },
      { $set: { status: "read", updatedAt: new Date() } },
    );
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const rawPhone = String(body?.phone || "");
    let digits = digitsOnly(rawPhone);
    if (digits.length === 10) digits = `91${digits}`;
    const text = String(body?.text || body?.message || "").trim();

    if (!digits || !text) {
      return NextResponse.json(
        { error: "phone and text are required" },
        { status: 400 },
      );
    }

    const accessToken = process.env.META_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const apiVersion = process.env.WHATSAPP_API_VERSION ?? "v21.0";

    if (!accessToken || !phoneNumberId) {
      return NextResponse.json(
        { error: "WhatsApp credentials are not configured." },
        { status: 500 },
      );
    }

    const res = await fetch(
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: digits,
          type: "text",
          text: { body: text },
        }),
      },
    );

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { error: (data as any)?.error?.message || "WhatsApp reply failed" },
        { status: res.status >= 500 ? 502 : 422 },
      );
    }

    const messageId = (data as any)?.messages?.[0]?.id ?? null;
    await logWaSent({
      phone: digits,
      messageId,
      contactName: body?.contactName ?? null,
      message: text,
    });

    return NextResponse.json({ success: true, messageId });
  } catch (error: any) {
    console.error("Failed to send/save message:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
