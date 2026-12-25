import { apiFetch, writes } from "@/lib/api-fetch";

const FIRST = 30; // about one screen, so the page fills quickly
const REST = 500; // the most lib/page-of.ts allows

// Last full answer per URL. Kept in memory only: client and money data should not stay on the disk.
const snapshots = new Map<string, { data: any; writes: number }>();

export const clearSnapshots = () => snapshots.clear();

/** The last answer for this URL, unless something was saved since then. */
export function getSnapshot<T>(url: string): T | undefined {
  const s = snapshots.get(url);
  return s && s.writes === writes.count ? s.data : undefined;
}

async function get(url: string) {
  const res = await apiFetch(url, { cache: "no-store" });
  const body = await res.json().catch(() => null);
  if (!res.ok || body === null || body.success === false) throw new Error(body?.error || `Request failed (${res.status})`);
  return { body, more: res.headers.get("x-more") === "1" };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rowId = (row: any) => String(row?._id ?? row?.id ?? "");

/**
 * Loads a list in parts: the first screen of rows, then the rest. `onRows` gets all rows so far each time.
 * A snapshot is shown first when there is one, and is then replaced in one go. `parts: false` also swaps in one go.
 * A route takes part by using pageOf/withMore from lib/page-of.ts; any other route just answers in one part.
 */
export async function loadList<T>(
  url: string,
  onRows: (rows: T[], complete: boolean) => void,
  { isGone = () => false, parts = true }: { isGone?: () => boolean; parts?: boolean } = {},
) {
  const old = getSnapshot<T[]>(url);
  if (old) onRows(old, true);

  // After a save the rows read so far may be old, so read again instead of undoing the change on screen.
  for (let attempt = 0; ; attempt++) {
    const start = writes.count;
    const changed = () => writes.count !== start;
    const inParts = parts && !old && attempt === 0;
    const rows = new Map<string, T>();
    let limit = inParts ? FIRST : REST;
    let skip = 0;
    for (;;) {
      const { body, more } = await get(`${url}${url.includes("?") ? "&" : "?"}skip=${skip}&limit=${limit}`);
      if (isGone()) return;
      if (!Array.isArray(body)) throw new Error("The server did not send a list");
      body.forEach((row, i) => rows.set(rowId(row) || `row-${skip + i}`, row));
      if (changed()) break;
      if (!more) {
        const all = [...rows.values()];
        snapshots.set(url, { data: all, writes: writes.count });
        onRows(all, true);
        return;
      }
      if (inParts) onRows([...rows.values()], false);
      skip += limit;
      limit = REST;
    }
    while (writes.pending > 0) {
      await sleep(100);
      if (isGone()) return;
    }
    if (attempt >= 5) throw new Error("The list kept changing while it was loading");
  }
}

/** Loads one report: the snapshot first when there is one, then the fresh answer. */
export async function loadReport<T>(url: string, onData: (data: T) => void) {
  const old = getSnapshot<T>(url);
  if (old) onData(old);
  const { body } = await get(url);
  snapshots.set(url, { data: body, writes: writes.count });
  onData(body);
}
