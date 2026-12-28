module.exports = [
"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/client-access.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// What a logged-in *client* may call. Everything else is staff only. Add a line here when a client page needs a new API.
__turbopack_context__.s([
    "clientMayCall",
    ()=>clientMayCall
]);
const ALLOWED = [
    [
        "GET POST PATCH PUT DELETE",
        /^\/api\/auth(\/|$)/
    ],
    [
        "GET PATCH POST",
        /^\/api\/me$/
    ],
    [
        "POST",
        /^\/api\/upload\/avatar$/
    ],
    [
        "GET",
        /^\/api\/(projects|invoices|quotations|clients|tasks|my\/dashboard|settings\/client-sidebar)$/
    ],
    [
        "POST",
        /^\/api\/erp-events$/
    ],
    [
        "GET POST",
        /^\/api\/support-tickets$/
    ],
    [
        "GET POST",
        /^\/api\/payment-proofs$/
    ],
    [
        "POST",
        /^\/api\/projects\/[^/]+\/review$/
    ],
    [
        "GET",
        /^\/api\/deliverables$/
    ],
    [
        "GET",
        /^\/api\/payment-proofs\/[^/]+$/
    ],
    [
        "GET PATCH DELETE",
        /^\/api\/support-tickets\/[^/]+$/
    ]
];
function clientMayCall(method, pathname) {
    const path = pathname.replace(/\/+$/, "");
    return ALLOWED.some(([methods, re])=>methods.split(" ").includes(method) && re.test(path));
}
}),
"[externals]/crypto [external] (crypto, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("crypto", () => require("crypto"));

module.exports = mod;
}),
"[externals]/buffer [external] (buffer, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("buffer", () => require("buffer"));

module.exports = mod;
}),
"[externals]/stream [external] (stream, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("stream", () => require("stream"));

module.exports = mod;
}),
"[externals]/util [external] (util, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("util", () => require("util"));

module.exports = mod;
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/auth.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "hashPassword",
    ()=>hashPassword,
    "signToken",
    ()=>signToken,
    "verifyPassword",
    ()=>verifyPassword,
    "verifyPasswordAsync",
    ()=>verifyPasswordAsync,
    "verifyToken",
    ()=>verifyToken
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$bcryptjs$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/bcryptjs/index.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$jsonwebtoken$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/jsonwebtoken/index.js [app-route] (ecmascript)");
;
;
function getJwtSecret() {
    const secret = process.env.JWT_SECRET?.trim();
    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }
    return secret;
}
function hashPassword(password) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$bcryptjs$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].hashSync(password, 10);
}
function verifyPassword(password, hash) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$bcryptjs$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].compareSync(password, hash);
}
async function verifyPasswordAsync(password, hash) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$bcryptjs$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].compare(password, hash);
}
function signToken(payload, opts = {}) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$jsonwebtoken$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].sign(payload, getJwtSecret(), {
        expiresIn: "7d",
        ...opts
    });
}
function verifyToken(token) {
    try {
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$jsonwebtoken$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].verify(token, getJwtSecret());
    } catch (e) {
        return null;
    }
}
const __TURBOPACK__default__export__ = {
    hashPassword,
    verifyPassword,
    signToken,
    verifyToken
};
}),
"[externals]/events [external] (events, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("events", () => require("events"));

module.exports = mod;
}),
"[externals]/url [external] (url, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("url", () => require("url"));

module.exports = mod;
}),
"[externals]/fs [external] (fs, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("fs", () => require("fs"));

module.exports = mod;
}),
"[externals]/http [external] (http, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("http", () => require("http"));

module.exports = mod;
}),
"[externals]/https [external] (https, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("https", () => require("https"));

module.exports = mod;
}),
"[externals]/zlib [external] (zlib, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("zlib", () => require("zlib"));

module.exports = mod;
}),
"[externals]/net [external] (net, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("net", () => require("net"));

module.exports = mod;
}),
"[externals]/dns [external] (dns, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("dns", () => require("dns"));

module.exports = mod;
}),
"[externals]/os [external] (os, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("os", () => require("os"));

module.exports = mod;
}),
"[externals]/path [external] (path, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
}),
"[externals]/tls [external] (tls, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("tls", () => require("tls"));

module.exports = mod;
}),
"[externals]/child_process [external] (child_process, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("child_process", () => require("child_process"));

module.exports = mod;
}),
"[externals]/mongodb [external] (mongodb, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("mongodb", () => require("mongodb"));

