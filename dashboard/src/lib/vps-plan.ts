// What a customer pays for a VPS. Specs and usage always come live from Proxmox, never from here.
import { z } from "zod";

export const CYCLES = { monthly: 1, quarterly: 3, "half-yearly": 6, yearly: 12 } as const;

export const planSchema = z.object({
  vmid: z.number().int().positive(),
  vmName: z.string().trim().min(1).max(100),
  clientId: z.string().max(50),
  clientName: z.string().trim().min(1, "Choose a customer").max(200),
  plan: z.string().trim().min(1, "Plan name is required").max(100),
  price: z.number().finite().min(0).max(10_000_000),
  cycle: z.enum(["monthly", "quarterly", "half-yearly", "yearly"]),
  renewsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Renewal date is required").refine((d) => !Number.isNaN(Date.parse(d)), "Invalid date"),
  notes: z.string().max(1000).default(""),
});
export type VpsPlan = z.infer<typeof planSchema>;

export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export function planState(renewsOn: string, today = todayIST()) {
  const days = Math.round((Date.parse(renewsOn) - Date.parse(today)) / 86_400_000);
  if (days < 0) return { key: "overdue", label: `Overdue ${-days}d` } as const;
  if (days <= 7) return { key: "due", label: days ? `Due in ${days}d` : "Due today" } as const;
  return { key: "active", label: "Active" } as const;
}

export const monthly = (p: Pick<VpsPlan, "price" | "cycle">) => p.price / CYCLES[p.cycle];
