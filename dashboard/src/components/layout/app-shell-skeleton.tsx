import { Skeleton } from "@/components/ui/skeleton";
import { PageSkeleton } from "@/components/ui/skeletons";

/** The dashboard frame with grey blocks. It is part of the HTML itself, so it shows before any script has run. */
export function AppShellSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <aside aria-hidden className="hidden md:flex md:w-60 lg:w-[15.5rem] flex-col fixed inset-y-0 z-10 border-r-2 border-black bg-white">
        <div className="h-16 flex items-center px-4 gap-3 border-b-2 border-black shrink-0">
          <Skeleton className="h-10 w-10 shrink-0" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="flex-1 overflow-hidden px-3 py-4 space-y-5">
          {Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className={i % 3 === 0 ? "h-4 w-2/3" : "h-4 w-1/2"} />)}
        </div>
      </aside>
      <div className="md:pl-60 lg:pl-[15.5rem]">
        <div aria-hidden className="flex h-14 md:h-16 items-center gap-3 border-b-2 border-black bg-background px-4 md:px-6">
          <Skeleton className="h-9 w-9" />
          <Skeleton className="h-4 w-40" />
        </div>
        <main className="p-4 sm:p-6 lg:p-8"><PageSkeleton /></main>
      </div>
    </div>
  );
}
