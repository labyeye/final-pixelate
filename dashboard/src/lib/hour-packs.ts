// Prepaid hour packs: what can be sold, and the shape shared by the API and the pages.
export const HOUR_PACKS = [
  { hours: 5, price: 1000, note: "Small fixes, occasional tweaks" },
  { hours: 10, price: 1750, note: "Regular monthly updates" },
  { hours: 20, price: 3000, note: "Frequent changes, ongoing support" },
];

export const HOUR_PACK_GST = 18;
/** Same name and HSN as the service in the New Invoice dialog. */
export const HOUR_PACK_SERVICE = { name: "Consulting and Support Services", hsnCode: "998313" };

/** One line of a client's ledger. A pack adds hours, work takes them away. */
export type HourEntry = {
  id: string;
  type: "pack" | "work";
  /** Always positive: hours added by a pack, or hours charged for work. */
  hours: number;
  note: string;
  date: string;
  price?: number;
  invoiceId?: string;
  invoiceNo?: string;
  invoiceStatus?: string;
  committed?: number;
  actual?: number;
};

export type HourAccount = { _id: string; clientName: string; balance: number; entries: HourEntry[] };

/** The client never pays for more than was promised. */
export const chargedHours = (committed: number, actual: number) => Math.min(committed, actual);

export const hoursText = (n: number) => `${Number(n || 0)} ${Number(n) === 1 ? "hr" : "hrs"}`;
