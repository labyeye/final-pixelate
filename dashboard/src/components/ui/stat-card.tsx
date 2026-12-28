"use client";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { CardTrend, type CardTrendProps } from "@/components/ui/card-trend";
import { AnimatedValue } from "@/components/ui/animated-value";

interface StatCardProps extends Omit<CardTrendProps, "className"> {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  sub?: string;
  iconVariant?: "primary" | "secondary";
  /** Hex accent for the icon chip; overrides iconVariant. */
  color?: string;
  onClick?: () => void;
  active?: boolean;
  /** Show a placeholder instead of the value while data is on its way. */
  loading?: boolean;
  className?: string;
  valueClassName?: string;
}

const VARIANT_HEX = { primary: "#024BAB", secondary: "#FA731C" } as const;

/** Summary card, same look as NestHR: solid icon chip, big animated number, title-case label. */
export function StatCard({ icon: Icon, label, value, sub, iconVariant = "primary", color, onClick, active, loading, className, valueClassName, trend, history, upIsBad }: StatCardProps) {
  const accent = color ?? VARIANT_HEX[iconVariant];
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className={cn(
        "nb-rise nb-lift border-2 border-black bg-white p-3 sm:p-4 flex flex-wrap items-center gap-3 text-left",
        !onClick && "hover:!shadow-none hover:!translate-x-0 hover:!translate-y-0",
        active && "shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]",
        className,
      )}
      style={active ? { backgroundColor: `${accent}12` } : undefined}
    >
      {/* the graph drops below the number when the card is too narrow for both */}
      <div className="flex max-w-full flex-1 items-center gap-2 sm:gap-3">
        <div
          className="nb-chip nb-chip-hover w-8 h-8 !rounded-full border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center shrink-0"
          style={{ backgroundColor: accent }}
        >
          <Icon className="w-4 h-4 text-white" />
        </div>
        <div className="min-w-[76px] flex-1">
          <div className={cn("whitespace-nowrap text-xl sm:text-2xl font-bold text-black leading-tight tabular-nums", valueClassName)}>
            {loading ? <Skeleton className="h-7 w-14" /> : <AnimatedValue value={value} />}
          </div>
          <p className="text-xs font-bold text-muted-foreground tracking-wide truncate w-0 min-w-full">{label}</p>
          {sub && !loading && <p className="text-xs text-muted-foreground truncate w-0 min-w-full">{sub}</p>}
        </div>
      </div>
      {!loading && <CardTrend trend={trend} history={history} upIsBad={upIsBad} />}
    </Tag>
  );
}
