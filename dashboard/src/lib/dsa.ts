/**
 * Core DSA helpers for dashboard hot paths.
 *
 * Complexity notes:
 * - Hash map indexing (`buildIndexMap`, `groupByMap`): O(n) build, O(1) lookup.
 * - Binary search helpers (`lowerBound`, `upperBound`, `binarySearchBy`): O(log n) on sorted arrays.
 * - Range slice (`rangeSliceByNumber`): O(log n + k) where k is number of matching items.
 * - `RingBuffer`: O(1) push/evict circular buffer (avoids O(n) Array.shift()).
 * - `topK`: O(n log k) binary min-heap extraction (beats O(n log n) full sort for small k).
 * - `LruCache`: O(1) get/set with TTL eviction via Map insertion order.
 */

export function buildIndexMap<T, K = string>(
  items: readonly T[] | null | undefined,
  getKey: (item: T) => K | null | undefined,
): Map<K, T> {
  const map = new Map<K, T>();
  if (!items) return map;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const key = getKey(item);
    if (key !== null && key !== undefined && key !== "") {
      map.set(key, item);
    }
  }
  return map;
}

export function groupByMap<T, K>(
  items: readonly T[] | null | undefined,
  getKey: (item: T) => K,
): Map<K, T[]> {
  const map = new Map<K, T[]>();
  if (!items) return map;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const key = getKey(item);
    const bucket = map.get(key);
    if (bucket) bucket.push(item);
    else map.set(key, [item]);
  }
  return map;
}

/**
 * First index i in sorted array where keyFn(arr[i]) >= target. O(log n).
 */
export function lowerBound<T>(
  sorted: readonly T[],
  target: number,
  keyFn: (item: T) => number,
): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (keyFn(sorted[mid]) < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * First index i in sorted array where keyFn(arr[i]) > target. O(log n).
 */
export function upperBound<T>(
  sorted: readonly T[],
  target: number,
  keyFn: (item: T) => number,
): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (keyFn(sorted[mid]) <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Exact lookup on ascending-sorted array by numeric key. O(log n).
 */
export function binarySearchBy<T>(
  sorted: readonly T[],
  target: number,
  keyFn: (item: T) => number,
): number {
  const idx = lowerBound(sorted, target, keyFn);
  if (idx < sorted.length && keyFn(sorted[idx]) === target) return idx;
  return -1;
}

/**
 * Returns slice of items with min <= keyFn(item) <= max on an ascending-sorted array. O(log n + k).
 */
export function rangeSliceByNumber<T>(
  sorted: readonly T[],
  min: number,
  max: number,
  keyFn: (item: T) => number,
): T[] {
  const start = lowerBound(sorted, min, keyFn);
  const end = upperBound(sorted, max, keyFn);
  return start < end ? sorted.slice(start, end) : [];
}

/**
 * Fixed-capacity circular buffer. O(1) push with automatic oldest-item overwrite.
 */
export class RingBuffer<T> {
  private readonly buf: (T | undefined)[];
  private head = 0; // next write slot
  private count = 0;

  constructor(private readonly maxSize: number) {
    if (maxSize < 1) throw new Error("RingBuffer maxSize must be >= 1");
    this.buf = new Array(maxSize);
  }

  push(item: T): void {
    this.buf[this.head] = item;
    this.head = (this.head + 1) % this.maxSize;
    if (this.count < this.maxSize) this.count++;
  }

  get size(): number {
    return this.count;
  }

  /** Returns up to `limit` newest items in newest-first order. O(min(limit, size)). */
  toArrayNewestFirst(limit = this.count): T[] {
    const take = Math.max(0, Math.min(limit, this.count));
    const out: T[] = new Array(take);
    for (let i = 0; i < take; i++) {
      const idx = (this.head - 1 - i + this.maxSize) % this.maxSize;
      out[i] = this.buf[idx] as T;
    }
    return out;
  }

  clear(): void {
    this.buf.fill(undefined);
    this.head = 0;
    this.count = 0;
  }
}

/**
 * Binary min-heap based Top-K selection (highest scores first). O(n log k).
 */
export function topK<T>(
  items: readonly T[] | null | undefined,
  k: number,
  scoreFn: (item: T) => number,
): T[] {
  if (!items || items.length === 0 || k <= 0) return [];
  if (k >= items.length) {
    return items.slice().sort((a, b) => scoreFn(b) - scoreFn(a));
  }

  type Entry = { item: T; score: number };
  const heap: Entry[] = [];

  const siftUp = (i: number) => {
    while (i > 0) {
      const p = (i - 1) >>> 1;
      if (heap[p].score <= heap[i].score) break;
      const tmp = heap[p];
      heap[p] = heap[i];
      heap[i] = tmp;
      i = p;
    }
  };

  const siftDown = (i: number) => {
    const n = heap.length;
    while (true) {
      let smallest = i;
      const l = (i << 1) + 1;
      const r = l + 1;
      if (l < n && heap[l].score < heap[smallest].score) smallest = l;
      if (r < n && heap[r].score < heap[smallest].score) smallest = r;
      if (smallest === i) break;
      const tmp = heap[smallest];
      heap[smallest] = heap[i];
      heap[i] = tmp;
      i = smallest;
    }
  };

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const score = scoreFn(item);
    if (heap.length < k) {
      heap.push({ item, score });
      siftUp(heap.length - 1);
    } else if (score > heap[0].score) {
      heap[0] = { item, score };
      siftDown(0);
    }
  }

  return heap.sort((a, b) => b.score - a.score).map((e) => e.item);
}

/**
 * O(1) LRU cache with optional TTL expiration using Map insertion order.
 */
export class LruCache<K, V> {
  private readonly store = new Map<K, { value: V; expiresAt: number }>();

  constructor(
    private readonly maxEntries: number,
    private readonly ttlMs: number = 0,
  ) {}

  get(key: K): V | undefined {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (this.ttlMs > 0 && Date.now() > hit.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh recency in O(1)
    this.store.delete(key);
    this.store.set(key, hit);
    return hit.value;
  }

  set(key: K, value: V): void {
    if (this.store.has(key)) this.store.delete(key);
    else if (this.store.size >= this.maxEntries) {
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) this.store.delete(oldest);
    }
    this.store.set(key, {
      value,
      expiresAt: this.ttlMs > 0 ? Date.now() + this.ttlMs : Infinity,
    });
  }

  delete(key: K): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}
