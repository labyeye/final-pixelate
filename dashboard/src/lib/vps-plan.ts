// What a customer pays for a VPS. Specs and usage always come live from Proxmox, never from here.
import { z } from "zod";

export const CYCLES = { monthly: 1, quarterly: 3, "half-yearly": 6, yearly: 12, "two-yearly": 24 } as const;

export const PACKAGE_CYCLES = ["monthly", "yearly", "two-yearly"] as const;
export type PackageCycle = (typeof PACKAGE_CYCLES)[number];

const money = z.number().finite().min(0).max(10_000_000);
/** What a package includes, filled into a new plan. 0 = not stated. 1 TB = 1024 GB, as usage is counted. */
export const SPEC_KEYS = ["vcpu", "ramGB", "diskGB", "transferGB"] as const;
const spec = z.number().finite().min(0).max(1_000_000).default(0);

const prices = z.object({ monthly: money, yearly: money, "two-yearly": money });

export const pricingSchema = z.object({
  /** Shown above the plans on the website; empty hides it. */
  banner: z.string().trim().max(200),
  /** `price` is for the first period, `renewal` for every one after it (0 = same as price). Before GST. */
  plans: z.array(z.object({ name: z.string().trim().min(1).max(100), price: prices, renewal: prices, vcpu: spec, ramGB: spec, diskGB: spec, transferGB: spec })).max(20),
  /** A coupon with a clientId is that customer's own discount. */
  coupons: z.array(z.object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "A code is 3 to 30 letters or numbers"),
    percent: z.number().gt(0, "Enter a discount above 0%").max(100),
    cycles: z.array(z.enum(PACKAGE_CYCLES)), // empty = all
    plans: z.array(z.string()), // empty = all
    clientId: z.string().max(50),
    expires: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
    maxUses: z.number().int().min(0), // 0 = no limit
    newOnly: z.boolean(),
    stack: z.boolean(),
    active: z.boolean(),
  })).max(200).refine((c) => new Set(c.map((x) => x.code)).size === c.length, "Two coupons have the same code"),
});
export type Pricing = z.infer<typeof pricingSchema>;

const none = { monthly: 0, yearly: 0, "two-yearly": 0 };
const coupon = { plans: [], clientId: "", expires: "", maxUses: 0, stack: false, active: false };
/** Used until an admin saves the pricing page. The website has the same numbers as its fallback. */
export const DEFAULT_PRICING: Pricing = {
  banner: "Launch Sale: 2 months free on 1 year, 25% off on 2 years. Full root access, free initial setup, no setup fee.",
  plans: ([
    ["Nano VPS", 500, 5000, 9000, 1, 2, 64, 1024],
    ["Starter VPS", 799, 7990, 14380, 2, 4, 100, 2048],
    ["Growth VPS", 1499, 14990, 26980, 4, 8, 128, 4096],
    ["Business VPS", 2499, 24990, 44980, 6, 16, 200, 6144],
    ["Professional VPS", 3999, 39990, 71980, 8, 32, 256, 8192],
  ] as const).map(([name, monthly, yearly, two, vcpu, ramGB, diskGB, transferGB]) => ({ name, price: { monthly, yearly, "two-yearly": two }, renewal: { ...none }, vcpu, ramGB, diskGB, transferGB })),
  coupons: [
    { ...coupon, code: "NESTLAUNCH", percent: 10, cycles: [], newOnly: true },
    { ...coupon, code: "NESTYEAR", percent: 5, cycles: ["yearly"], newOnly: false, stack: true },
    { ...coupon, code: "NESTSTART", percent: 15, cycles: [], newOnly: true },
  ],
};

/** Why the coupon cannot be used here, or "" if it can. */
export function couponError(c: Pricing["coupons"][number] | undefined, on: { plan: string; cycle: string; clientId: string; uses: number; isNew: boolean; today: string }) {
  if (!c) return "No such coupon";
  if (!c.active) return "This coupon is switched off";
  if (c.expires && c.expires < on.today) return "This coupon has expired";
  if (c.maxUses && on.uses >= c.maxUses) return "This coupon is used up";
  if (c.clientId && c.clientId !== on.clientId) return "This coupon is for another customer";
  if (c.newOnly && !on.isNew) return "This coupon is for new customers only";
  if (c.plans.length && !c.plans.includes(on.plan)) return "This coupon is not for this plan";
  if (c.cycles.length && !(c.cycles as string[]).includes(on.cycle)) return "This coupon is not for this billing cycle";
  if (on.cycle !== "monthly" && !c.stack) return "This coupon cannot be added on top of the yearly or 2-year discount";
  return "";
}

/** The first invoice may have its own price and a coupon; every later one is the plan price. */
export const periodPrice = (p: { price: number; introPrice?: number; couponPercent?: number }, first: boolean) =>
  first ? Math.round((p.introPrice || p.price) * (100 - (p.couponPercent || 0))) / 100 : p.price;

const limit = z.number().finite().min(0).max(1_000_000).default(0);

/** Plans that are not tied to a VM get an id above the highest one Proxmox can use (999999999). */
export const NO_SERVER_ID = 1_000_000_000;
export const hasServer = (vmid: number) => vmid < NO_SERVER_ID;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the date").refine((d) => !Number.isNaN(Date.parse(d)), "Invalid date");

