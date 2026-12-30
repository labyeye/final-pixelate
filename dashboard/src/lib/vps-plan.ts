// What a customer pays for a VPS. Specs and usage always come live from Proxmox, never from here.
import { z } from "zod";

export const CYCLES = { monthly: 1, quarterly: 3, "half-yearly": 6, yearly: 12 } as const;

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
  cycle: z.enum(["monthly", "quarterly", "half-yearly", "yearly"]),
  renewsOn: day,
  startedOn: day.or(z.literal("")).default(""),
  website: z.string().trim().max(200).default(""),
  notes: z.string().max(1000).default(""),
  // What was sold. 0 = no limit agreed.
  vcpu: limit, ramGB: limit, diskGB: limit, transferGB: limit,
  autoInvoice: z.boolean().default(false),
});
/** One billed period. `from` is the date the period started and the invoice fell due. */
export type HostingBill = { from: string; to: string; due: string; price: number; invoiceId?: string; invoiceNo?: string; status?: string; total?: number; paid?: number };
export type VpsPlan = z.infer<typeof planSchema> & { bills?: HostingBill[] };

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

export const monthly = (p: Pick<VpsPlan, "price" | "cycle">) => p.price / CYCLES[p.cycle];
