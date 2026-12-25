import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";
import { createEvent, deleteEvent, getEvent, GoogleError } from "@/lib/google-calendar";
import { attendeesOf, canSee, MeetingSchema } from "@/lib/meetings";

// ?sync=1 also reads the latest accept / decline replies from Google for meetings not yet closed
export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const me = auth.decoded as any;
  const col = await svc.getCollection("meetings");
  const all = await col.find({}).sort({ startAt: -1 }).limit(300).toArray();
  const mine = all.filter((m) => canSee(m, me));
  let syncError = "";
  if (new URL(request.url).searchParams.get("sync") === "1") {
    const updates: any[] = [];
    for (const m of mine.filter((x) => x.status === "scheduled").slice(0, 30)) {
      try {
        const attendees = attendeesOf(await getEvent(m.googleEventId), m.attendees.map((a: any) => a.email));
        updates.push({ updateOne: { filter: { _id: m._id }, update: { $set: { attendees } } } });
        m.attendees = attendees;
      } catch (e: any) {
        syncError = e.message;
        break;
      }
    }
    if (updates.length) await col.bulkWrite(updates);
  }
  return NextResponse.json({ meetings: mine, syncError });
}

export async function POST(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const me = auth.decoded as any;
  const parsed = MeetingSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid meeting" }, { status: 400 });
  const { emails: raw, ...data } = parsed.data;
  const emails = Array.from(new Set(raw));
  try {
    const event = await createEvent({ ...data, emails });
    const doc = {
      ...data,
      attendees: attendeesOf(event, emails),
      meetLink: event.hangoutLink || "",
      googleEventId: event.id,
      status: "scheduled",
      notes: "",
      actionItems: "",
      createdBy: String(me.id),
      createdAt: new Date(),
    };
    try {
      const res = await (await svc.getCollection("meetings")).insertOne(doc);
      return NextResponse.json({ ...doc, _id: res.insertedId }, { status: 201 });
    } catch (e) {
      await deleteEvent(event.id).catch(() => {}); // don't leave an invite the CRM doesn't know about
      throw e;
    }
  } catch (e: any) {
    console.error("[meetings] create failed:", e);
    return NextResponse.json({ error: e.message }, { status: e instanceof GoogleError ? e.status : 500 });
  }
}