export const planSchema = z.object({
  /** 0 = a new plan without a server */
  vmid: z.number().int().min(0),
  vmName: z.string().trim().min(1).max(100),
  clientId: z.string().max(50),
  clientName: z.string().trim().min(1, "Choose a customer").max(200),
  plan: z.string().trim().min(1, "Plan name is required").max(100),
  price: z.number().finite().min(0).max(10_000_000),
  cycle: z.enum(["monthly", "quarterly", "half-yearly", "yearly", "two-yearly"]),
  renewsOn: day,
  startedOn: day.or(z.literal("")).default(""),
  website: z.string().trim().max(200).default(""),
  notes: z.string().max(1000).default(""),
  // What was sold. 0 = no limit agreed.
  vcpu: limit, ramGB: limit, diskGB: limit, transferGB: limit,
  autoInvoice: z.boolean().default(false),
  /** Price of the first invoice; 0 = same as price. */
  introPrice: money.default(0),
  coupon: z.string().trim().toUpperCase().max(30).default(""),
});
/** One billed period. `from` is the date the period started and the invoice fell due. */
export type HostingBill = { from: string; to: string; due: string; price: number; invoiceId?: string; invoiceNo?: string; status?: string; total?: number; paid?: number };
export type VpsPlan = z.infer<typeof planSchema> & { couponPercent?: number; bills?: HostingBill[] };

export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const planDays = (date: string, today: string) => Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);

export function planState(renewsOn: string, today = todayIST()) {
  const days = planDays(renewsOn, today);
  if (days < 0) return { key: "overdue", label: `Overdue ${-days}d` } as const;
  if (days <= 7) return { key: "due", label: days ? `Due in ${days}d` : "Due today" } as const;
  return { key: "active", label: "Active" } as const;
}

/** Same day n months later; 31 Jan + 1 month = 28 Feb. */
export function addMonths(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m + n, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
}

const unpaid = (b: HostingBill) => b.status === "DUE" || b.status === "PARTIAL";

/** Money side of a plan: an unpaid invoice matters more than the next renewal. */
export function payState(p: Pick<VpsPlan, "renewsOn" | "bills">, today = todayIST()) {
  const open = (p.bills ?? []).filter(unpaid).map((b) => b.due).sort();
  if (open[0] < today) return { key: "overdue", label: `Payment late ${-planDays(open[0], today)}d` } as const;
  if (p.renewsOn < today) return { key: "overdue", label: `Not invoiced, ${-planDays(p.renewsOn, today)}d late` } as const;
  if (open.length) return { key: "due", label: "Invoice unpaid" } as const;
  return planState(p.renewsOn, today);
}

const GB = 1024 ** 3;
type Usage = { diskUsed: number | null; netMonth: number | null; cores: number; maxmem: number };

/** Sold against used, in bytes. used null = could not be read, which is never the same as 0. */
export function planUsage(p: Pick<VpsPlan, "diskGB" | "transferGB" | "vcpu" | "ramGB">, g: Usage) {
  const rows = [
    { label: "Disk", used: g.diskUsed, limit: (p.diskGB || 0) * GB },
    { label: "Data this month", used: g.netMonth, limit: (p.transferGB || 0) * GB },
  ];
  const known = rows.filter((r) => r.limit && r.used !== null).map((r) => r.used! / r.limit);
  const worst = Math.max(0, ...known);
  const missing = rows.some((r) => r.limit && r.used === null);
  const state = !rows.some((r) => r.limit) ? { key: "none", label: "No limit set" } as const
    : worst >= 1 ? { key: "over", label: "Over limit" } as const
    : worst >= 0.8 ? { key: "near", label: "Near limit" } as const
    : missing ? { key: "unknown", label: "Usage unknown" } as const
    : { key: "ok", label: "Within plan" } as const;
  // The VM itself is bigger than what the customer pays for
  const extra = [
    p.vcpu && g.cores > p.vcpu ? `${g.cores} vCPU given, ${p.vcpu} sold` : "",
    p.ramGB && g.maxmem > p.ramGB * GB ? `${+(g.maxmem / GB).toFixed(1)} GB RAM given, ${p.ramGB} GB sold` : "",
  ].filter(Boolean);
  return { rows, state, extra };
}

/** Days of paid-up (or agreed) service left: the next bill date is where the current period ends. */
export const daysLeft = (renewsOn: string, today = todayIST()) => planDays(renewsOn, today);
export const validity = (renewsOn: string, today = todayIST()) => {
  const d = daysLeft(renewsOn, today);
  return d < 0 ? `Ended ${-d} days ago` : d === 0 ? "Ends today" : `${d} days left`;
};

/** An invoice for hosting, also one typed by hand: the hosting HSN, or the words. */
export const isHostingInvoice = (i: { title?: string; hsnCode?: string; lineItems?: { description?: string; hsnCode?: string }[] }) =>
  [i, ...(i.lineItems ?? [])].some((x: any) => x.hsnCode === "998315" || /\b(hosting|vps|server)\b/i.test(`${x.title ?? ""} ${x.description ?? ""}`));

export const monthly = (p: Pick<VpsPlan, "price" | "cycle">) => p.price / CYCLES[p.cycle];
