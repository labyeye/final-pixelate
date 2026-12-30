import { ObjectId, type Db } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { getInvoicePaymentSummary } from "@/lib/invoice-payments";
import { toldKey } from "@/lib/shoot-team";
import { tellClient, tellPhone, type StageTemplate } from "@/lib/wa-text";

/**
 * Automatic WhatsApp reminders, run every hour by src/instrumentation.ts while switched on in Settings:
 *  - shoots: client + team 1-2 days before, team again on the day
 *  - quotations: once a week, 4 times at most, within 30 days of sending
 *  - overdue invoices: every Monday, one message per client
 */
const DAY = 864e5;
const RETRY_AFTER = 6 * 3600e3;
const MAX_FOLLOWUPS = 4;

type Reminder = {
  /** Identifies one message. It is sent once, ever. */
  key: string;
  kind: "shoot" | "quotation" | "payment";
  clientId?: string;
  person?: { name: string; phone: string };
  name: string;
  text: string;
  template: StageTemplate;
  vars: string[];
};
export type LogRow = { _id: string; ok: boolean | null; at: Date };

const oid = (id: any) => (ObjectId.isValid(String(id)) ? new ObjectId(String(id)) : null);
const sign = "\n\n— Pixelate Nest";
const rupees = (n: number) => `Rs.${Math.round(n).toLocaleString("en-IN")}`;
const niceDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

/** India date, hour and weekday, whatever timezone the server is in. */
export function istClock(now: Date) {
  const t = new Date(now.getTime() + 5.5 * 3600e3);
  const day = (offset: number) => new Date(t.getTime() + offset * DAY).toISOString().slice(0, 10);
  return { hour: t.getUTCHours(), time: t.toISOString().slice(11, 16), weekday: t.getUTCDay(), day };
}

async function shootReminders(db: Db, now: Date): Promise<Reminder[]> {
  const { hour, time, day } = istClock(now);
  const today = day(0);
  const ahead = [day(1), day(2)];
  const bookings: any[] = await db.collection("bookings").find({ status: { $in: ["confirmed", "in_progress"] }, "schedule.date": { $in: [today, ...ahead] } }).toArray();
  const memberIds = bookings.flatMap((b) => b.schedule.flatMap((s: any) => s.teamMemberIds || [])).map(oid).filter(Boolean) as ObjectId[];
  const users: any[] = await db.collection("users").find({ _id: { $in: memberIds } }).project({ name: 1, phone: 1, mobile: 1, whatsapp: 1 }).toArray();
  const userById = new Map(users.map((u) => [String(u._id), u]));

  const out: Reminder[] = [];
  for (const b of bookings) {
    for (const [i, s] of b.schedule.entries()) {
      const isToday = s.date === today;
      if (!isToday && !ahead.includes(s.date)) continue;
      if (isToday ? hour < 7 || (s.startTime && s.startTime <= time) : hour < 9) continue;
      const when = niceDay(s.date) + (s.startTime ? `, ${s.startTime} to ${s.endTime}` : "");
      const where = [s.venueName, s.venueAddress].filter(Boolean).join(", ") || "To be confirmed";
      const slot = `shoot:${b._id}:${s.date}:${s.startTime || ""}`;
      // the confirmation message went out in the last day: a reminder now would only repeat it
      const justConfirmed = b.confirmSentAt && now.getTime() - new Date(b.confirmSentAt).getTime() < DAY;
      if (!isToday && !justConfirmed)
        out.push({
          key: `${slot}:client`, kind: "shoot", clientId: String(b.clientId), name: b.clientName, template: "shoot_reminder", vars: [b.title, when, where],
          text: `Reminder: your shoot "${b.title}" is coming up 🎬\n\nWhen: ${when}\nWhere: ${where}\n\nReply here if anything has changed.${sign}`,
        });
      for (const id of s.teamMemberIds || []) {
        const u = userById.get(String(id));
        if (!u) continue;
        // assigned in the last day: the assignment message already said all this
        const toldAt = b.teamTold?.[toldKey(i, String(id))];
        if (!isToday && toldAt && now.getTime() - new Date(toldAt).getTime() < DAY) continue;
        out.push({
          key: `${slot}:${id}:${isToday ? "day" : "ahead"}`, kind: "shoot", person: { name: u.name || "Team", phone: String(u.phone || u.mobile || u.whatsapp || "") }, name: `${u.name} (team)`,
          template: "shoot_reminder_team", vars: [`${b.title} (${b.clientName})`, when, where],
          text: `Shoot ${isToday ? "today" : "reminder"}: ${b.title} (${b.clientName})\n\nWhen: ${when}\nWhere: ${where}\n\nPlease check your gear before leaving.${sign}`,
        });
      }
    }
  }
  return out;
}

