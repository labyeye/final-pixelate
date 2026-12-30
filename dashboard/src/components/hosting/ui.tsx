// Small pieces shared by the Servers page and the Hosting page.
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
