import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireRole } from "@/lib/require-auth";
import { planRows } from "@/lib/plan-shoots";

/** A client's own shoots and plan use. Only what they may see: no costs, notes, team or gear. */
export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["client"]);
  if (auth.error) return auth.error;
  const clientId = String((auth.decoded as any).clientId || "");
  if (!clientId) return NextResponse.json({ shoots: [], plans: [] });
  try {
    const db = await getDb();
    const [bookings, plans] = await Promise.all([
      db.collection("bookings").find({ clientId }).sort({ createdAt: -1 }).limit(200).toArray(),
      planRows(db, clientId),
    ]);
    const shoots = bookings.flatMap((b) =>
      (b.schedule || []).map((s: any, i: number) => ({
        id: `${b._id}-${i}`,
        title: String(b.title || ""),
        functionName: String(s.functionName || ""),
        type: b.shootType === "event" ? String(b.eventType || "Event") : "Social media",
        status: String(b.status || "pending"),
        date: String(s.date),
        startTime: String(s.startTime || ""),
        endTime: String(s.endTime || ""),
        venue: [s.venueName, s.venueAddress].filter(Boolean).join(", "),
      })),
    );
    return NextResponse.json(
      { shoots, plans: plans.filter((p) => p.monthly).map(({ planId, title, monthly, months }) => ({ planId, title, monthly, months })) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("GET /api/my/shoots failed:", error);
    return NextResponse.json({ error: "Your shoots could not be loaded" }, { status: 500 });
  }
}
