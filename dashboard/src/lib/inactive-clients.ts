import type { Db } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { productDb } from "@/lib/account-delete";
import { HEALTH, daysSince, loadHealth, type AccountHealth } from "@/lib/product-health";
import { claim, istClock, type LogRow } from "@/lib/reminders";
import { optedOutPhones, tellPhone, type StageTemplate } from "@/lib/wa-text";

/**
 * Every Monday from 10 AM (India): WhatsApp the customers of each product who have not used it for N days.
 * Run hourly by src/instrumentation.ts, set up in Settings > Reminders. {{1}} name, {{2}} product, {{3}} days.
 */
export type InactiveSettings = { enabled: boolean; days: number; products: string[]; template: string; muted: string[] };
const DEFAULTS: InactiveSettings = { enabled: false, days: 7, products: Object.keys(HEALTH), template: "", muted: [] };
const FLAG = "inactive_clients";

const flags = async () => (await getDb()).collection<{ _id: string } & InactiveSettings>("app_flags");
export async function getSettings(): Promise<InactiveSettings> {
  const { _id, ...saved } = (await (await flags()).findOne({ _id: FLAG })) ?? ({} as any);
  return { ...DEFAULTS, ...saved };
}
export const saveSettings = async (s: InactiveSettings) => (await flags()).updateOne({ _id: FLAG }, { $set: s }, { upsert: true });

/** Why a template can't be used here, or "" when it can: we only know how to fill {{1}} to {{3}} of the body. */
export function templateProblem(t: any): string {
  if (!t) return "Choose a message first";
  if (t.status !== "APPROVED") return "Meta has not approved this message yet";
  const vars = [...new Set([...String(t.body ?? "").matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]))].sort();
  if (!vars.length || vars.length > 3 || vars.some((v, i) => v !== String(i + 1))) return "The message must use {{1}} name, and may use {{2}} product and {{3}} days";
  if (t.headerType && t.headerType !== "NONE" && (t.headerType !== "TEXT" || /\{\{/.test(t.headerText ?? ""))) return "Messages with a picture, file or variable in the header can't be used here";
  if ((t.buttons ?? []).some((b: any) => /\{\{/.test(b.url ?? "") || b.type === "COPY_CODE")) return "Messages with a variable in a button can't be used here";
  return "";
}

export const fillBody = (body: string, vars: string[]) => body.replace(/\{\{\s*(\d)\s*\}\}/g, (m, n) => vars[n - 1] ?? m);

export type InactiveRow = { key: string; product: string; productLabel: string; name: string; phone: string; days: number; never: boolean; skip: string };

/** Quiet accounts of one product, longest first. `skip` says why someone gets no message. */
export function pickInactive(product: string, accounts: AccountHealth[], s: Pick<InactiveSettings, "days" | "muted">, optedOut: Set<string>, now = new Date()): InactiveRow[] {
  const phones = new Set<string>();
  // an owner with two accounts here who still uses one of them has not left
  const inUse = new Set<string>();
  const rows: InactiveRow[] = [];
  for (const a of accounts) {
    // an account nobody ever opened counts from the day it was made
    const days = daysSince(a.lastUsed ?? (a.joined ? new Date(a.joined) : null), now);
    let phone = a.phone.replace(/\D/g, "").replace(/^0+/, "");
    if (phone.length === 10) phone = "91" + phone;
    if (a.blocked || days === null) continue;
    if (days < s.days) {
      if (phone) inUse.add(phone);
      continue;
    }
    rows.push({ key: `${product}:${a.id}`, product, productLabel: HEALTH[product].label, name: a.name, phone, days, never: !a.lastUsed, skip: "" });
  }
  rows.sort((a, b) => a.days - b.days);
  for (const r of rows) {
    r.skip = s.muted.includes(r.key) ? "Turned off by you"
      : !/^\d{11,15}$/.test(r.phone) ? "No valid phone number"
      : optedOut.has(r.phone.slice(-10)) ? "Replied STOP"
      : inUse.has(r.phone) ? "Uses another account"
      : phones.has(r.phone) ? "Same number as another account" : "";
    if (!r.skip) phones.add(r.phone);
  }
  return rows.reverse();
}

/** One product being unreachable must not stop the others. */
export async function listInactive(db: Db, s: InactiveSettings, now = new Date()) {
  const optedOut = await optedOutPhones(db);
  const errors: string[] = [];
  const rows = await Promise.all(
    s.products.filter((p) => HEALTH[p]).map(async (p) => {
      try {
        return pickInactive(p, await loadHealth(await productDb(p), HEALTH[p]), s, optedOut, now);
      } catch (e: any) {
        errors.push(`${HEALTH[p].label}: ${e?.message ?? "could not be read"}`);
        return [];
      }
    }),
  );
  return { rows: rows.flat(), errors };
}

export async function runInactive(now = new Date(), send: typeof tellPhone = tellPhone) {
  const { weekday, hour, day } = istClock(now);
  const result = { sent: 0, failed: 0 };
  if (weekday !== 1 || hour < 10 || hour >= 20) return result;
  const s = await getSettings();
  if (!s.enabled) return result;
  const db = await getDb();
  const template: any = await db.collection("whatsapp_templates").findOne({ name: s.template });
  const problem = templateProblem(template);
  if (problem) throw new Error(problem);

  const { rows, errors } = await listInactive(db, s, now);
  if (errors.length) console.log("inactive clients:", errors.join("; "));
  const used = new Set(String(template.body).match(/\{\{\s*\d\s*\}\}/g)?.map((v) => v.replace(/\s/g, ""))).size;
  for (const r of rows) {
    const id = `inactive:${r.key}:${day(0)}`;
    if (r.skip || !(await claim(db, id, now))) continue;
    const vars = [r.name, r.productLabel, String(r.days)];
    const ok = await send({ name: r.name, phone: r.phone }, fillBody(template.body, vars), s.template as StageTemplate, vars.slice(1, used)).catch(() => false);
    await db.collection<LogRow>("reminder_log").updateOne({ _id: id }, { $set: { ok } });
    if (ok) result.sent++;
    else result.failed++;
  }
  return result;
}
