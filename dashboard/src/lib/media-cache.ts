import { createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { logger } from "@/lib/logger";
import { requireAuth } from "@/lib/require-auth";

// These collections keep photos as base64 text inside each document. Reading them from MongoDB on every
// website visit used up the database transfer limit, so documents are kept here (memory + disk) and only
// the ones that changed are read again.
const NAMES = ["reels", "blogs", "photos"] as const;
export type MediaName = (typeof NAMES)[number];
export const isMediaName = (n: string): n is MediaName => (NAMES as readonly string[]).includes(n);

const CHECK_EVERY_MS = 10 * 60 * 1000;
const STAFF_WAIT_MS = 8000;
const VISITOR_WAIT_MS = 2000;
const DIR = path.join(process.cwd(), ".cache", "media");

type Entry = { sig: string; doc: any };
type Store = {
  entries: Record<string, Entry>;
  complete: boolean; // every document has been read at least once
  checkedAt: number;
  dirtyAt: number;
  diskRead: boolean;
  loading?: Promise<void>;
  publicJson?: string;
};

const g = globalThis as typeof globalThis & { __pnMedia?: Record<string, Store> };
const stores = (g.__pnMedia ??= {});
const storeOf = (name: MediaName): Store =>
  (stores[name] ??= { entries: {}, complete: false, checkedAt: 0, dirtyAt: 0, diskRead: false });

async function readDisk(name: MediaName, s: Store) {
  if (s.diskRead) return;
  s.diskRead = true;
  try {
    const saved = JSON.parse(await fs.readFile(path.join(DIR, `${name}.json`), "utf8"));
    if (!s.complete) Object.assign(s, { entries: saved.entries, complete: saved.complete });
  } catch {
    // Nothing saved yet.
  }
}

async function writeDisk(name: MediaName, s: Store) {
  try {
    await fs.mkdir(DIR, { recursive: true });
    const tmp = path.join(DIR, `${name}.${process.pid}.tmp`);
    await fs.writeFile(tmp, JSON.stringify({ entries: s.entries, complete: s.complete }));
    await fs.rename(tmp, path.join(DIR, `${name}.json`));
  } catch (error) {
    logger.warn("media-cache", `disk_write_failed:${name}`, { error });
  }
}

async function refresh(name: MediaName, s: Store) {
  const started = Date.now();
  const col = (await getDb()).collection(name);
  // Small reply: ids, dates and sizes only, no photos.
  const rows = await col
    .aggregate([{ $project: { updatedAt: 1, size: { $bsonSize: "$$ROOT" } } }])
    .toArray();
  const next: Record<string, Entry> = {};
  const changed: { id: any; sig: string }[] = [];
  for (const r of rows) {
    const sig = `${r.size}|${JSON.stringify(r.updatedAt ?? null)}`;
    const old = s.entries[String(r._id)];
    if (old?.sig === sig) next[String(r._id)] = old;
    else changed.push({ id: r._id, sig });
  }
  const removed = Object.keys(s.entries).length !== Object.keys(next).length;
  // One at a time, so a slow database still makes progress and a retry continues from here.
  for (const { id, sig } of changed) {
    const doc = await col.findOne({ _id: id });
    if (!doc) continue;
    next[String(id)] = { sig, doc: JSON.parse(JSON.stringify(doc)) };
    s.entries[String(id)] = next[String(id)];
    s.publicJson = undefined;
  }
  if (removed || changed.length || !s.complete) {
    s.entries = next;
    s.complete = true;
    s.publicJson = undefined;
    await writeDisk(name, s);
  }
  s.checkedAt = s.dirtyAt >= started ? 0 : Date.now();
}

function startRefresh(name: MediaName, s: Store) {
  return (s.loading ??= refresh(name, s)
    .catch(async (error) => {
      // Try again in a minute, not on every visit.
      s.checkedAt = Date.now() - CHECK_EVERY_MS + 60_000;
      logger.error("media-cache", `refresh_failed:${name}`, { error });
      if (!s.complete && Object.keys(s.entries).length) await writeDisk(name, s);
      throw error;
    })
    .finally(() => {
      s.loading = undefined;
    }));
}

/** After an edit or delete: read the database again. Twice at most, as a check may have started before the write. */
async function catchUp(name: MediaName, s: Store) {
  await readDisk(name, s);
  for (let i = 0; i < 2 && s.checkedAt === 0; i++) await startRefresh(name, s);
}

const timeOf = (d: any) => new Date(d?.createdAt || 0).getTime() || 0;

/** Newest first. `fresh` checks the database first (for staff); otherwise a saved copy is served at once. */
async function getMediaDocs(name: MediaName, fresh = false): Promise<any[]> {
  const s = storeOf(name);
  await readDisk(name, s);
  if (!s.complete) await startRefresh(name, s);
  else if (fresh) {
    await Promise.race([
      startRefresh(name, s).catch(() => {}),
      new Promise((r) => setTimeout(r, STAFF_WAIT_MS)),
    ]);
  } else if (s.dirtyAt && s.checkedAt === 0) {
    // Just edited: the old list points to photos that may be gone, so wait a little for the new one.
    await Promise.race([
      catchUp(name, s).catch(() => {}),
      new Promise((r) => setTimeout(r, VISITOR_WAIT_MS)),
    ]);
  } else if (Date.now() - s.checkedAt > CHECK_EVERY_MS) startRefresh(name, s).catch(() => {});
  return Object.values(s.entries)
    .map((e) => e.doc)
    .sort((a, b) => timeOf(b) - timeOf(a));
}

/** Call after a write: the saved copy is renewed at once. */
export function mediaChanged(name: string) {
  if (!isMediaName(name)) return;
  const s = storeOf(name);
  s.dirtyAt = Date.now();
  s.checkedAt = 0;
  catchUp(name, s).catch(() => {});
}

const BASE = "__MEDIA_BASE__";

function withLinks(value: any, trail: string): any {
  if (typeof value === "string") {
    if (!value.startsWith("data:image/")) return value;
    const v = createHash("sha1").update(value).digest("hex").slice(0, 10);
    return `${BASE}/api/media/${trail}?v=${v}`;
  }
  if (Array.isArray(value)) return value.map((x, i) => withLinks(x, `${trail}/${i}`));
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, x]) => [k, withLinks(x, `${trail}/${encodeURIComponent(k)}`)]),
    );
  return value;
}