module.exports = mod;
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/dsa.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Core DSA helpers for dashboard hot paths.
 *
 * Complexity notes:
 * - Hash map indexing (`buildIndexMap`, `groupByMap`): O(n) build, O(1) lookup.
 * - Binary search helpers (`lowerBound`, `upperBound`, `binarySearchBy`): O(log n) on sorted arrays.
 * - Range slice (`rangeSliceByNumber`): O(log n + k) where k is number of matching items.
 * - `RingBuffer`: O(1) push/evict circular buffer (avoids O(n) Array.shift()).
 * - `topK`: O(n log k) binary min-heap extraction (beats O(n log n) full sort for small k).
 * - `SearchIndex`: O(log n + k) "contains" text search (used by every search box through `useSearch`).
 * - `LruCache`: O(1) get/set with TTL eviction via Map insertion order.
 */ __turbopack_context__.s([
    "LruCache",
    ()=>LruCache,
    "RingBuffer",
    ()=>RingBuffer,
    "SearchIndex",
    ()=>SearchIndex,
    "binarySearchBy",
    ()=>binarySearchBy,
    "buildIndexMap",
    ()=>buildIndexMap,
    "groupByMap",
    ()=>groupByMap,
    "lowerBound",
    ()=>lowerBound,
    "rangeSliceByNumber",
    ()=>rangeSliceByNumber,
    "topK",
    ()=>topK,
    "upperBound",
    ()=>upperBound
]);
function buildIndexMap(items, getKey) {
    const map = new Map();
    if (!items) return map;
    for(let i = 0; i < items.length; i++){
        const item = items[i];
        const key = getKey(item);
        if (key !== null && key !== undefined && key !== "") {
            map.set(key, item);
        }
    }
    return map;
}
function groupByMap(items, getKey) {
    const map = new Map();
    if (!items) return map;
    for(let i = 0; i < items.length; i++){
        const item = items[i];
        const key = getKey(item);
        const bucket = map.get(key);
        if (bucket) bucket.push(item);
        else map.set(key, [
            item
        ]);
    }
    return map;
}
function lowerBound(sorted, target, keyFn) {
    let lo = 0;
    let hi = sorted.length;
    while(lo < hi){
        const mid = lo + hi >>> 1;
        if (keyFn(sorted[mid]) < target) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}
function upperBound(sorted, target, keyFn) {
    let lo = 0;
    let hi = sorted.length;
    while(lo < hi){
        const mid = lo + hi >>> 1;
        if (keyFn(sorted[mid]) <= target) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}
function binarySearchBy(sorted, target, keyFn) {
    const idx = lowerBound(sorted, target, keyFn);
    if (idx < sorted.length && keyFn(sorted[idx]) === target) return idx;
    return -1;
}
function rangeSliceByNumber(sorted, min, max, keyFn) {
    const start = lowerBound(sorted, min, keyFn);
    const end = upperBound(sorted, max, keyFn);
    return start < end ? sorted.slice(start, end) : [];
}
class RingBuffer {
    maxSize;
    buf;
    head;
    count;
    constructor(maxSize){
        this.maxSize = maxSize;
        this.head = 0; // next write slot
        this.count = 0;
        if (maxSize < 1) throw new Error("RingBuffer maxSize must be >= 1");
        this.buf = new Array(maxSize);
    }
    push(item) {
        this.buf[this.head] = item;
        this.head = (this.head + 1) % this.maxSize;
        if (this.count < this.maxSize) this.count++;
    }
    get size() {
        return this.count;
    }
    /** Returns up to `limit` newest items in newest-first order. O(min(limit, size)). */ toArrayNewestFirst(limit = this.count) {
        const take = Math.max(0, Math.min(limit, this.count));
        const out = new Array(take);
        for(let i = 0; i < take; i++){
            const idx = (this.head - 1 - i + this.maxSize) % this.maxSize;
            out[i] = this.buf[idx];
        }
        return out;
    }
    clear() {
        this.buf.fill(undefined);
        this.head = 0;
        this.count = 0;
    }
}
function topK(items, k, scoreFn) {
    if (!items || items.length === 0 || k <= 0) return [];
    if (k >= items.length) {
        return items.slice().sort((a, b)=>scoreFn(b) - scoreFn(a));
    }
    const heap = [];
    const siftUp = (i)=>{
        while(i > 0){
            const p = i - 1 >>> 1;
            if (heap[p].score <= heap[i].score) break;
            const tmp = heap[p];
            heap[p] = heap[i];
            heap[i] = tmp;
            i = p;
        }
    };
    const siftDown = (i)=>{
        const n = heap.length;
        while(true){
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
    for(let i = 0; i < items.length; i++){
        const item = items[i];
        const score = scoreFn(item);
        if (heap.length < k) {
            heap.push({
                item,
                score
            });
            siftUp(heap.length - 1);
        } else if (score > heap[0].score) {
            heap[0] = {
                item,
                score
            };
            siftDown(0);
        }
    }
    return heap.sort((a, b)=>b.score - a.score).map((e)=>e.item);
}
class LruCache {
    maxEntries;
    ttlMs;
    store;
    constructor(maxEntries, ttlMs = 0){
        this.maxEntries = maxEntries;
        this.ttlMs = ttlMs;
        this.store = new Map();
    }
    get(key) {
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
    set(key, value) {
        if (this.store.has(key)) this.store.delete(key);
        else if (this.store.size >= this.maxEntries) {
            const oldest = this.store.keys().next().value;
            if (oldest !== undefined) this.store.delete(oldest);
        }
        this.store.set(key, {
            value,
            expiresAt: this.ttlMs > 0 ? Date.now() + this.ttlMs : Infinity
        });
    }
    delete(key) {
        this.store.delete(key);
    }
    clear() {
        this.store.clear();
    }
}
class SearchIndex {
    items;
    texts;
    suffixes;
    /** Row numbers holding each suffix, same order as `suffixes`. */ rowsOf;
    constructor(items, textOf){
        this.items = items;
        this.texts = items.map((item)=>textOf(item).toLowerCase());
        const wordRows = new Map();
        this.texts.forEach((text, row)=>{
            for (const word of new Set(text.split(/\s+/))){
                if (!word) continue;
                const rows = wordRows.get(word);
                if (rows) rows.push(row);
                else wordRows.set(word, [
                    row
                ]);
            }
        });
        const bySuffix = new Map();
        for (const [word, rows] of wordRows){
            for(let i = 0; i < word.length; i++){
                const suffix = word.slice(i);
                const lists = bySuffix.get(suffix);
                if (lists) lists.push(rows);
                else bySuffix.set(suffix, [
                    rows
                ]);
            }
        }
        this.suffixes = [
            ...bySuffix.keys()
        ].sort();
        this.rowsOf = this.suffixes.map((s)=>{
            const lists = bySuffix.get(s);
            return lists.length === 1 ? lists[0] : lists.flat();
        });
    }
    /** First suffix from `lo` on for which `before` is false. O(log n). */ firstNot(lo, before) {
        let hi = this.suffixes.length;
        while(lo < hi){
            const mid = lo + hi >>> 1;
            if (before(this.suffixes[mid])) lo = mid + 1;
            else hi = mid;
        }
        return lo;
    }
    rowsWith(word) {
        const start = this.firstNot(0, (s)=>s < word);
        const end = this.firstNot(start, (s)=>s.startsWith(word));
        const rows = new Set();
        for(let i = start; i < end; i++)for (const row of this.rowsOf[i])rows.add(row);
        return rows;
    }
    /** Matching items in their original order. An empty query matches everything. */ search(query) {
        const q = query.trim().toLowerCase();
        if (!q) return [
            ...this.items
        ];
        const words = q.split(/\s+/);
        let rows = this.rowsWith(words[0]);
        for(let i = 1; i < words.length && rows.size; i++){
            const next = this.rowsWith(words[i]);
            if (next.size < rows.size) rows = next;
        }
        let found = [
            ...rows
        ];
        // Several words: they must also stand together, exactly as typed.
        if (words.length > 1) found = found.filter((row)=>this.texts[row].includes(q));
        return found.sort((a, b)=>a - b).map((row)=>this.items[row]);
    }
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/logger.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createRequestId",
    ()=>createRequestId,
    "getRecentLogs",
    ()=>getRecentLogs,
    "logger",
    ()=>logger,
    "withApiLogging",
    ()=>withApiLogging
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$dsa$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/dsa.ts [app-route] (ecmascript)");
;
const LEVEL_WEIGHT = {
    debug: 10,
    info: 20,
    warn: 30,
    error: 40
};
const REDACT_KEYS = new Set([
    "password",
    "pass",
    "token",
    "authorization",
    "secret",
    "apikey",
    "api_key",
    "cookie",
    "otp",
    "hash",
    "pin",
    "creditcard",
    "cvv",
    "logo",
    "photo",
    "thumbnailbase64"
]);
function getMinLevel() {
    const env = (process.env.LOG_LEVEL || "").toLowerCase();
    if (env === "debug" || env === "info" || env === "warn" || env === "error") {
        return env;
    }
    return ("TURBOPACK compile-time falsy", 0) ? "TURBOPACK unreachable" : "debug";
}
function sanitize(value, depth = 0) {
    if (depth > 4) return "[truncated]";
    if (value === null || value === undefined) return value;
    if (typeof value === "string") {
        return value.length > 500 ? `${value.slice(0, 500)}…` : value;
    }
    if (typeof value !== "object") return value;
    if (Array.isArray(value)) {
        return value.slice(0, 20).map((v)=>sanitize(v, depth + 1));
    }
    const out = {};
    for (const [k, v] of Object.entries(value)){
        if (REDACT_KEYS.has(k.toLowerCase())) {
            out[k] = "[redacted]";
        } else {
            out[k] = sanitize(v, depth + 1);
        }
    }
    return out;
}
function serializeError(err) {
    if (!err) return undefined;
    if (err instanceof Error) {
        return {
            name: err.name,
            message: err.message,
            stack: ("TURBOPACK compile-time falsy", 0) ? "TURBOPACK unreachable" : err.stack
        };
    }
    return {
        message: String(err)
    };
}
// Keep last 500 entries in an O(1) circular buffer (survives Next.js dev hot reload via globalThis).
const g = globalThis;
const logRing = g.__pnLogRing ??= new __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$dsa$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["RingBuffer"](500);
function write(level, scope, event, fields) {
    if (LEVEL_WEIGHT[level] < LEVEL_WEIGHT[getMinLevel()]) return;
    const entry = {
        timestamp: new Date().toISOString(),
        level,
        scope,
        event,
        ...fields?.requestId ? {
            requestId: fields.requestId
        } : {},
        ...fields?.method ? {
            method: fields.method
        } : {},
        ...fields?.path ? {
            path: fields.path
        } : {},
        ...fields?.status !== undefined ? {
            status: fields.status
        } : {},
        ...fields?.durationMs !== undefined ? {
            durationMs: fields.durationMs
        } : {},
        ...fields?.userId ? {
            userId: fields.userId
        } : {},
        ...fields?.meta ? {
            meta: sanitize(fields.meta)
        } : {},
        ...fields?.error ? {
            error: serializeError(fields.error)
        } : {}
    };
    logRing.push(entry);
    const line = ("TURBOPACK compile-time falsy", 0) ? "TURBOPACK unreachable" : `[${entry.timestamp}] [${level.toUpperCase()}] [${scope}] ${event}${entry.method ? ` ${entry.method} ${entry.path || ""}` : ""}${entry.status !== undefined ? ` -> ${entry.status}` : ""}${entry.durationMs !== undefined ? ` (${entry.durationMs}ms)` : ""}${entry.meta ? ` ${JSON.stringify(entry.meta)}` : ""}${entry.error ? ` | ERR: ${entry.error.message}` : ""}`;
    if (level === "error") console.error(line);
    else if (level === "warn") console.warn(line);
    else console.log(line);
}
const logger = {
    debug: (scope, event, fields)=>write("debug", scope, event, fields),
    info: (scope, event, fields)=>write("info", scope, event, fields),
    warn: (scope, event, fields)=>write("warn", scope, event, fields),
    error: (scope, event, fields)=>write("error", scope, event, fields)
};
function getRecentLogs(opts) {
    const limit = Math.max(1, Math.min(opts?.limit ?? 100, 500));
    const raw = logRing.toArrayNewestFirst(500);
    if (!opts?.level && !opts?.scope) return raw.slice(0, limit);
    const scopeFilter = opts.scope?.toLowerCase();
    const minWeight = opts.level ? LEVEL_WEIGHT[opts.level] : 0;
    const out = [];
    for(let i = 0; i < raw.length && out.length < limit; i++){
        const e = raw[i];
        if (minWeight && LEVEL_WEIGHT[e.level] < minWeight) continue;
        if (scopeFilter && !e.scope.toLowerCase().includes(scopeFilter)) continue;
        out.push(e);
    }
    return out;
}
function createRequestId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
function withApiLogging(scope, handler) {
    return async (...args)=>{
        const req = args[0];
        const start = Date.now();
        const requestId = req.headers.get("x-request-id") || createRequestId();
        let path = "/";
        try {
            path = new URL(req.url).pathname;
        } catch  {}
        const method = req.method;
        try {
            const res = await handler(...args);
            const durationMs = Date.now() - start;
            const status = res.status;
            const level = status >= 500 ? "error" : status >= 400 ? "warn" : "info";
            write(level, scope, "request_complete", {
                requestId,
                method,
                path,
                status,
                durationMs
            });
            res.headers.set("x-request-id", requestId);
            return res;
        } catch (error) {
            const durationMs = Date.now() - start;
            write("error", scope, "request_error", {
                requestId,
                method,
                path,
                status: 500,
                durationMs,
                error
            });
            throw error;
        }
    };
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/db-indexes.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ensureDbIndexes",
    ()=>ensureDbIndexes
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/logger.ts [app-route] (ecmascript)");
;
const g = globalThis;
function ensureDbIndexes(db) {
    if (g.__pnIndexesEnsured) return;
    g.__pnIndexesEnsured = true;
    const start = Date.now();
    const specs = [
        // Expenses & Fixed Expenses
        {
            collection: "expenses",
            index: {
                date: -1,
                createdAt: -1,
                _id: -1
            }
        },
        {
            collection: "expenses",
            index: {
                category: 1,
                date: -1
            }
        },
        {
            collection: "expenses",
            index: {
                status: 1,
                date: -1
            }
        },
        {
            collection: "expenses",
            index: {
                fixedExpenseId: 1,
                fixedExpenseMonth: 1
            }
        },
        {
            collection: "fixedExpenses",
            index: {
                active: 1,
                createdAt: -1
            }
        },
        {
            collection: "fixedExpenses",
            index: {
                "payments.month": 1
            }
        },
        // Invoices, Projects, Clients
        {
            collection: "invoices",
            index: {
                createdAt: -1,
                _id: -1
            }
        },
        {
            collection: "invoices",
            index: {
                clientId: 1,
                createdAt: -1
            }
        },
        {
            collection: "invoices",
            index: {
                status: 1
            }
        },
        {
            collection: "invoices",
            index: {
                invoiceNo: 1
            }
        },
        {
            collection: "invoices",
            index: {
                projectId: 1
            }
        },
        {
            collection: "invoices",
            index: {
                quotationId: 1
            }
        },
        {
            collection: "invoices",
            index: {
                retainerId: 1,
                billingPeriod: 1
            }
        },
        {
            collection: "invoices",
            index: {
                renewalDate: 1
            }
        },
        {
            collection: "invoices",
            index: {
                whatsapp_message_id: 1
            }
        },
        {
            collection: "projects",
            index: {
                status: 1,
                createdAt: -1
            }
        },
        {
            collection: "projects",
            index: {
                clientId: 1
            }
        },
        {
            collection: "projects",
            index: {
                createdAt: -1,
                _id: -1
            }
        },
        {
            collection: "projects",
            index: {
                quotationId: 1
            }
        },
        {
            collection: "projects",
            index: {
                "assignees.id": 1
            }
        },
        {
            collection: "clients",
            index: {
                name: 1
            }
        },
        // Users & Audit Logs
        {
            collection: "users",
            index: {
                email: 1
            }
        },
        {
            collection: "users",
            index: {
                jobRole: 1,
                name: 1
            }
        },
        {
            collection: "audit_logs",
            index: {
                at: -1
            }
        },
        {
            collection: "audit_logs",
            index: {
                entityType: 1,
                entityId: 1
            }
        },
        // Reels & Work Gallery
        {
            collection: "reels",
            index: {
                createdAt: -1
            }
        },
        {
            collection: "workGallery",
            index: {
                showOn: 1,
                createdAt: -1
            }
        },
        // Tasks, milestones and other project records
        {
            collection: "tasks",
            index: {
                createdAt: -1,
                _id: -1
            }
        },
        {
            collection: "tasks",
            index: {
                assigneeId: 1,
                createdAt: -1,
                _id: -1
            }
        },
        {
            collection: "tasks",
            index: {
                projectId: 1
            }
        },
        {
            collection: "milestones",
            index: {
                projectId: 1,
                dueDate: 1
            }
        },
        {
            collection: "milestones",
            index: {
                ownerId: 1,
                dueDate: 1
            }
        },
        {
            collection: "deliverables",
            index: {
                projectId: 1,
                createdAt: -1
            }
        },
        {
            collection: "deliverables",
            index: {
                createdBy: 1,
                updatedAt: -1
            }
        },
        {
            collection: "time_entries",
            index: {
                employeeId: 1,
                date: -1
            }
        },
        {
            collection: "time_entries",
            index: {
                projectId: 1,
                date: -1
            }
        },
        {
            collection: "project_action_logs",
            index: {
                projectId: 1,
                createdAt: -1
            }
        },
        {
            collection: "project_action_logs",
            index: {
                createdAt: -1
            }
        },
        {
            collection: "journey_events",
            index: {
                "metadata.projectId": 1,
                type: 1
            }
        },
        {
            collection: "journey_events",
            index: {
                "metadata.quotationId": 1
            }
        },
        // Quotations, onboarding, approvals (looked up by `clientId` or the older `client`)
        {
            collection: "quotations",
            index: {
                createdAt: -1,
                _id: -1
            }
        },
        {
            collection: "quotations",
            index: {
                clientId: 1,
                createdAt: -1
            }
        },
        {
            collection: "quotations",
            index: {
                client: 1
            }
        },
        {
            collection: "quotations",
            index: {
                projectId: 1
            }
        },
        {
            collection: "onboardings",
            index: {
                clientId: 1,
                createdAt: -1
            }
        },
        {
            collection: "onboardings",
            index: {
                client: 1
            }
        },
        {
            collection: "nda_approvals",
            index: {
                clientId: 1,
                createdAt: -1
            }
        },
        {
            collection: "nda_approvals",
            index: {
                client: 1
            }
        },
        {
            collection: "brand_guides",
            index: {
                clientId: 1,
                createdAt: -1
            }
        },
        // Sales and support
        {
            collection: "leads",
            index: {
                stage: 1,
                createdAt: -1
            }
        },
        {
            collection: "leads",
            index: {
                createdAt: -1
            }
        },
        {
            collection: "deals",
            index: {
                stage: 1,
                createdAt: -1
            }
        },
        {
            collection: "deals",
            index: {
                createdAt: -1
            }
        },
        {
            collection: "activities",
            index: {
                entityType: 1,
                entityId: 1,
                at: -1
            }
        },
        {
            collection: "enquiries",
            index: {
                createdAt: -1
            }
        },
        {
            collection: "supportTickets",
            index: {
                createdAt: -1
            }
        },
        {
            collection: "supportTickets",
            index: {
                clientId: 1,
                createdAt: -1
            }
        },
        {
            collection: "supportTickets",
            index: {
                source: 1,
                createdAt: -1
            }
        },
        {
            collection: "supportTickets",
            index: {
                hrmsTicketId: 1
            }
        },
        {
            collection: "supportTickets",
            index: {
                nestleadsTicketId: 1
            }
        },
        {
            collection: "supportTickets",
            index: {
                nestgymTicketId: 1
            }
        },
        {
            collection: "reviews",
            index: {
                approved: 1,
                createdAt: -1
            }
        },
        {
            collection: "reviews",
            index: {
                createdAt: -1
            }
        },
        {
            collection: "bookings",
            index: {
                createdAt: -1
            }
        },
        // Payments
        {
            collection: "payments",
            index: {
                receivedAt: -1
            }
        },
        {
            collection: "payment_links",
            index: {
                token: 1
            }
        },
        {
            collection: "payment_proofs",
            index: {
                invoiceId: 1,
                status: 1
            }
        },
        {
            collection: "retainers",
            index: {
                status: 1,
                billingDay: 1
            }
        },
        {
            collection: "portal_passes",
            index: {
                codeHash: 1
            }
        },
        // WhatsApp: the webhook looks up every message by its id
        {
            collection: "whatsapp_messages",
            index: {
                messageId: 1
            }
        },
        {
            collection: "whatsapp_messages",
            index: {
                quotationId: 1
            }
        },
        {
            collection: "whatsapp_messages",
            index: {
                phone: 1,
                timestamp: 1
            }
        },
        {
            collection: "whatsapp_messages",
            index: {
                timestamp: -1
            }
        },
        {
            collection: "whatsapp_messages",
            index: {
                campaignId: 1,
                status: 1
            }
        },
        {
            collection: "whatsapp_templates",
            index: {
                name: 1
            }
        },
        // Sessions, notifications and logs
        {
            collection: "auth_sessions",
            index: {
                userId: 1,
                createdAt: -1
            }
        },
        {
            collection: "auth_sessions",
            index: {
                revoked: 1,
                exp: 1
            }
        },
        {
            collection: "notifications",
            index: {
                userId: 1,
                readAt: 1,
                createdAt: -1
            }
        },
        {
            collection: "erp_events",
            index: {
                createdAt: -1
            }
        },
        {
            collection: "data_changes",
            index: {
                at: -1
            }
        },
        {
            collection: "data_changes",
            index: {
                entity: 1,
                at: -1
            }
        },
        // Careers and media
        {
            collection: "applications",
            index: {
                jobId: 1,
                appliedAt: -1
            }
        },
        {
            collection: "photos",
            index: {
                createdAt: -1
            }
        },
        {
            collection: "meetings",
            index: {
                startAt: -1
            }
        },
        {
            collection: "content_items",
            index: {
                clientId: 1,
                scheduledAt: 1
            }
        },
        // Older records are looked up by their own `id`
        ...[
            "clients",
            "users",
            "projects",
            "invoices",
            "quotations",
            "supportTickets",
            "inventory",
            "tasks",
            "services"
        ].map((collection)=>({
                collection,
                index: {
                    id: 1
                }
            })),
        {
            collection: "inventory",
            index: {
                itemName: 1
            }
        },
        {
            collection: "erp_events",
            index: {
                type: 1,
                createdAt: -1
            }
        },
        {
            collection: "invoices",
            index: {
                "paymentHistory.receiptNo": 1
            }
        },
        {
            collection: "invoices",
            index: {
                whatsapp_sent_at: -1
            }
        },
        {
            collection: "payment_proofs",
            index: {
                createdAt: -1
            }
        },
        {
            collection: "retainers",
            index: {
                clientId: 1,
                createdAt: -1
            }
        },
        {
            collection: "milestones",
            index: {
                projectId: 1,
                kind: 1,
                order: 1
            }
        },
        {
            collection: "users",
            index: {
                "passkeys.id": 1
            }
        },
        {
            collection: "socialMediaAccounts",
            index: {
                clientId: 1,
                platform: 1
            }
        },
        {
            collection: "ad_campaigns",
            index: {
                clientId: 1,
                createdAt: -1
            }
        },
        {
            collection: "account_deletions",
            index: {
                product: 1,
                state: 1,
                purgeAt: 1
            }
        },
        {
            collection: "agreements",
            index: {
                seq: -1
            }
        },
        {
            collection: "aboutTeam",
            index: {
                order: 1
            }
        },
        {
            collection: "brandLogos",
            index: {
                order: 1,
                createdAt: 1
            }
        },
        {
            collection: "goals",
            index: {
                period: 1,
                createdAt: -1
            }
        },
        {
            collection: "sops",
            index: {
                updatedAt: -1
            }
        },
        {
            collection: "_trash",
            index: {
                deletedAt: -1
            }
        },
        ...[
            "campaigns",
            "emi",
            "social_plans",
            "photoGalleries",
            "portal_assets",
            "portal_passes",
            "onboardings",
            "nda_approvals",
            "brand_guides",
            "whatsapp_templates"
        ].map((collection)=>({
                collection,
                index: {
                    createdAt: -1
                }
            }))
    ];
    Promise.allSettled(specs.map((s)=>db.collection(s.collection).createIndex(s.index, {
            background: true,
            ...s.unique ? {
                unique: true
            } : {}
        }))).then((results)=>{
        const failed = results.filter((r)=>r.status === "rejected");
        if (failed.length > 0) {
            __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logger"].warn("db-indexes", "ensure_partial", {
                durationMs: Date.now() - start,
                meta: {
                    total: specs.length,
                    failed: failed.length
                }
            });
        } else {
            __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logger"].info("db-indexes", "ensure_complete", {
                durationMs: Date.now() - start,
                meta: {
                    total: specs.length
                }
            });
        }
    }).catch((error)=>{
        __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logger"].error("db-indexes", "ensure_failed", {
            error
        });
    });
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "closeMongoClient",
    ()=>closeMongoClient,
    "default",
    ()=>__TURBOPACK__default__export__,
    "getDb",
    ()=>getDb,
    "getMongoClient",
    ()=>getMongoClient
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$db$2d$indexes$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/db-indexes.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/logger.ts [app-route] (ecmascript)");
;
;
;
const uri = process.env.MONGODB_URI || process.env.MONGO_URI || "";
const defaultDbFromEnv = process.env.MONGODB_DB || process.env.MONGO_DB;
if (!uri) {
    console.warn("MONGODB_URI is not set. MongoDB operations will fail until it's provided.");
}
let client = global._mongoClient;
let clientPromise = global._mongoClientPromise;
function parseDbNameFromUri(connectionString) {
    if (!connectionString) return undefined;
    const withoutQuery = connectionString.split("?")[0];
    const lastSlash = withoutQuery.lastIndexOf("/");
    if (lastSlash === -1) return undefined;
    const db = withoutQuery.substring(lastSlash + 1);
    return db || undefined;
}
function ensureClientInitialized() {
    if (!client) {
        if (!uri) {
            return Promise.reject(new Error("MONGODB_URI is not defined."));
        }
        // Without these limits a dead connection keeps every request waiting forever.
        const c = new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["MongoClient"](uri, {
            serverSelectionTimeoutMS: 8000,
            connectTimeoutMS: 10000,
            socketTimeoutMS: 45000
        });
        client = c;
        clientPromise = c.connect().catch((e)=>{
            // Forget the failed client so the next request connects again.
            if (client === c) {
                client = undefined;
                clientPromise = undefined;
                global._mongoClient = undefined;
                global._mongoClientPromise = undefined;
            }
            c.close().catch(()=>{});
            throw e;
        });
        try {
            global._mongoClient = client;
            global._mongoClientPromise = clientPromise;
        } catch (e) {}
    }
    return clientPromise;
}
async function getMongoClient() {
    return ensureClientInitialized();
}
async function getDb(dbName) {
    const conn = await ensureClientInitialized();
    const dbFromUri = parseDbNameFromUri(uri);
    const name = dbName || defaultDbFromEnv || dbFromUri || "admin";
    const db = conn.db(name);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$db$2d$indexes$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ensureDbIndexes"])(db);
    return db;
}
async function closeMongoClient() {
    if (!client) return;
    __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logger"].info("mongodb", "closing_client");
    try {
        await client.close();
    } finally{
        client = undefined;
        clientPromise = undefined;
        try {
            global._mongoClient = undefined;
            global._mongoClientPromise = undefined;
        } catch (e) {}
    }
}
const __TURBOPACK__default__export__ = getDb;
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/security.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "LOCK_MS",
    ()=>LOCK_MS,
    "MAX_FAILS",
    ()=>MAX_FAILS,
    "audit",
    ()=>audit,
    "clientInfo",
    ()=>clientInfo,
    "findUserById",
    ()=>findUserById,
    "hashBackup",
    ()=>hashBackup,
    "hashOtp",
    ()=>hashOtp,
    "isRevoked",
    ()=>isRevoked,
    "issueLogin",
    ()=>issueLogin,
    "newBackupCodes",
    ()=>newBackupCodes,
    "newOtp",
    ()=>newOtp,
    "newSecret",
    ()=>newSecret,
    "normCode",
    ()=>normCode,
    "otpauthUrl",
    ()=>otpauthUrl,
    "passwordProblem",
    ()=>passwordProblem,
    "revokeSessions",
    ()=>revokeSessions,
    "seal",
    ()=>seal,
    "sendOtpMail",
    ()=>sendOtpMail,
    "unseal",
    ()=>unseal,
    "usersCol",
    ()=>usersCol,
    "verifyTotp",
    ()=>verifyTotp
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/crypto [external] (crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$nodemailer$2f$lib$2f$nodemailer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/nodemailer/lib/nodemailer.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/auth.ts [app-route] (ecmascript)");
;
;
;
;
;
const MAX_FAILS = 3;
const LOCK_MS = 15 * 60 * 1000;
// ---- TOTP (RFC 6238, SHA-1, 6 digits, 30s) -----------------------------------------------------------
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function newSecret() {
    let bits = "", out = "";
    for (const x of __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].randomBytes(20))bits += x.toString(2).padStart(8, "0");
    for(let i = 0; i < 160; i += 5)out += B32[parseInt(bits.slice(i, i + 5), 2)];
    return out;
}
const b32dec = (s)=>{
    let bits = "";
    for (const c of s)bits += B32.indexOf(c).toString(2).padStart(5, "0");
    const out = [];
    for(let i = 0; i + 8 <= bits.length; i += 8)out.push(parseInt(bits.slice(i, i + 8), 2));
    return Buffer.from(out);
};
function hotp(secret, counter) {
    const buf = Buffer.alloc(8);
    buf.writeBigUInt64BE(BigInt(counter));
    const h = __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].createHmac("sha1", b32dec(secret)).update(buf).digest();
    const o = h[19] & 15;
    const n = (h[o] & 0x7f) << 24 | h[o + 1] << 16 | h[o + 2] << 8 | h[o + 3];
    return String(n % 1_000_000).padStart(6, "0");
}
function verifyTotp(secret, code) {
    const s = String(code).replace(/\s/g, "");
    if (!/^\d{6}$/.test(s)) return false;
    const c = Math.floor(Date.now() / 30000);
    return [
        -1,
        0,
        1
    ].some((d)=>hotp(secret, c + d) === s); // one step of clock drift either way
}
const otpauthUrl = (secret, email)=>`otpauth://totp/${encodeURIComponent("Pixelate Nest CRM:" + email)}?secret=${secret}&issuer=${encodeURIComponent("Pixelate Nest CRM")}`;
// ---- secrets at rest (AES-256-GCM, key derived from JWT_SECRET) ----------------------------------------
const KEY = ()=>{
    const secret = process.env.JWT_SECRET?.trim();
    if (!secret) throw new Error("JWT_SECRET is not configured");
    return __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].createHash("sha256").update("totp:" + secret).digest();
};
function seal(text) {
    const iv = __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].randomBytes(12);
    const c = __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].createCipheriv("aes-256-gcm", KEY(), iv);
    const enc = Buffer.concat([
        c.update(text, "utf8"),
        c.final()
    ]);
    return Buffer.concat([
        iv,
        c.getAuthTag(),
        enc
    ]).toString("base64url");
}
function unseal(token) {
    const b = Buffer.from(token, "base64url");
    const d = __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].createDecipheriv("aes-256-gcm", KEY(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([
        d.update(b.subarray(28)),
        d.final()
    ]).toString("utf8");
}
// ---- backup codes ----------------------------------------------------------------------------------------
const sha = (s)=>__TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].createHash("sha256").update(s).digest("hex");
const normCode = (s)=>String(s).toLowerCase().replace(/[^a-f0-9]/g, "");
function newBackupCodes() {
    const codes = Array.from({
        length: 8
    }, ()=>__TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].randomBytes(4).toString("hex"));
    return {
        plain: codes.map((c)=>`${c.slice(0, 4)}-${c.slice(4)}`),
        hashes: codes.map(sha)
    };
}
const hashBackup = (s)=>sha(normCode(s));
async function usersCol() {
    return (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("users");
}
async function findUserById(id) {
    const ids = [
        String(id)
    ];
    if (__TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(String(id))) ids.push(new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](String(id)));
    return (await usersCol()).findOne({
        _id: {
            $in: ids
        }
    });
}
const newOtp = ()=>String(__TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].randomInt(0, 1_000_000)).padStart(6, "0");
const hashOtp = (otp)=>sha("otp:" + otp);
async function sendOtpMail(to, name, otp) {
    const { EMAIL, APP_PASSWORD } = process.env;
    if (!EMAIL || !APP_PASSWORD) throw new Error("EMAIL/APP_PASSWORD not set");
    await __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$nodemailer$2f$lib$2f$nodemailer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].createTransport({
        service: "gmail",
        auth: {
            user: EMAIL,
            pass: APP_PASSWORD
        }
    }).sendMail({
        from: `Pixelate Nest <${EMAIL}>`,
        to,
        subject: "Your Pixelate Nest unlock code",
        html: `<p>Hi ${String(name || "there").replace(/[<>&]/g, "")},</p><p>Your code to unlock your CRM account is <b style="font-size:20px;letter-spacing:3px">${otp}</b>. It is valid for 10 minutes.</p><p>If you did not try to sign in, ignore this email and consider changing your password.</p>`
    });
}
function passwordProblem(p) {
    if (typeof p !== "string" || p.length < 8) return "Use at least 8 characters";
    if (!/[a-z]/.test(p) || !/[A-Z]/.test(p)) return "Use both upper and lower case letters";
    if (!/\d/.test(p)) return "Add at least one number";
    return null;
}
async function audit(type, email, message, extra = {}) {
    try {
        await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("erp_events").insertOne({
            type,
            email,
            details: {
                message,
                ...extra
            },
            createdAt: new Date()
        });
    } catch  {}
}
const clientInfo = (req)=>({
        ip: (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "",
        ua: (req.headers.get("user-agent") || "").slice(0, 200)
    });
const revoked = ()=>global._revokedSids ??= new Set();
async function loadRevoked() {
    if (global._revokedLoaded) return;
    global._revokedLoaded = true;
    try {
        const rows = await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("auth_sessions").find({
            revoked: true,
            exp: {
                $gt: new Date()
            }
        }, {
            projection: {
                sid: 1
            }
        }).toArray();
        rows.forEach((r)=>revoked().add(r.sid));
    } catch  {
        global._revokedLoaded = false;
    }
}
loadRevoked();
const isRevoked = (sid)=>!!sid && revoked().has(sid);
async function revokeSessions(userId, opts = {}) {
    const col = (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("auth_sessions");
    const q = {
        userId: String(userId),
        revoked: {
            $ne: true
        },
        exp: {
            $gt: new Date()
        }
    };
    if (opts.sid) q.sid = opts.sid;
    if (opts.exceptSid) q.sid = {
        $ne: opts.exceptSid
    };
    const rows = await col.find(q, {
        projection: {
            sid: 1
        }
    }).toArray();
    rows.forEach((r)=>revoked().add(r.sid));
    await col.updateMany(q, {
        $set: {
            revoked: true,
            revokedAt: new Date()
        }
    });
    return rows.length;
}
async function issueLogin(u, req, method) {
    const sid = __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].randomUUID();
    const { ip, ua } = clientInfo(req);
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
    await db.collection("auth_sessions").insertOne({
        sid,
        userId: String(u._id),
        email: u.email,
        ip,
        ua,
        method,
        createdAt: new Date(),
        exp: new Date(Date.now() + 7 * 864e5)
    });
    await db.collection("users").updateOne({
        _id: u._id
    }, {
        $set: {
            loginFailed: 0
        },
        $unset: {
            loginLockUntil: "",
            unlockOtp: "",
            loginOtp: ""
        }
    });
    await audit("login", u.email, method === "passkey" ? "User logged in (passkey)" : method === "2fa" ? "User logged in (2FA)" : method === "trusted-device" ? "User logged in (trusted device)" : method === "otp" ? "User logged in (WhatsApp OTP)" : "User logged in", {
        ip,
        ua,
        userId: u._id,
        adminName: u.name
    });
    const token = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["signToken"])({
        id: u._id,
        email: u.email,
        role: u.role,
        clientId: u.clientId,
        sid
    });
    return {
        token,
        user: {
            id: u._id,
            email: u.email,
            name: u.name,
            role: u.role,
            allowedPages: u.allowedPages,
            clientId: u.clientId
        }
    };
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/require-auth.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "requireAuth",
    ()=>requireAuth,
    "requireRole",
    ()=>requireRole
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$client$2d$access$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/client-access.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$security$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/security.ts [app-route] (ecmascript)");
;
;
;
;
function requireAuth(request) {
    const auth = request.headers.get("authorization") || "";
    const token = auth.replace("Bearer ", "");
    const decoded = token ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyToken"])(token) : null;
    if (!decoded || (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$security$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["isRevoked"])(decoded.sid)) {
        return {
            decoded: null,
            error: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "unauthorized"
            }, {
                status: 401
            })
        };
    }
    if (String(decoded.role).toLowerCase() === "client" && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$client$2d$access$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["clientMayCall"])(request.method, new URL(request.url).pathname)) {
        return {
            decoded: null,
            error: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "forbidden"
            }, {
                status: 403
            })
        };
    }
    return {
        decoded: decoded,
        error: null
    };
}
function requireRole(request, allowedRoles) {
    const auth = requireAuth(request);
    if (auth.error) return auth;
    const decoded = auth.decoded;
    if (!decoded?.role || !allowedRoles.includes(String(decoded.role).toLowerCase())) {
        return {
            decoded: null,
            error: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "forbidden"
            }, {
                status: 403
            })
        };
    }
    return auth;
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/product-config.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// Server-side map of every Pixelate Nest product backend the dashboard controls (used by the /api/product-* proxies).
// Each backend serves /api/crm/metrics and /api/crm/accounts, guarded by the x-api-key shared secret.
__turbopack_context__.s([
    "backendRoot",
    ()=>backendRoot,
    "productConfig",
    ()=>productConfig
]);
function productConfig(id) {
    const e = process.env;
    switch(id){
        case "hrms":
            return {
                label: "Nest HR",
                url: e.NESTHR_BACKEND_URL,
                secret: e.CRM_API_SECRET ?? e.NESTHR_STATS_SECRET,
                envHint: "NESTHR_BACKEND_URL and NESTHR_STATS_SECRET"
            };
        case "leads":
            return {
                label: "Nest Leads",
                url: e.NESTLEADS_BACKEND_URL,
                secret: e.NESTLEADS_CRM_SECRET ?? e.NESTLEADS_SECRET,
                envHint: "NESTLEADS_BACKEND_URL and NESTLEADS_CRM_SECRET"
            };
        case "play":
            return {
                label: "Nest Academy",
                url: e.NESTSPORTS_BACKEND_URL ?? e.NESTPLAY_BACKEND_URL,
                secret: e.NESTSPORTS_CRM_SECRET ?? e.NESTPLAY_CRM_SECRET ?? e.NESTSPORTS_STATS_SECRET,
                envHint: "NESTSPORTS_BACKEND_URL and NESTSPORTS_CRM_SECRET"
            };
        case "gym":
            return {
                label: "Nest Gym",
                url: e.NESTGYM_BACKEND_URL,
                secret: e.NESTGYM_CRM_SECRET,
                envHint: "NESTGYM_BACKEND_URL and NESTGYM_CRM_SECRET"
            };
        case "care":
            return {
                label: "Nest Doc",
                url: e.NESTCARE_BACKEND_URL,
                secret: e.NESTCARE_CRM_SECRET,
                envHint: "NESTCARE_BACKEND_URL and NESTCARE_CRM_SECRET"
            };
        default:
            return null;
    }
}
const backendRoot = (url)=>url.replace(/\/$/, "").replace(/\/api$/, "");
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/welcome-certificate.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "makeCertificate",
    ()=>makeCertificate
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/fs [external] (fs, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/path [external] (path, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$pdf$2d$lib$2f$es$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/pdf-lib/es/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/pdf-lib/es/api/index.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/pdf-lib/es/api/colors.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f40$pdf$2d$lib$2f$fontkit$2f$dist$2f$fontkit$2e$es$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/@pdf-lib/fontkit/dist/fontkit.es.js [app-route] (ecmascript)");
;
;
;
;
// Fills the blanks of src/assets/welcomecertificate.pdf (A4 landscape, 842x595 pt) with DM Sans text.
// Coordinates are pt measured from the page's top-left, read off the template's own text boxes.
const DIR = __TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__["default"].join(process.cwd(), "src", "assets");
const H = 595.28;
const INK = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.07, 0.07, 0.07);
function draw(page, font, text, cx, base, size, track, maxW) {
    const width = (sz)=>font.widthOfTextAtSize(text, sz) + track * Math.max(text.length - 1, 0) * (sz / size);
    let sz = size;
    while(width(sz) > maxW && sz > size * 0.5)sz -= 0.25; // shrink long names/products to fit the blank
    const tr = track * (sz / size);
    let x = cx - width(sz) / 2;
    for (const ch of text){
        page.drawText(ch, {
            x,
            y: H - base,
            size: sz,
            font,
            color: INK
        });
        x += font.widthOfTextAtSize(ch, sz) + tr;
    }
}
async function makeCertificate(a) {
    const fmt = (d, o)=>new Date(d).toLocaleDateString("en-GB", o);
    const doc = await __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PDFDocument"].load(__TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].readFileSync(__TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__["default"].join(DIR, "welcomecertificate.pdf")));
    doc.registerFontkit(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f40$pdf$2d$lib$2f$fontkit$2f$dist$2f$fontkit$2e$es$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"]);
    const font = await doc.embedFont(__TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].readFileSync(__TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__["default"].join(DIR, "DMSans.ttf")), {
        subset: true
    });
    const page = doc.getPage(0);
    draw(page, font, a.name.toUpperCase(), 420.6, 333, 26, 5, 480);
    draw(page, font, a.product, 332, 369, 11.2, 0, 72);
    if (a.validTill) draw(page, font, fmt(a.validTill, {
        day: "2-digit",
        month: "short",
        year: "numeric"
    }), 461, 384, 11.2, 0, 56);
    draw(page, font, fmt(a.date ?? new Date(), {
        day: "2-digit",
        month: "long",
        year: "numeric"
    }).toUpperCase(), 645.5, 492, 8.6, 2, 112);
    return doc.save();
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/wa-log.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "logWaSent",
    ()=>logWaSent,
    "renderTemplate",
    ()=>renderTemplate
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [app-route] (ecmascript)");
;
async function renderTemplate(templateName, params) {
    try {
        const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"])();
        const t = await db.collection("whatsapp_templates").findOne({
            name: templateName
        });
        if (!t?.body) return params.map((p)=>p.text).filter(Boolean).join(" | ");
        const fill = (s)=>s.replace(/\{\{\s*([\w]+)\s*\}\}/g, (m, k)=>(/^\d+$/.test(k) ? params[Number(k) - 1]?.text : params.find((p)=>p.parameter_name === k)?.text) ?? m);
        return [
            t.headerText && fill(t.headerText),
            fill(t.body),
            t.footer
        ].filter(Boolean).join("\n\n");
    } catch  {
        return params.map((p)=>p.text).filter(Boolean).join(" | ");
    }
}
async function logWaSent(m) {
    try {
        const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"])();
        const now = new Date();
        const doc = {
            phone: m.phone.replace(/\D/g, ""),
            message: m.message,
            contactName: m.contactName ?? null,
            templateName: m.templateName ?? null,
            attachment: m.attachment ?? null,
            updatedAt: now,
            ...m.quotationId && {
                quotationId: m.quotationId
            },
            ...m.feedbackFor && {
                feedbackFor: m.feedbackFor
            }
        };
        const onInsert = {
            messageType: "sent",
            status: "sent",
            timestamp: now,
            createdAt: now
        };
        if (m.messageId) {
            await db.collection("whatsapp_messages").updateOne({
                messageId: m.messageId
            }, {
                $set: doc,
                $setOnInsert: {
                    ...onInsert,
                    messageId: m.messageId
                }
            }, {
                upsert: true
            });
        } else {
            await db.collection("whatsapp_messages").insertOne({
                ...doc,
                ...onInsert,
                messageId: null
            });
        }
    } catch (e) {
        console.error("[wa-log] failed to save sent message:", e);
    }
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/welcome.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "APP_LINKS",
    ()=>APP_LINKS,
    "BRAND",
    ()=>BRAND,
    "logoUrl",
    ()=>logoUrl,
    "openWelcome",
    ()=>openWelcome,
    "sealWelcome",
    ()=>sealWelcome,
    "sendWelcome",
    ()=>sendWelcome,
    "welcomeHtml",
    ()=>welcomeHtml
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/crypto [external] (crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$nodemailer$2f$lib$2f$nodemailer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/nodemailer/lib/nodemailer.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$welcome$2d$certificate$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/welcome-certificate.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/wa-log.ts [app-route] (ecmascript)");
;
;
;
;
// Welcome flow for CRM-created accounts: Gmail envelope mail -> public animated postcard page + WhatsApp template.
// The card link carries the login details AES-GCM encrypted (stateless, 7-day expiry). Mail clients can't run
// animation/JS, so the mail shows a static envelope and the animation lives on the /welcome/[token] page.
const KEY = ()=>{
    const secret = process.env.WELCOME_SECRET?.trim() || process.env.JWT_SECRET?.trim();
    if (!secret) throw new Error("WELCOME_SECRET or JWT_SECRET is not configured");
    return __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].createHash("sha256").update(secret).digest();
};
const BRAND = {
    blue: "#0048A8",
    navy: "#0A2A5E",
    orange: "#F87018",
    ink: "#1a2233"
};
const APP_LINKS = {
    hrms: {
        web: "https://hrms.pixelatenest.com",
        play: "https://play.google.com/store/apps/details?id=com.nesthr"
    },
    gym: {
        web: "https://gym.pixelatenest.com",
        play: "https://play.google.com/store/apps/details?id=com.nestgym"
    },
    leads: {
        web: "https://leads.pixelatenest.com",
        play: "https://play.google.com/store/apps/details?id=com.nestleads"
    }
};
function sealWelcome(w) {
    const iv = __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].randomBytes(12);
    const c = __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].createCipheriv("aes-256-gcm", KEY(), iv);
    const enc = Buffer.concat([
        c.update(JSON.stringify({
            ...w,
            exp: Date.now() + 7 * 864e5
        })),
        c.final()
    ]);
    return Buffer.concat([
        iv,
        c.getAuthTag(),
        enc
    ]).toString("base64url");
}
function openWelcome(token) {
    try {
        const b = Buffer.from(token, "base64url");
        const d = __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["default"].createDecipheriv("aes-256-gcm", KEY(), b.subarray(0, 12));
        d.setAuthTag(b.subarray(12, 28));
        const w = JSON.parse(Buffer.concat([
            d.update(b.subarray(28)),
            d.final()
        ]).toString());
        return w.exp > Date.now() ? w : null;
    } catch  {
        return null;
    }
}
const esc = (s)=>s.replace(/[&<>"']/g, (c)=>({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]);
const appBase = ()=>(process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
const logoUrl = ()=>`${appBase()}/assets/images/Logo_Color_Name_Large.png`;
function welcomeHtml(w, cardUrl) {
    const { blue, navy, orange, ink } = BRAND;
    const p = esc(w.product);
    const n = esc(w.name);
    const step = (i, t)=>`<tr><td width="34" valign="top" style="padding:0 0 12px"><div style="width:24px;height:24px;border-radius:12px;background:${blue};color:#fff;font-size:12px;font-weight:bold;line-height:24px;text-align:center">${i}</div></td><td style="padding:2px 0 12px;font-size:14px;line-height:1.5;color:#444">${t}</td></tr>`;
    return `<!DOCTYPE html><html><body style="margin:0;background:#eef2f9;font-family:Helvetica,Arial,sans-serif;color:${ink}">
<div style="display:none;max-height:0;overflow:hidden">Your ${p} account is ready. Open your welcome card to get started.</div>
<table width="100%" cellpadding="0" cellspacing="0" bgcolor="#eef2f9"><tr><td align="center" style="padding:28px 12px">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #dfe6f3">
<tr><td align="center" bgcolor="#ffffff" style="padding:26px 28px 20px"><img src="${logoUrl()}" width="190" alt="Pixelate Nest" style="display:block;border:0;height:auto"></td></tr>
<tr><td height="5" bgcolor="${blue}" style="font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td height="3" bgcolor="${orange}" style="font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:34px 36px 6px"><p style="margin:0;font-size:12px;letter-spacing:2px;color:${orange};font-weight:bold">WELCOME TO THE PIXELATE NEST FAMILY</p>
<h1 style="margin:10px 0 12px;font-size:25px;line-height:1.3;color:${blue}">Dear ${n}, your ${p} account is ready.</h1>
<p style="margin:0;font-size:15px;line-height:1.7;color:#444">We are honoured to have ${w.company ? `<b>${esc(w.company)}</b>` : "you"} onboard. Your personal welcome card, sealed with your account details, is waiting for you below. A Certificate of Welcome is attached to this email.</p></td></tr>
<tr><td align="center" style="padding:26px 36px">
<table width="330" cellpadding="0" cellspacing="0" style="width:330px;max-width:100%"><tr><td align="center" bgcolor="${blue}" style="border-radius:8px;padding:26px 20px">
<table cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#ffffff" style="border-radius:6px;padding:12px 20px"><img src="${logoUrl()}" width="140" alt="" style="display:block;border:0;height:auto"></td></tr></table>
<p style="margin:16px 0 4px;font-size:11px;letter-spacing:2px;color:#cfe0ff">A SEALED CARD FOR</p>
<p style="margin:0 0 18px;font-size:17px;font-weight:bold;color:#ffffff">${n}</p>
<a href="${cardUrl}" style="display:inline-block;background:${orange};color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 30px;border-radius:5px">Open your card</a>
</td></tr></table></td></tr>
${w.dashboard ? `<tr><td align="center" style="padding:0 36px 22px;font-size:14px;line-height:1.7;color:#444">Your dashboard: <a href="${esc(w.dashboard)}" style="color:${blue};font-weight:bold;word-break:break-all">${esc(w.dashboard)}</a></td></tr>` : ""}
<tr><td style="padding:4px 36px 10px"><p style="margin:0 0 12px;font-size:13px;letter-spacing:1.5px;color:${navy};font-weight:bold">GETTING STARTED</p>
<table cellpadding="0" cellspacing="0" width="100%">${step(1, "Open your welcome card to see your account details.")}${step(2, `Sign in on the ${p} web app, or install the mobile app from the card.`)}${step(3, "Change your password after your first sign-in.")}</table></td></tr>
<tr><td style="padding:6px 36px 30px;font-size:13px;line-height:1.7;color:#777">The card link stays valid for 7 days. Need a hand? Simply reply to this email and our team will help you.</td></tr>
<tr><td bgcolor="${navy}" align="center" style="padding:20px;font-size:12px;line-height:1.7;color:#a9bde0">&copy; 2026 Kalahanu Tech Studios LLP &middot; Pixelate Nest<br>Crafting Digital Experiences</td></tr>
</table></td></tr></table></body></html>`;
}
async function sendMail(to, product, name, company, cardUrl, cert, file, dashboard) {
    const { EMAIL, APP_PASSWORD } = process.env;
    if (!EMAIL || !APP_PASSWORD) throw new Error("EMAIL/APP_PASSWORD not set");
    await __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$nodemailer$2f$lib$2f$nodemailer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].createTransport({
        service: "gmail",
        auth: {
            user: EMAIL,
            pass: APP_PASSWORD
        }
    }).sendMail({
        from: `Pixelate Nest <${EMAIL}>`,
        to,
        subject: `Welcome to ${product} - your account is ready`,
        html: welcomeHtml({
            product,
            name,
            company,
            dashboard
        }, cardUrl),
        attachments: [
            {
                filename: file,
                content: cert,
                contentType: "application/pdf"
            }
        ]
    });
}
// Template WHATSAPP_WELCOME_TEMPLATE (default nest_welcome_v2): DOCUMENT header (certificate PDF),
// body vars {{1}} name, {{2}} product, {{3}} card link.
async function sendWhatsApp(phone, product, name, cardUrl, cert, file) {
    const { META_ACCESS_TOKEN: tok, WHATSAPP_PHONE_NUMBER_ID: id } = process.env;
    if (!tok || !id) throw new Error("WhatsApp env not set");
    let to = phone.replace(/\D/g, "");
    if (to.length === 10) to = "91" + to;
    const api = `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v21.0"}/${id}`;
    const form = new FormData();
    form.append("messaging_product", "whatsapp");
    form.append("type", "application/pdf");
    form.append("file", new Blob([
        new Uint8Array(cert)
    ], {
        type: "application/pdf"
    }), file);
    const up = await fetch(`${api}/media`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${tok}`
        },
        body: form
    });
    const mediaId = (await up.json().catch(()=>null))?.id;
    if (!up.ok || !mediaId) throw new Error("WhatsApp media upload failed");
    const r = await fetch(`${api}/messages`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${tok}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            messaging_product: "whatsapp",
            to,
            type: "template",
            template: {
                name: process.env.WHATSAPP_WELCOME_TEMPLATE || "nest_welcome_v2",
                language: {
                    code: "en"
                },
                components: [
                    {
                        type: "header",
                        parameters: [
                            {
                                type: "document",
                                document: {
                                    id: mediaId,
                                    filename: file
                                }
                            }
                        ]
                    },
                    {
                        type: "body",
                        parameters: [
                            name,
                            product,
                            cardUrl
                        ].map((text)=>({
                                type: "text",
                                text
                            }))
                    }
                ]
            }
        })
    });
    const j = await r.json().catch(()=>null);
    if (!r.ok) throw new Error(j?.error?.message ?? `WhatsApp ${r.status}`);
    const tpl = process.env.WHATSAPP_WELCOME_TEMPLATE || "nest_welcome_v2";
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logWaSent"])({
        phone: to,
        messageId: j?.messages?.[0]?.id,
        contactName: name,
        templateName: tpl,
        attachment: file,
        message: await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["renderTemplate"])(tpl, [
            name,
            product,
            cardUrl
        ].map((text)=>({
                text
            })))
    });
}
async function sendWelcome(a) {
    const links = {
        ...APP_LINKS[a.productId] ?? {},
        ...a.web ? {
            web: a.web
        } : {}
    };
    const token = sealWelcome({
        product: a.product,
        name: a.name,
        company: a.company,
        phone: a.phone,
        email: a.email,
        password: a.password,
        web: links.web,
        play: links.play,
        validTill: a.validTill
    });
    const cardUrl = `${appBase()}/welcome/${token}`;
    const run = (f)=>f().then(()=>"sent", (e)=>`failed: ${e.message}`);
    const file = "Pixelate-Nest-Certificate-of-Welcome.pdf";
    let cert;
    try {
        cert = Buffer.from(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$welcome$2d$certificate$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["makeCertificate"])({
            name: a.name,
            product: a.product,
            validTill: a.validTill
        }));
    } catch (e) {
        const f = `failed: certificate: ${e.message}`;
        return {
            email: f,
            whatsapp: f
        };
    }
    const [email, whatsapp] = await Promise.all([
        run(()=>sendMail(a.email, a.product, a.name, a.company, cardUrl, cert, file, links.web)),
        a.mailOnly ? Promise.resolve("skipped") : a.phone?.replace(/\D/g, "") ? run(()=>sendWhatsApp(a.phone, a.product, a.name, cardUrl, cert, file)) : Promise.resolve("skipped: no phone")
    ]);
    return {
        email,
        whatsapp
    };
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/app/api/product-accounts/[product]/[[...path]]/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DELETE",
    ()=>proxy,
    "GET",
    ()=>proxy,
    "PATCH",
    ()=>proxy,
    "POST",
    ()=>proxy,
    "PUT",
    ()=>proxy
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/require-auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$product$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/product-config.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$welcome$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/welcome.ts [app-route] (ecmascript)");
;
;
;
;
// Proxy to <product backend>/api/crm/accounts/*  (list, create, edit, subscription, users). Only those shapes pass.
const ALLOWED = /^(|[a-f0-9]{24}|[a-f0-9]{24}\/(subscription|users|credits)|users\/[a-f0-9]{24})$/;
async function proxy(request, { params }) {
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAuth"])(request);
    if (auth.error) return auth.error;
    const { product, path: parts } = await params;
    const path = (parts ?? []).join("/");
    const p = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$product$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["productConfig"])(product);
    if (!p || !ALLOWED.test(path)) return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        success: false,
        error: "Not found"
    }, {
        status: 404
    });
    if (!p.url || !p.secret) return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        success: false,
        error: `Not configured: add ${p.envHint} to .env`
    }, {
        status: 503
    });
    try {
        const search = new URL(request.url).search;
        const hasBody = ![
            "GET",
            "DELETE"
        ].includes(request.method);
        const reqText = hasBody ? await request.text() : undefined;
        const res = await fetch(`${(0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$product$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["backendRoot"])(p.url)}/api/crm/accounts${path ? `/${path}` : ""}${search}`, {
            method: request.method,
            headers: {
                "x-api-key": p.secret,
                "Content-Type": "application/json"
            },
            body: reqText,
            cache: "no-store"
        });
        const data = await res.json().catch(()=>null);
        if (!res.ok || !data) return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            success: false,
            error: data?.message ?? `Backend returned ${res.status} (is the latest backend deployed?)`
        }, {
            status: res.status || 502
        });
        if (request.method === "POST" && !path && data.email && data.password) {
            const b = JSON.parse(reqText || "{}");
            data.welcome = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$welcome$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sendWelcome"])({
                productId: product,
                product: p.label,
                name: b.adminName || b.name || "there",
                company: b.name,
                email: data.email,
                phone: b.phone || "",
                password: data.password,
                validTill: data.validTill
            }).catch((e)=>({
                    email: `failed: ${e.message}`,
                    whatsapp: "skipped"
                }));
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(data, {
            status: res.status
        });
    } catch (e) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            success: false,
            error: e.message ?? "Request failed"
        }, {
            status: 502
        });
    }
}
;
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__c0cc614c._.js.map