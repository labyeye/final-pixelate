"use client";

import { useMemo, useState } from "react";
import { Clock, MessageSquareText, Search, Star, ThumbsDown } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useList } from "@/hooks/use-list";
import { searchText, useSearch } from "@/hooks/use-search";
import { LOW_SCORE, scoreWord, type ReviewRow } from "@/lib/review-insights";
import { trendFrom, trendOf } from "@/lib/trend";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ResponsiveTable } from "@/components/ui/responsive-table";
import { CardListSkeleton } from "@/components/ui/skeletons";
import { StatCard } from "@/components/ui/stat-card";

const VIEWS = {
  all: { label: "All", match: () => true },
  happy: { label: "Happy", match: (r: ReviewRow) => (r.score ?? 0) >= 4 },
  unhappy: { label: "Unhappy", match: (r: ReviewRow) => r.score !== null && r.score < LOW_SCORE },
  waiting: { label: "No answer yet", match: (r: ReviewRow) => r.state === "waiting" },
  failed: { label: "Not delivered", match: (r: ReviewRow) => r.state === "failed" },
};
type View = keyof typeof VIEWS;

const average = (rows: ReviewRow[]) => (rows.length ? Math.round((rows.reduce((s, r) => s + r.score!, 0) / rows.length) * 10) / 10 : 0);

function Rating({ row }: { row: ReviewRow }) {
  if (row.score === null)
    return row.state === "failed" ? <Badge variant="destructive" title={row.failReason}>Not delivered</Badge> : <Badge variant="secondary">{row.state === "waiting" ? "No answer yet" : "No rating"}</Badge>;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className="flex" role="img" aria-label={`${row.score} out of 5`}>
        {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn("h-4 w-4", n <= row.score! ? "fill-[#FA731C] text-[#FA731C]" : "text-neutral-300")} />)}
      </span>
      <span className={cn("text-xs font-bold", row.score < LOW_SCORE && "text-red-600")}>{scoreWord(row.score)}</span>
    </span>
  );
}

/** Who rated us, how, and what they said: WhatsApp ratings and website reviews together. */
export default function ReviewInsightsPage() {
  const { user } = useAuth();
  const { rows, ready, error, reload } = useList<ReviewRow>("/api/client-feedback", { quiet: true });
  const [view, setView] = useState<View>("all");
  const [search, setSearch] = useState("");
  const found = useSearch(rows, (r) => searchText(r.name, r.phone, r.about, r.comment), search);
  const shown = found.filter(VIEWS[view].match);

  const rated = useMemo(() => rows.filter((r) => r.score !== null), [rows]);
  const low = rated.filter(VIEWS.unhappy.match);
  const open = rows.filter((r) => r.state !== "answered");
  const day = (r: ReviewRow) => r.at;
  // the average as it stood at the end of each of the last seven days
  const averages = Array.from({ length: 8 }, (_, i) => average(rated.filter((r) => new Date(r.at).getTime() <= Date.now() - (7 - i) * 864e5)));

  if (user && user.role !== "admin") return <p className="p-6 font-bold">Only admins can see review insights.</p>;

  return (
    <div className="space-y-6 font-headline">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Review Insights</h1>
        <p className="text-lg text-muted-foreground">What each client said, from WhatsApp ratings and website reviews.</p>
      </header>

      {error && <div className="flex flex-wrap items-center gap-3 border-2 border-red-600 bg-red-50 p-4 font-bold text-red-700">Could not load the reviews. <Button size="sm" variant="outline" onClick={reload}>Try again</Button></div>}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon={MessageSquareText} label="Total Reviews" value={rated.length} loading={!ready} trend={trendOf(rated, undefined, day)} />
        <StatCard icon={Star} iconVariant="secondary" label="Average out of 5" value={average(rated)} loading={!ready} trend={trendFrom(averages)} />
        <StatCard icon={ThumbsDown} label="Unhappy" value={low.length} loading={!ready} trend={trendOf(low, undefined, day)} upIsBad />
        <StatCard icon={Clock} iconVariant="secondary" label="Not Answered" value={open.length} loading={!ready} trend={trendOf(open, undefined, day)} upIsBad />
      </div>

      {rated.length > 0 && (
        <section className="border-2 border-black bg-white p-4">
          <h2 className="mb-3 font-bold">How clients rated us</h2>
          <ul className="space-y-2">
            {[5, 4, 3, 2, 1].map((n) => {
              const count = rated.filter((r) => Math.round(r.score!) === n).length;
              const share = Math.round((count / rated.length) * 100);
              return (
                <li key={n} className="grid grid-cols-[3rem_1fr_5.5rem] items-center gap-3 text-sm">
                  <span className="flex items-center gap-1 font-bold">{n} <Star className="h-3.5 w-3.5 fill-[#FA731C] text-[#FA731C]" /></span>
                  <span className="h-3 border border-black bg-neutral-100"><span className={cn("block h-full", n < LOW_SCORE ? "bg-red-600" : "bg-[#024BAB]")} style={{ width: `${share}%` }} /></span>
                  <span className="text-right tabular-nums text-muted-foreground">{count} ({share}%)</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search client, project or words" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(VIEWS) as View[]).map((v) => (
            <Button key={v} size="sm" variant={view === v ? "default" : "outline"} aria-pressed={view === v} onClick={() => setView(v)}>
              {VIEWS[v].label} ({found.filter(VIEWS[v].match).length})
            </Button>
          ))}
        </div>
      </div>

      {!ready ? (
        <CardListSkeleton />
      ) : (
        <ResponsiveTable
          data={shown}
          keyExtractor={(r) => r.id}
          emptyMessage={rows.length ? "Nothing matches." : "No reviews yet. Clients are asked on WhatsApp after a demo shoot or a payment."}
          columns={[
            { label: "Client", render: (r) => <div><div className="font-bold">{r.name}</div>{r.phone && <div className="text-xs text-muted-foreground">+{r.phone}</div>}</div> },
            { label: "Rating", render: (r) => <Rating row={r} /> },
            { label: "What they said", render: (r) => <span className="block max-w-md whitespace-pre-line break-words" title={r.comment}>{r.comment || "—"}</span> },
            { label: "About", render: (r) => <span title={r.about}>{r.about || "—"}</span> },
            { label: "From", render: (r) => (r.source === "whatsapp" ? "WhatsApp" : "Website") },
            { label: "Date", render: (r) => <span className="whitespace-nowrap">{new Date(r.at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span> },
          ]}
        />
      )}
    </div>
  );
}
