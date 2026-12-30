/** How much of a social plan is used, month by month. Pure: shared by the server, the bookings page and the client's page. */
export type PlanMonthly = { shoots: number; reels: number; /** YYYY-MM-DD */ start: string; months: number };
export type PlanMonth = { from: string; /** First day of the next month, not included. */ to: string; shootsUsed: number; /** The days behind shootsUsed. */ days: string[]; reelsDone: number };
export type PlanRow = { planId: string; code: string; title: string; clientId: string; clientName: string; monthly: PlanMonthly | null; suggested: { shoots: number; reels: number }; months: PlanMonth[] };

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const whole = (n: unknown, min: number, max: number) => Number.isInteger(n) && Number(n) >= min && Number(n) <= max;

export function monthlyError(m: any): string {
  if (!m || !whole(m.shoots, 0, 31) || !whole(m.reels, 0, 500)) return "Write the shoots and reels per month as whole numbers";
  if (!whole(m.months, 1, 36)) return "The plan can run for 1 to 36 months";
  if (typeof m.start !== "string" || !DAY.test(m.start) || addMonths(m.start, 0) !== m.start) return "Choose the plan's start date";
  return "";
}

/** Same day n months later. 31 Jan + 1 month is the last day of February. */
export function addMonths(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
}

/** Shoot days that count against the plan. Several shoots on one day use one; extra and cancelled ones are free of it. */
export const shootDays = (schedule: any[]): string[] => [...new Set((schedule || []).map((s) => String(s.date)))].sort();

export function planMonths(monthly: PlanMonthly, planBookings: any[]): PlanMonth[] {
  const counted = planBookings.filter((b) => b.planUse === "included" && b.status !== "cancelled").map((b) => ({ days: shootDays(b.schedule), reels: Number(b.reelsDone || 0) }));
  return Array.from({ length: monthly.months }, (_, i) => {
    const from = addMonths(monthly.start, i);
    const to = addMonths(monthly.start, i + 1);
    const inside = (d?: string) => !!d && d >= from && d < to;
    const days = [...new Set(counted.flatMap((b) => b.days.filter(inside)))];
    return {
      from,
      to,
      days,
      shootsUsed: days.length,
      // reels belong to the month the shoot began in
      reelsDone: counted.reduce((n, b) => n + (inside(b.days[0]) ? b.reels : 0), 0),
    };
  });
}

export const monthOf = (months: PlanMonth[], date: string) => months.find((m) => date >= m.from && date < m.to);

/** Why these days can't be booked inside the plan, or "" when they can. */
export function planRoomError(monthly: PlanMonthly, months: PlanMonth[], days: string[]): string {
  if (days.some((d) => !monthOf(months, d))) return "One of the dates is outside the plan period. Book it as an extra shoot.";
  const full = months.find((m) => {
    const fresh = days.filter((d) => d >= m.from && d < m.to && !m.days.includes(d)).length;
    return fresh > 0 && m.shootsUsed + fresh > monthly.shoots;
  });
  return full ? `The plan has ${monthly.shoots} shoot day(s) a month and ${full.shootsUsed} are already booked. Book this as an extra shoot.` : "";
}

/** First guess for a plan whose monthly numbers are not set yet, read from its "Every Month They Get" list. */
export function suggestMonthly(deliverables: { item: string; qty: string }[] = []) {
  const qty = (match: (item: string) => boolean) => parseInt(deliverables.find((d) => match(String(d.item)))?.qty || "", 10) || 0;
  return { shoots: qty((i) => /shoot/i.test(i) && !/reel/i.test(i)), reels: qty((i) => /reel/i.test(i)) };
}