async function quotationReminders(db: Db, now: Date): Promise<Reminder[]> {
  const { hour, day } = istClock(now);
  if (hour < 10) return [];
  const since = new Date(now.getTime() - 30 * DAY);
  // when each quotation was first sent: WhatsApp keeps a message log, email stamps emailedAt
  const wa: any[] = await db.collection("whatsapp_messages").aggregate([
    { $match: { quotationId: { $exists: true }, messageType: "sent", status: { $ne: "failed" } } },
    { $group: { _id: "$quotationId", at: { $min: "$createdAt" } } },
    { $match: { at: { $gte: since } } },
  ]).toArray();
  const firstWa = new Map(wa.map((r) => [String(r._id), new Date(r.at).getTime()]));
  const quotes: any[] = await db.collection("quotations").find({
    status: { $nin: ["APPROVED", "REJECTED", "CONVERTED"] },
    $or: [{ _id: { $in: [...firstWa.keys()].map(oid).filter(Boolean) as ObjectId[] } }, { emailedAt: { $gte: since } }],
  }).toArray();

  const out: Reminder[] = [];
  for (const q of quotes) {
    const id = String(q._id);
    const sentAt = Math.min(firstWa.get(id) ?? Infinity, q.emailedAt ? new Date(q.emailedAt).getTime() : Infinity);
    const age = (now.getTime() - sentAt) / DAY;
    if (!q.clientId || age > 30 || (q.validUntil && String(q.validUntil).slice(0, 10) < day(0))) continue;
    // only the current week's message: starting late must not send the missed ones in a burst
    const n = Math.min(MAX_FOLLOWUPS, Math.floor(age / 7));
    if (n < 1) continue;
    const ref = q.quoteId || "your quotation";
    out.push({
      key: `quote:${id}:${n}`, kind: "quotation", clientId: String(q.clientId), name: q.clientName || "", template: "quotation_followup", vars: [ref, q.title || "your project"],
      text: `Just checking on quotation ${ref} for "${q.title || "your project"}". Do you have any questions, or would you like something changed? Please reply here.${sign}`,
    });
  }
  return out;
}

