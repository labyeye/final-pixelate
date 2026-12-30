import { ObjectId, type Db } from "mongodb";
import { tellPhone } from "@/lib/wa-text";

/** Who got the WhatsApp message and who did not, by name, for the person saving the booking. */
export type TeamNotice = { sent: string[]; failed: string[] };

/** Key in booking.teamTold: which slot, which person. Slots are never added or removed after booking. */
export const toldKey = (slot: number, memberId: string) => `s${slot}_${memberId}`;

const niceDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
/** Slot times are India time. No end time: the slot lasts until midnight. */
const isOver = (s: any, now: Date) => new Date(`${s.date}T${s.endTime || "23:59"}:00+05:30`) <= now;

/**
 * WhatsApp the team about a shoot, once it is confirmed (a pending one messages nobody): people newly put on a slot get its details, people taken off (or everyone,
 * when it is cancelled) are told not to come. booking.teamTold remembers who has been told, so calling this
 * again only messages whoever is still missing. Slots that are already over are left alone. Never throws.
 */
export async function notifyShootTeam(db: Db, booking: any, now = new Date()): Promise<TeamNotice> {
  const notice: TeamNotice = { sent: [], failed: [] };
  if (!["confirmed", "in_progress", "cancelled"].includes(booking.status)) return notice;
  try {
    const told: Record<string, unknown> = booking.teamTold || {};
    const jobs: { key: string; id: string; slot: any; on: boolean }[] = [];
    (booking.schedule || []).forEach((slot: any, i: number) => {
      if (isOver(slot, now)) return;
      const wanted: string[] = booking.status === "cancelled" ? [] : slot.teamMemberIds || [];
      for (const id of wanted) if (!told[toldKey(i, id)]) jobs.push({ key: toldKey(i, id), id, slot, on: true });
      for (const key of Object.keys(told)) {
        const id = key.startsWith(`s${i}_`) ? key.slice(`s${i}_`.length) : "";
        if (id && !wanted.includes(id)) jobs.push({ key, id, slot, on: false });
      }
    });
    if (!jobs.length) return notice;

    const [users, client] = await Promise.all([
      db.collection("users").find({ _id: { $in: jobs.map((j) => new ObjectId(j.id)) } }).project({ name: 1, phone: 1, mobile: 1, whatsapp: 1 }).toArray(),
      ObjectId.isValid(String(booking.clientId)) ? db.collection("clients").findOne({ _id: new ObjectId(String(booking.clientId)) }, { projection: { phone: 1, whatsapp: 1 } }) : null,
    ]);
    const userById = new Map(users.map((u) => [String(u._id), u]));
    const type = booking.shootType === "event" ? ["Event shoot", booking.eventType].filter(Boolean).join(": ") : "Social media shoot";
    const bookings = db.collection("bookings");

    await Promise.all(jobs.map(async ({ key, id, slot, on }) => {
      const field = `teamTold.${key}`;
      const u = userById.get(id);
      const name = String(u?.name || "Team member");
      // claim first, so two saves at the same moment can't message someone twice
      const claimed = await bookings.updateOne({ _id: booking._id, [field]: { $exists: !on } }, on ? { $set: { [field]: now } } : { $unset: { [field]: "" } });
      if (!claimed.modifiedCount) return;

      const shoot = [booking.title, slot.functionName].filter(Boolean).join(", ");
      const when = niceDay(slot.date) + (slot.startTime ? `, ${slot.startTime} to ${slot.endTime}` : "");
      const where = [slot.venueName, slot.venueAddress].filter(Boolean).join(", ") || "To be confirmed";
      const rented = (booking.costs || []).filter((c: any) => c.kind === "rent").map((c: any) => `${c.label} (rented)`);
      const gear = [...(slot.inventoryItems || []).map((g: any) => `${g.itemName} x${g.quantity}`), ...rented].join(", ") || "None listed";
      const contact = String(client?.phone || client?.whatsapp || "") || "Ask the office";
      const person = { name, phone: String(u?.phone || u?.mobile || u?.whatsapp || "") };
      const ok = await (on
        ? tellPhone(
            person,
            `Hello ${name}, you have been assigned to a shoot 🎬\n\nShoot: ${shoot}\nType: ${type}\nWhen: ${when}\nWhere: ${where}\nClient: ${booking.clientName}\nClient phone: ${contact}\nGear: ${gear}\n\n— Pixelate Nest`,
            "shoot_assigned_team",
            [shoot, type, when, where, booking.clientName, contact, gear],
          )
        : tellPhone(
            person,
            `Hello ${name}, you do not need to come for this shoot any more.\n\nShoot: ${shoot}\nWhen: ${when}\nReason: ${booking.status === "cancelled" ? "The shoot is cancelled" : "The team was changed"}\n\n— Pixelate Nest`,
            "shoot_unassigned_team",
            [shoot, when, booking.status === "cancelled" ? "The shoot is cancelled" : "The team was changed"],
          )
      ).catch(() => false);
      if (ok) return void notice.sent.push(name);
      notice.failed.push(person.phone ? name : `${name} (no phone number saved)`);
      // nothing went out: put it back, so the next save tries again
      await bookings.updateOne({ _id: booking._id }, on ? { $unset: { [field]: "" } } : { $set: { [field]: told[key] } });
    }));
  } catch (error) {
    console.error("Shoot team WhatsApp failed:", booking._id, error);
    notice.failed.push("some team members");
  }
  return { sent: [...new Set(notice.sent)], failed: [...new Set(notice.failed)] };
}
