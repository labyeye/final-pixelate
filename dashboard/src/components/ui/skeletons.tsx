import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";

// Placeholders shown until data arrives. Pick the one shaped like the content it stands in for.
const WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-5/6", "w-2/5"];
const times = (n: number) => Array.from({ length: n }, (_, i) => i);
const box = "border-2 border-black rounded-lg bg-white";

function Loading({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div role="status" aria-label="Loading" className={className}>{children}</div>;
}

/** Rows for inside an existing <tbody>. `cols` = number of columns in that table. */
export function TableRowsSkeleton({ cols, rows = 6 }: { cols: number; rows?: number }) {
  return (
    <>
      {times(rows).map((r) => (
        <TableRow key={r} aria-hidden={r > 0 || undefined}>
          {times(cols).map((c) => (
            <TableCell key={c} className="p-4">
              {r === 0 && c === 0 && <span className="sr-only">Loading</span>}
              <Skeleton className={cn("h-4 min-w-8", WIDTHS[(r + c) % WIDTHS.length])} />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

function Lines({ i }: { i: number }) {
  return (
    <div className="flex-1 min-w-0 space-y-2">
      <Skeleton className={cn("h-4", WIDTHS[i % WIDTHS.length])} />
      <Skeleton className={cn("h-3", WIDTHS[(i + 1) % WIDTHS.length])} />
    </div>
  );
}

/** Stacked bordered cards: mobile lists, tickets, projects. */
export function CardListSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <Loading className={cn("space-y-3", className)}>
      {times(count).map((i) => <div key={i} className={cn(box, "flex items-center gap-4 p-4")}><Lines i={i} /><Skeleton className="h-6 w-16 shrink-0" /></div>)}
    </Loading>
  );
}

/** Plain rows for inside a panel, dialog or dropdown that already has its own border. */
export function ListSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return <Loading className={cn("space-y-5 p-4", className)}>{times(count).map((i) => <div key={i} className="flex"><Lines i={i} /></div>)}</Loading>;
}

/** Grid of image or feature cards. */
export function CardGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <Loading className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-3", className)}>
      {times(count).map((i) => <div key={i} className={cn(box, "space-y-4 p-4")}><Skeleton className="h-28 w-full" /><Lines i={i} /></div>)}
    </Loading>
  );
}

/** Row of number tiles. */
export function StatCardsSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <Loading className={cn("grid grid-cols-2 lg:grid-cols-4 gap-4", className)}>
      {times(count).map((i) => <div key={i} className={cn(box, "space-y-3 p-4")}><Skeleton className="h-3 w-20 max-w-full" /><Skeleton className="h-8 w-16" /><Skeleton className="h-3 w-3/4" /></div>)}
    </Loading>
  );
}

/** A whole table, header included. */
export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <Loading className={cn(box, "overflow-hidden")}>
      <div className="border-b-2 border-black bg-muted/50 p-4"><Skeleton className="h-4 w-1/3" /></div>
      {times(rows).map((r) => (
        <div key={r} className="flex gap-6 border-b border-black/10 p-4 last:border-b-0">
          {times(4).map((c) => <div key={c} className={cn("flex-1", c > 1 && "hidden sm:block")}><Skeleton className={cn("h-4", WIDTHS[(r + c) % WIDTHS.length])} /></div>)}
        </div>
      ))}
    </Loading>
  );
}

/** Label + field pairs. */
export function FormSkeleton({ fields = 6 }: { fields?: number }) {
  return (
    <Loading className={cn(box, "grid gap-6 p-6 sm:grid-cols-2")}>
      {times(fields).map((i) => <div key={i} className="space-y-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-10 w-full" /></div>)}
    </Loading>
  );
}

/** Number tiles, two charts and a table: dashboards and metrics. */
export function DashboardSkeleton({ charts = true }: { charts?: boolean }) {
  return (
    <div className="space-y-6">
      <StatCardsSkeleton />
      {charts && <div className="grid gap-6 lg:grid-cols-2" aria-hidden>{times(2).map((i) => <div key={i} className={cn(box, "space-y-4 p-6")}><Skeleton className="h-5 w-40" /><Skeleton className="h-48 w-full" /></div>)}</div>}
      <TableSkeleton />
    </div>
  );
}

/** Whole page, title included. */
export function PageSkeleton({ form = false }: { form?: boolean }) {
  return (
    <div className="space-y-8">
      <div className="space-y-3" aria-hidden><Skeleton className="h-10 w-72 max-w-full" /><Skeleton className="h-4 w-96 max-w-full" /></div>
      {form ? <FormSkeleton /> : <DashboardSkeleton charts={false} />}
    </div>
  );
}

/** Small note at the bottom of the screen while the remaining rows of a list are still coming. */
export function LoadingMore({ show }: { show: boolean }) {
  if (!show) return null;
  return <p role="status" className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 border-2 border-black bg-white px-3 py-1.5 text-xs font-bold shadow-[3px_3px_0_0_#000] print:hidden">Loading the rest...</p>;
}