async function paymentReminders(db: Db, now: Date): Promise<Reminder[]> {
  const { hour, weekday, day } = istClock(now);
  if (weekday !== 1 || hour < 10) return [];
  const today = day(0);
  const invoices: any[] = await db.collection("invoices").find({ clientId: { $nin: [null, ""] }, status: { $nin: ["DRAFT", "draft", "PAID", "paid", "CANCELLED", "CANCELED", "cancelled"] } }).toArray();
  // the client already sent a payment screenshot and we have not checked it yet
  const waiting = new Set((await db.collection("payment_proofs").find({ status: "PENDING" }).project({ invoiceId: 1 }).toArray()).map((p) => String(p.invoiceId)));

  const byClient = new Map<string, { due: number; nos: string[]; name: string }>();
  for (const i of invoices) {
    const { due } = getInvoicePaymentSummary(i);
    if (due < 1 || waiting.has(String(i._id))) continue;
    // no due date: overdue a week after it was made
    const dueOn = new Date(i.dueDate || new Date(i.createdAt || now).getTime() + 7 * DAY);
    if (isNaN(+dueOn) || istClock(dueOn).day(0) >= today) continue;
    const c = byClient.get(String(i.clientId)) || { due: 0, nos: [] as string[], name: i.clientName || "" };
    c.due += due;
    c.nos.push(i.invoiceNo || i.id || "invoice");
    byClient.set(String(i.clientId), c);
  }
  return [...byClient].map(([clientId, c]) => {
    const nos = c.nos.slice(0, 3).join(", ") + (c.nos.length > 3 ? ` and ${c.nos.length - 3} more` : "");
    return {
      key: `pay:${clientId}:${today}`, kind: "payment" as const, clientId, name: c.name, template: "payment_reminder" as const, vars: [rupees(c.due), nos],
      text: `A gentle reminder: ${rupees(c.due)} is pending for ${nos}.\n\nPlease pay and upload the screenshot in your client dashboard. If you have already paid, please ignore this message.${sign}`,
    };
  });
}

/** Everything due right now that has not gone out yet. Sends nothing. */
export async function dueReminders(now = new Date()): Promise<Reminder[]> {
  if (istClock(now).hour >= 20) return []; // nobody wants these at night
  const db = await getDb();
  const all = (await Promise.all([shootReminders(db, now), quotationReminders(db, now), paymentReminders(db, now)])).flat();
  const done = await db.collection<LogRow>("reminder_log").find({ _id: { $in: all.map((r) => r.key) }, $or: [{ ok: { $ne: false } }, { at: { $gt: new Date(now.getTime() - RETRY_AFTER) } }] }).project({ _id: 1 }).toArray();
  const skip = new Set(done.map((d) => String(d._id)));
  // names for quotations, which only store the client's id
  const nameless = all.filter((r) => !r.name && r.clientId).map((r) => oid(r.clientId)).filter(Boolean) as ObjectId[];
  const names = new Map((await db.collection("clients").find({ _id: { $in: nameless } }).project({ name: 1 }).toArray()).map((c) => [String(c._id), String(c.name || "")]));
  return all.filter((r) => !skip.has(r.key)).map((r) => ({ ...r, name: r.name || names.get(r.clientId || "") || "Client" }));
}

/** Claim a message so two runs can't both send it. A failed one may be tried again after 6 hours. */
export async function claim(db: Db, key: string, now: Date) {
  const log = db.collection<LogRow>("reminder_log");
  const retry = await log.updateOne({ _id: key, ok: false, at: { $lte: new Date(now.getTime() - RETRY_AFTER) } }, { $set: { ok: null, at: now } });
  if (retry.modifiedCount) return true;
  try {
    await log.insertOne({ _id: key, ok: null, at: now });
    return true;
  } catch (e: any) {
    if (e.code === 11000) return false;
    throw e;
  }
}

const flags = async () => (await getDb()).collection<{ _id: string; enabled: boolean }>("app_flags");
export const remindersOn = async () => !!(await (await flags()).findOne({ _id: "whatsapp_reminders" }))?.enabled;
export const setRemindersOn = async (enabled: boolean) => (await flags()).updateOne({ _id: "whatsapp_reminders" }, { $set: { enabled } }, { upsert: true });

export async function runReminders(now = new Date()) {
  if (!(await remindersOn())) return { sent: 0, failed: 0 };
  const db = await getDb();
  let sent = 0;
  let failed = 0;
  for (const r of await dueReminders(now)) {
    if (!(await claim(db, r.key, now))) continue;
    const ok = await (r.person ? tellPhone(r.person, r.text, r.template, r.vars) : tellClient(r.clientId!, r.text, r.template, r.vars)).catch(() => false);
    await db.collection<LogRow>("reminder_log").updateOne({ _id: r.key }, { $set: { ok } });
    if (ok) sent++; else failed++;
  }
  return { sent, failed };
}
