// Small pieces shared by the Servers page and the Hosting pages.
import { askConfirm } from "@/lib/action-flow";
import { apiFetch } from "@/lib/api-fetch";
import { formatCurrencyWeb } from "@/lib/currency";
import { toast } from "@/hooks/use-toast";
import type { Guest } from "@/lib/proxmox";
import { CYCLES, addMonths, daysLeft, hasServer, payState, planUsage, todayIST, validity, type VpsPlan } from "@/lib/vps-plan";

export const GOOD = "border-green-600 bg-green-50 text-green-700";
export const WARN = "border-amber-500 bg-amber-50 text-amber-700";
export const BAD = "border-red-600 bg-red-50 text-red-700";
export const GREY = "border-gray-400 bg-gray-50 text-gray-600";
export const PAY_TONE = { active: GOOD, due: WARN, overdue: BAD };
export const LIMIT_TONE = { ok: GOOD, near: WARN, over: BAD, unknown: GREY, none: GREY };

export const size = (b: number) => {
  const i = b > 0 ? Math.min(4, Math.floor(Math.log(b) / Math.log(1024))) : 0;
  return `${(b / 1024 ** i).toFixed(i > 2 && b / 1024 ** i < 100 ? 1 : 0)} ${["B", "KB", "MB", "GB", "TB"][i]}`;
};
export const day = (d: string) => new Date(d).toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });

export const Tag = ({ tone, children }: { tone: string; children: React.ReactNode }) => <span className={`inline-block whitespace-nowrap border-2 px-2 py-0.5 text-xs font-bold ${tone}`}>{children}</span>;

export function Meter({ label, used, total, text }: { label: string; used: number; total: number; text?: string }) {
  const real = total ? Math.round((used / total) * 100) : 0;
  const pct = Math.min(100, real);
  return (
    <div className="min-w-[130px]">
      <div className="flex justify-between gap-2 text-xs"><span className="font-bold">{label}</span><span className="tabular-nums">{text ?? `${size(used)} / ${size(total)}`} ({real}%)</span></div>
      <div role="meter" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="mt-1 h-2 border border-black bg-white">
        <div className={`h-full ${pct >= 90 ? "bg-red-600" : pct >= 75 ? "bg-amber-500" : "bg-[#024BAB]"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** How much of the current period is gone. */
export function Validity({ renewsOn, cycle }: { renewsOn: string; cycle: VpsPlan["cycle"] }) {
  const total = (Date.parse(renewsOn) - Date.parse(addMonths(renewsOn, -CYCLES[cycle]))) / 86_400_000;
  const left = daysLeft(renewsOn);
  return <Meter label={`Valid till ${day(renewsOn)}`} used={Math.max(0, total - left)} total={total} text={validity(renewsOn)} />;
}

export const BILL_TONE: Record<string, string> = { PAID: GOOD, PARTIAL: WARN, DUE: WARN };

/** Everything the pages say about one plan. `guests` undefined = Proxmox could not be read. */
export function planView(p: VpsPlan, guests?: Guest[]) {
  const g = guests?.find((x) => x.vmid === p.vmid);
  const linked = hasServer(p.vmid);
  const stopped = p.renewsOn < todayIST() || (linked && !!guests && g?.name !== p.vmName);
  return { p, g, linked, pay: payState(p), use: planUsage(p, g ?? { diskUsed: null, netMonth: null, cores: 0, maxmem: 0 }), invoicing: !p.autoInvoice ? "by hand" : stopped ? "paused" : "auto" };
}
export type PlanView = ReturnType<typeof planView>;

export function PlanTags({ v: { p, g, linked, pay, use }, known }: { v: PlanView; known: boolean }) {
  return (
    <>
      <Tag tone={PAY_TONE[pay.key]}>{pay.label}</Tag>
      {!linked ? <Tag tone={GREY}>No server linked</Tag> : known && (g ? <><Tag tone={LIMIT_TONE[use.state.key]}>{use.state.label}</Tag><Tag tone={g.status === "running" ? GOOD : BAD}>{g.status === "running" ? "Server running" : `Server ${g.status}`}</Tag></> : <Tag tone={BAD}>VM not on the server</Tag>)}
      {g && g.name !== p.vmName && <Tag tone={BAD}>VM is now called {g.name}, please check</Tag>}
    </>
  );
}

export function UsageMeters({ v: { g, use } }: { v: PlanView }) {
  if (!g) return null;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {use.rows.map((r) => r.used === null ? <p key={r.label} className="text-xs"><b>{r.label}</b> unknown{r.label === "Disk" && g.diskNote && `: ${g.diskNote}`}{r.limit > 0 && ` (plan ${size(r.limit)})`}</p>
          : r.limit ? <Meter key={r.label} label={r.label} used={r.used} total={r.limit} />
          : <p key={r.label} className="text-xs"><b>{r.label}</b> {size(r.used)} used, no limit set</p>)}
      </div>
      {use.extra.length > 0 && <p className="text-xs font-bold text-amber-700">More than the plan: {use.extra.join("; ")}</p>}
    </>
  );
}

/** Ask, then invoice the next period. True when an invoice was made. */
export async function makeInvoice(p: VpsPlan) {
  if (!(await askConfirm({ title: `Make the invoice of ${p.clientName}?`, body: `${formatCurrencyWeb(p.price)} + 18% GST for the period from ${day(p.renewsOn)}.`, yes: "Make invoice" }))) return false;
  try {
    const post = (force: boolean) => apiFetch("/api/infrastructure", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vmid: p.vmid, from: p.renewsOn, force }) });
    let res = await post(false);
    let json = await res.json().catch(() => ({}));
    // 412 = an existing invoice may already cover this; only a person can say it does not
    if (res.status === 412) {
      if (!(await askConfirm({ title: "Already invoiced?", body: json.error, yes: "Make a new invoice anyway", danger: true }))) return false;
      res = await post(true);
      json = await res.json().catch(() => ({}));
    }
    if (!res.ok) throw new Error(json.error || "Could not make the invoice");
    toast({ title: `Invoice ${json.invoiceNo} made`, description: "It is in Invoicing." });
    return true;
  } catch (e: any) {
    toast({ title: "Invoice not made", description: e.message, variant: "destructive" });
    return false;
  }
}
