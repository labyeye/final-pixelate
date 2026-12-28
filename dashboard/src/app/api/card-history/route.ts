import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/require-auth";

// Some cards show numbers nobody keeps a history of (MRR, active users …). One value a day is stored here so they
// can show a trend too. One document per card: { _id: "nest-hr/subscriptions:mrr", days: { "2026-12-29": 1200 } }
type CardHistory = { _id: string; days: Record<string, number> };

const Body = z.object({ cards: z.record(z.string().regex(/^[\w/-]+:[\w-]+$/).max(120), z.number().finite()) });

/** yyyy-mm-dd in India, whatever the server's clock is set to. */
const dayKey = (time: number) => new Date(time).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  if (String((auth.decoded as any)?.role).toLowerCase() === "client") return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  const cards = parsed.success ? Object.entries(parsed.data.cards) : [];
  if (!cards.length || cards.length > 60) return NextResponse.json({ error: "Invalid cards" }, { status: 400 });

  const col = (await getDb()).collection<CardHistory>("card_history");
  const now = Date.now();
  await col.bulkWrite(
    cards.map(([key, value]) => ({ updateOne: { filter: { _id: key }, update: { $set: { [`days.${dayKey(now)}`]: value } }, upsert: true } })),
    { ordered: false },
  );
  const docs = await col.find({ _id: { $in: cards.map(([key]) => key) } }).toArray();

  const week = Array.from({ length: 8 }, (_, i) => dayKey(now - (7 - i) * 86_400_000));
  const history: Record<string, number[]> = {};
  for (const doc of docs) {
    const known = Object.keys(doc.days).sort();
    const points: number[] = [];
    // a day nobody opened the page keeps the value of the day before
    for (const day of week) {
      const last = known.filter((d) => d <= day).pop();
      if (last) points.push(doc.days[last]);
    }
    history[doc._id] = points;
  }
  return NextResponse.json(history);
}
