"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const BLUE = "#024BAB", ORANGE = "#FA731C", TEAL = "#0F9D8A";
export type Series = { key: string; name: string; color: string };
const n = (v: number) => new Intl.NumberFormat("en-IN").format(v);

// One line per series on a single axis; a legend appears from two series up. Gaps (null) stay gaps.
export function TrendChart({ data, x, xLabel, series, unit = "", height = 200, title }: {
  data: Record<string, any>[]; x: string; xLabel: (v: string) => string; series: Series[]; unit?: string; height?: number; title?: (v: string) => string;
}) {
  return (
    <div>
      {series.length > 1 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 mb-2 text-xs font-bold">
          {series.map((s) => <span key={s.key} className="flex items-center gap-1.5"><span className="w-4 h-0.5" style={{ background: s.color }} />{s.name}</span>)}
        </div>
      )}
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 8, right: 20, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey={x} tickFormatter={(v) => xLabel(String(v))} tickLine={false} axisLine={{ stroke: "#d1d5db" }} tick={{ fontSize: 12, fill: "#52525b" }} minTickGap={20} />
          <YAxis allowDecimals={false} width={44} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#52525b" }} tickFormatter={(v) => `${n(v)}${unit}`} />
          <Tooltip labelFormatter={(v) => (title ?? xLabel)(String(v))} formatter={(v, name) => [`${n(Number(v))}${unit}`, name]}
            contentStyle={{ border: "2px solid #000", borderRadius: 8, fontSize: 12 }} itemStyle={{ color: "#0a0a0a" }} />
          {series.map((s) => (
            <Line key={s.key} dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} strokeLinecap="round" isAnimationActive={false}
              dot={data.length <= 40 && { r: 4, fill: s.color, stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 6, fill: s.color, stroke: "#fff", strokeWidth: 2 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
