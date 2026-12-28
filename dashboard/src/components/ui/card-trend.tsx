"use client";
import { cn } from "@/lib/utils";
import { useCardHistory } from "@/hooks/use-card-history";
import { trendFrom, type Trend } from "@/lib/trend";

export interface CardTrendProps {
  /** Worked out from dated records. */
  trend?: Trend;
  /** For numbers without dated records: a name unique on the page, and today's value. It is saved once a day. */
  history?: [name: string, value: number | null | undefined];
  /** Going up is bad news (overdue, expenses, errors): shown in red. */
  upIsBad?: boolean;
  className?: string;
}

const W = 72;
const H = 26;

function percentText(percent: number | null) {
  if (percent === null) return "New";
  const size = Math.abs(percent);
  if (size === 0) return "0%";
  return `${percent > 0 ? "▲" : "▼"} ${size < 1 ? "<1" : size > 999 ? "999+" : Math.round(size)}%`;
}

/** Small line of the last seven days with the change in percent, for the right side of a summary card. */
export function CardTrend({ trend, history, upIsBad, className }: CardTrendProps) {
  const saved = useCardHistory(trend ? undefined : history?.[0], history?.[1]);
  const shown = trend ?? (saved && saved.length > 1 ? trendFrom(saved) : null);
  if (!shown) return saved ? <span className={cn("ml-auto max-w-[76px] shrink-0 text-right text-[10px] leading-tight text-muted-foreground", className)}>Graph starts tomorrow</span> : null;

  const { points, percent } = shown;
  const [min, max] = [Math.min(...points), Math.max(...points)];
  const x = (i: number) => 3 + (i / (points.length - 1)) * (W - 6);
  // no change is a level line through the middle
  const y = (v: number) => (max === min ? H / 2 : 3 + (1 - (v - min) / (max - min)) * (H - 6));
  const line = points.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const rising = percent === null ? points[points.length - 1] > points[0] : percent > 0;
  const tone = percent === 0 ? "text-neutral-500" : rising === !!upIsBad ? "text-red-600" : "text-green-700";
  const n = (v: number) => v.toLocaleString("en-IN", { maximumFractionDigits: 2 });

  return (
    <div className={cn("ml-auto flex shrink-0 flex-col items-end", tone, className)} title={`${points.length > 7 ? "7 days ago" : "First saved"}: ${n(points[0])} → now: ${n(points[points.length - 1])}`}>
      <span className="text-xs font-bold leading-none tabular-nums">{percentText(percent)}</span>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none" aria-hidden className="my-1">
        <path d={`${line} L${x(points.length - 1)} ${H} L${x(0)} ${H} Z`} fill="currentColor" opacity={0.12} />
        <path d={line} pathLength={1} className="nb-draw" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={x(points.length - 1)} cy={y(points[points.length - 1])} r={2.5} fill="currentColor" />
      </svg>
      <span className="text-[10px] leading-none text-muted-foreground">Last {points.length - 1 === 1 ? "day" : `${points.length - 1} days`}</span>
    </div>
  );
}
