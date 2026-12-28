import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { getSnapshot, loadList } from "@/lib/load-list";

/**
 * A list that fills in parts. Pass null as the URL to wait.
 * quiet: the page shows `error` itself, so no toast.
 * ready: the first rows are here. loadingMore: the rest is on its way. complete: every row is here, so totals are right.
 */
export function useList<T>(url: string | null, { quiet = false } = {}) {
  const [rows, setRows] = useState<T[]>(() => (url && getSnapshot<T[]>(url)) || []);
  const [state, setState] = useState<"loading" | "partial" | "complete" | "failed">(() => (url && getSnapshot(url) ? "complete" : "loading"));
  const [error, setError] = useState<string | null>(null);
  const run = useRef(0);

  const load = useCallback(async (parts: boolean) => {
    if (!url) return;
    const mine = ++run.current;
    const isGone = () => run.current !== mine;
    let first = true;
    setError(null);
    try {
      await loadList<T>(url, (next, complete) => {
        if (isGone()) return;
        first = false;
        setRows(next);
        setState(complete ? "complete" : "partial");
      }, { isGone, parts });
    } catch (e: any) {
      if (isGone()) return;
      console.error(`Could not load ${url}`, e);
      setState((s) => (s === "complete" ? s : "failed"));
      setError(e?.message || "Could not load the list");
      if (!quiet) toast({ title: first ? "Could not load the list" : "Could not load the full list", description: e?.message, variant: "destructive" });
    }
  }, [url, quiet]);

  // Used after a save: the rows on screen stay until the new ones are all here.
  const reload = useCallback(() => load(false), [load]);

  useEffect(() => {
    if (url && !getSnapshot(url)) {
      setRows([]);
      setState("loading");
    }
    load(true);
    return () => { run.current++; };
  }, [url, load]);

  return { rows, setRows, reload, error, ready: state !== "loading", complete: state === "complete", loadingMore: state === "partial" };
}