function originOf(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  const local = /^(localhost|127\.|\[?::1)/.test(host);
  if (process.env.NODE_ENV === "production" && local)
    return process.env.PUBLIC_API_ORIGIN || "https://backend.pixelatenest.com";
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  return `${proto || (process.env.NODE_ENV === "production" ? "https" : url.protocol.slice(0, -1))}://${host}`;
}

/** The website gets image links; signed-in staff get full documents, because the edit forms save them back. */
export async function mediaListResponse(request: Request, name: MediaName, cors: Record<string, string>) {
  const auth = requireAuth(request);
  const role = String((auth.decoded as any)?.role || "").toLowerCase();
  if (!auth.error && role !== "client") {
    const docs = await getMediaDocs(name, true);
    const seesAuthors = role === "admin" || role === "staff";
    return NextResponse.json(
      seesAuthors ? docs : docs.map(({ createdBy, createdByName, ...d }) => d),
      { headers: { ...cors, "Cache-Control": "private, no-store" } },
    );
  }
  const docs = await getMediaDocs(name);
  const s = storeOf(name);
  s.publicJson ??= JSON.stringify(
    docs.map(({ createdBy, createdByName, ...d }) => withLinks(d, `${name}/${d._id}`)),
  );
  return new NextResponse(s.publicJson.replaceAll(BASE, originOf(request)), {
    headers: {
      ...cors,
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=60, stale-while-revalidate=600",
      Vary: "Authorization",
    },
  });
}

export async function getMediaImage(name: MediaName, id: string, trail: string[]) {
  await getMediaDocs(name);
  let value: any = storeOf(name).entries[id]?.doc;
  for (const key of trail) {
    if (!value || typeof value !== "object" || !Object.hasOwn(value, key)) return null;
    value = value[key];
  }
  const m = typeof value === "string" && value.match(/^data:(image\/[\w.+-]+)[^,]*;base64,/);
  if (!m) return null;
  return { type: m[1], body: Buffer.from(value.slice(m[0].length), "base64") };
}
