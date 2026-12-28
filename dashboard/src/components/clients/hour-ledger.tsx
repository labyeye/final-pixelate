import type { ReactNode } from "react";
import { formatDate } from "@/lib/format-date";
import { hoursText, type HourEntry } from "@/lib/hour-packs";

/** Packs bought and work done, newest first. Used by the admin page and the client's own page. */
export function HourLedger({ entries, action }: { entries: HourEntry[]; action?: (entry: HourEntry) => ReactNode }) {
  if (!entries.length) return null;
  return (
    <ul className="max-h-80 divide-y divide-black/15 overflow-auto border-t-2 border-black">
      {entries.map((e) => (
        <li key={e.id} className="flex items-center gap-3 px-4 py-2 text-sm">
          <div className="min-w-0 flex-1">
            <p className="font-bold break-words">{e.note}</p>
            <p className="text-xs text-muted-foreground">
              {[
                formatDate(e.date),
                e.invoiceNo && `${e.invoiceNo} (${String(e.invoiceStatus || "due").toLowerCase()})`,
                e.type === "work" && Number(e.actual) > Number(e.committed) && `took ${hoursText(Number(e.actual))}, charged ${hoursText(e.hours)}`,
              ].filter(Boolean).join(" · ")}
            </p>
          </div>
          <span className={`shrink-0 font-black tabular-nums ${e.type === "pack" ? "text-green-700" : ""}`}>
            {e.type === "pack" ? "+" : "-"}{hoursText(e.hours)}
          </span>
          {action?.(e)}
        </li>
      ))}
    </ul>
  );
}
