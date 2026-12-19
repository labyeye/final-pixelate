import { z } from "zod";

export const MeetingSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    agenda: z.string().trim().max(3000).default(""),
    startAt: z.coerce.date(),
    endAt: z.coerce.date(),
    emails: z.array(z.string().trim().toLowerCase().email()).min(1).max(50),
    clientId: z.string().max(40).default(""),
    clientName: z.string().max(160).default(""),
  })
  .refine((m) => m.endAt > m.startAt, { message: "End time must be after the start time" });

export type Attendee = { email: string; response: string };

export const attendeesOf = (event: any, emails: string[]): Attendee[] =>
  emails.map((email) => ({
    email,
    response:
      (event?.attendees || []).find((a: any) => String(a.email).toLowerCase() === email)?.responseStatus ||
      "needsAction",
  }));

export const canSee = (m: any, me: any) =>
  String(me.role).toLowerCase() === "admin" ||
  m.createdBy === String(me.id) ||
  (m.attendees || []).some((a: Attendee) => a.email === String(me.email || "").toLowerCase());

export const canEdit = (m: any, me: any) =>
  String(me.role).toLowerCase() === "admin" || m.createdBy === String(me.id);
