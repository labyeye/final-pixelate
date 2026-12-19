import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";
import { deleteEvent, GoogleError, updateEvent } from "@/lib/google-calendar";
import { attendeesOf, canEdit, MeetingSchema } from "@/lib/meetings";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// { action: "reschedule", ...meeting } | { action: "cancel" } | { action: "complete", notes, actionItems }
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const { id } = await params;
  if (!ObjectId.isValid(id)) return bad("Meeting not found", 404);
  const col = await svc.getCollection("meetings");
  const meeting: any = await col.findOne({ _id: new ObjectId(id) });
  if (!meeting) return bad("Meeting not found", 404);
  if (!canEdit(meeting, auth.decoded)) return bad("Only the organiser or an admin can change this meeting", 403);
  const body = await request.json().catch(() => ({}));
  const set: Record<string, any> = { updatedAt: new Date() };
  try {
    if (body.action === "complete") {
      if (meeting.status === "cancelled") return bad("This meeting was cancelled", 409);
      set.status = "completed";
      set.notes = String(body.notes || "").slice(0, 10000);
      set.actionItems = String(body.actionItems || "").slice(0, 5000);
    } else if (body.action === "cancel" || body.action === "reschedule") {
      if (meeting.status !== "scheduled") return bad(`This meeting is already ${meeting.status}`, 409);
      if (body.action === "cancel") {
        await deleteEvent(meeting.googleEventId);
        set.status = "cancelled";
      } else {
        const parsed = MeetingSchema.safeParse(body);
        if (!parsed.success) return bad(parsed.error.issues[0]?.message || "Invalid meeting");
        const { emails: raw, ...data } = parsed.data;
        const emails = Array.from(new Set(raw));
        const event = await updateEvent(meeting.googleEventId, { ...data, emails });
        Object.assign(set, data, { attendees: attendeesOf(event, emails) });
      }
    } else {
      return bad("Unknown action");
    }
  } catch (e: any) {
    console.error("[meetings] update failed:", e);
    return bad(e.message, e instanceof GoogleError ? e.status : 500);
  }
  await col.updateOne({ _id: meeting._id }, { $set: set });
  return NextResponse.json({ ok: true });
}
