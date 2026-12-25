import { useMemo } from "react";
import { SearchIndex } from "@/lib/dsa";

/** Joins fields for searching. A new line keeps a match from running across two fields. */
export const searchText = (...fields: unknown[]) => fields.filter(Boolean).join("\n");

/**
 * Rows whose text contains the query, in O(log n + matches). The index is built on the first keystroke and reused
 * until the rows change, so pass a stable array (state or useMemo) and list anything else `textOf` reads in `deps`.
 */
export function useSearch<T>(items: readonly T[], textOf: (item: T) => string, query: string, deps: unknown[] = []): T[] {
  const getIndex = useMemo(() => {
    let index: SearchIndex<T> | undefined;
    return () => (index ??= new SearchIndex(items, textOf));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, ...deps]);
  return useMemo(() => (query.trim() ? getIndex().search(query) : (items as T[])), [getIndex, items, query]);
}
