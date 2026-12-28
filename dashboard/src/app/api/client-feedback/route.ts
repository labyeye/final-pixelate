import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireRole } from "@/lib/require-auth";
import type { ReviewRow } from "@/lib/review-insights";

const DAY = 864e5;

/** Every rating we have or asked for: WhatsApp one-tap ratings, unanswered requests, and website reviews. */
export async function GET(request: Request) {
  const auth = requireRole(request as any, ["admin"]);
  if (auth.error) return auth.error;
  const db = await getDb();
  const [ratings, asked, reviews] = await Promise.all([
    db.collection("client_feedback").find({}).sort({ createdAt: -1 }).limit(1000).toArray(),
    db.collection("whatsapp_messages")
      .find({ feedbackFor: { $exists: true } })
      .project({ messageId: 1, phone: 1, contactName: 1, status: 1, failReason: 1, timestamp: 1, createdAt: 1, feedbackFor: 1 })
      .sort({ timestamp: -1 }).limit(1000).toArray(),
    db.collection("reviews").find({}).project({ photo: 0 }).sort({ createdAt: -1 }).limit(1000).toArray(),
  ]);

  // what they typed in the two days after rating, before their next rating
  const phones = [...new Set(ratings.map((r) => r.phone).filter(Boolean))];
  const texts = phones.length
    ? await db.collection("whatsapp_messages")
        .find({ phone: { $in: phones }, messageType: "received", metadata: "text", timestamp: { $gte: new Date(ratings[ratings.length - 1].createdAt) } })
        .project({ phone: 1, message: 1, timestamp: 1 }).sort({ timestamp: 1 }).toArray()
    : [];

  const rows: ReviewRow[] = [
    ...ratings.map((r): ReviewRow => {
      const from = new Date(r.createdAt).getTime();
      const next = Math.min(from + 2 * DAY, ...ratings.filter((o) => o.phone === r.phone && new Date(o.createdAt).getTime() > from).map((o) => new Date(o.createdAt).getTime()));
      const said = texts.filter((t) => t.phone === r.phone && new Date(t.timestamp).getTime() >= from && new Date(t.timestamp).getTime() < next);
      return { id: String(r._id), source: "whatsapp", name: r.clientName || r.phone, phone: r.phone, about: r.about || "", score: r.score, comment: said.map((t) => t.message).join("\n") || undefined, state: "answered", at: new Date(r.createdAt).toISOString() };
    }),
    ...asked.filter((m) => !ratings.some((r) => r.messageId === m.messageId)).map((m): ReviewRow => ({
      id: String(m._id), source: "whatsapp", name: m.contactName || m.phone, phone: m.phone, about: m.feedbackFor.about || "", score: null,
      state: m.status === "failed" ? "failed" : "waiting", failReason: m.failReason, at: new Date(m.timestamp ?? m.createdAt).toISOString(),
    })),
    ...reviews.map((r): ReviewRow => ({
      id: String(r._id), source: "website", name: r.name || "No name", about: [r.workDone, r.brand].filter(Boolean).join(" · "), score: Number(r.rating) || null,
      comment: r.message || undefined, state: "answered", at: new Date(r.createdAt ?? r._id.getTimestamp()).toISOString(),
    })),
  ];
  return NextResponse.json(rows.sort((a, b) => b.at.localeCompare(a.at)));
}
