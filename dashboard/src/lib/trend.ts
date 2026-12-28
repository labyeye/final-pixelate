/** What a summary card showed over the last seven days, oldest first; the last point is the value on the card. */
export type Trend = {
  points: number[];
  /** Change against seven days ago. Null when it was zero then, so a percentage means nothing. */
  percent: number | null;
};

type When = string | number | Date | null | undefined;
/** Something that raised (or lowered) a total on a day. */
export type Change = { at: When; by: number };

const DAYS = 7;

/** When a record was made. MongoDB ids start with their creation time, for records that never stored a date. */
export function madeOn(row: any): When {
  if (row?.createdAt) return row.createdAt;
  const id = String(row?._id ?? row?.id ?? "");
  return /^[a-f\d]{24}$/i.test(id) ? parseInt(id.slice(0, 8), 16) * 1000 : (row?.date ?? null);
}

export function trendFrom(points: number[]): Trend {
  const [from, to] = [points[0], points[points.length - 1]];
  const change = to - from;
  return { points, percent: Math.abs(change) < 0.005 ? 0 : from === 0 ? null : (change / Math.abs(from)) * 100 };
}

/** Adds the changes up day by day. Undated ones count as old, future-dated ones as today, so the end always matches the card. */
export function trendOfChanges(changes: Change[]): Trend {
  const now = new Date();
  // the end of each day, from seven days ago up to yesterday
  const ends = Array.from({ length: DAYS }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - DAYS + 1 + i).getTime());
  const points: number[] = new Array(DAYS + 1).fill(0);
  for (const { at, by } of changes) {
    const time = at == null || at === "" ? 0 : new Date(at).getTime() || 0;
    const first = ends.findIndex((end) => time < end);
    for (let i = first === -1 ? DAYS : first; i <= DAYS; i++) points[i] += by;
  }
  return trendFrom(points);
}

/** Trend of a count (or of a sum, with `value`) over records. */
export function trendOf<T>(rows: T[], value: (row: T) => number = () => 1, at: (row: T) => When = madeOn): Trend {
  return trendOfChanges(rows.map((row) => ({ at: at(row), by: Number(value(row)) || 0 })));
}

/** The earliest record for every key, e.g. the first photo of each category. */
export function firstOf<T>(rows: T[], key: (row: T) => string, at: (row: T) => When = madeOn): T[] {
  const time = (row: T) => new Date(at(row) ?? 0).getTime() || 0;
  const first = new Map<string, T>();
  for (const row of rows) {
    const known = first.get(key(row));
    if (!known || time(row) < time(known)) first.set(key(row), row);
  }
  return [...first.values()];
}

/** Money received on an invoice, by payment date. Any part without a payment entry counts from the invoice date. */
export function paidChanges(invoice: any, paid: number): Change[] {
  const dated: Change[] = (invoice.paymentHistory ?? []).map((p: any) => ({ at: p.date ?? madeOn(invoice), by: Number(p.amount) || 0 }));
  const rest = paid - dated.reduce((sum, c) => sum + c.by, 0);
  return Math.abs(rest) < 0.005 ? dated : [...dated, { at: madeOn(invoice), by: rest }];
}

/** What is still owed on an invoice: goes up when it is made and down with every payment. */
export function dueChanges(invoice: any, paid: number, due: number): Change[] {
  if (!due && !paid) return [];
  return [{ at: madeOn(invoice), by: due + paid }, ...paidChanges(invoice, paid).map((c) => ({ ...c, by: -c.by }))];
}

/** The day an invoice was last paid, for counting paid invoices. */
export function paidOn(invoice: any): When {
  const dates = (invoice.paymentHistory ?? []).map((p: any) => new Date(p.date).getTime()).filter(Boolean);
  return dates.length ? Math.max(...dates) : madeOn(invoice);
}
