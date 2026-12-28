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
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/page-of.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "pageOf",
    ()=>pageOf,
    "withMore",
    ()=>withMore
]);
function pageOf(request) {
    const sp = new URL(request.url).searchParams;
    const num = (key, max)=>Math.min(Math.max(parseInt(sp.get(key) ?? "") || 0, 0), max);
    return {
        skip: num("skip", 1_000_000),
        limit: num("limit", 500)
    };
}
function withMore(response, found, limit) {
    if (limit && found === limit) response.headers.set("x-more", "1");
    return response;
}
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
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/cached-data.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getAboutTeam",
    ()=>getAboutTeam,
    "getAgencySettings",
    ()=>getAgencySettings,
    "getModules",
    ()=>getModules,
    "getServiceList",
    ()=>getServiceList,
    "getWhatsAppTemplates",
    ()=>getWhatsAppTemplates,
    "invalidateCached",
    ()=>invalidateCached
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/next/cache.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [app-route] (ecmascript)");
;
;
// Rarely-changing collections, kept in the server cache. Writers call invalidateCached() so an edit shows at once;
// the time limit only matters for changes made outside this app (or through the DB manager).
const TTL_SECONDS = 60;
const CACHED = [
    "agencySettings",
    "modules",
    "services",
    "aboutTeam",
    "whatsapp_templates"
];
const tagOf = (collection)=>`db:${collection}`;
const getAgencySettings = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unstable_cache"])(async ()=>(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("agencySettings").findOne({}), [
    "agencySettings"
], {
    tags: [
        tagOf("agencySettings")
    ],
    revalidate: TTL_SECONDS
});
const getModules = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unstable_cache"])(async ()=>(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("modules").find().sort({
        name: 1
    }).toArray(), [
    "modules"
], {
    tags: [
        tagOf("modules")
    ],
    revalidate: TTL_SECONDS
});
const getServiceList = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unstable_cache"])(async ()=>(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("services").find().collation({
        locale: "en",
        strength: 2
    }).sort({
        name: 1
    }).toArray(), [
    "services"
], {
    tags: [
        tagOf("services")
    ],
    revalidate: TTL_SECONDS
});
const getAboutTeam = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unstable_cache"])(async ()=>(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("aboutTeam").find().sort({
        order: 1
    }).toArray(), [
    "aboutTeam"
], {
    tags: [
        tagOf("aboutTeam")
    ],
    revalidate: TTL_SECONDS
});
const getWhatsAppTemplates = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unstable_cache"])(async ()=>(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("whatsapp_templates").find().sort({
        createdAt: -1
    }).toArray(), [
    "whatsapp_templates"
], {
    tags: [
        tagOf("whatsapp_templates")
    ],
    revalidate: TTL_SECONDS
});
function invalidateCached(collection) {
    if (!CACHED.includes(collection)) return;
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["revalidateTag"])(tagOf(collection), {
        expire: 0
    });
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/services.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createClient",
    ()=>createClient,
    "createInventory",
    ()=>createInventory,
    "createInvoice",
    ()=>createInvoice,
    "createNdaApproval",
    ()=>createNdaApproval,
    "createOnboarding",
    ()=>createOnboarding,
    "createQuotation",
    ()=>createQuotation,
    "createService",
    ()=>createService,
    "createTeamMember",
    ()=>createTeamMember,
    "createUser",
    ()=>createUser,
    "default",
    ()=>__TURBOPACK__default__export__,
    "deleteById",
    ()=>deleteById,
    "deleteInventory",
    ()=>deleteInventory,
    "findById",
    ()=>findById,
    "findManyByIds",
    ()=>findManyByIds,
    "getClients",
    ()=>getClients,
    "getCollection",
    ()=>getCollection,
    "getFinancialYear",
    ()=>getFinancialYear,
    "getInventory",
    ()=>getInventory,
    "getInvoices",
    ()=>getInvoices,
    "getNdaApprovals",
    ()=>getNdaApprovals,
    "getOnboardings",
    ()=>getOnboardings,
    "getQuotations",
    ()=>getQuotations,
    "getServices",
    ()=>getServices,
    "getTeamMembers",
    ()=>getTeamMembers,
    "getUserByEmail",
    ()=>getUserByEmail,
    "getUsers",
    ()=>getUsers,
    "permanentlyDestroyTrashItem",
    ()=>permanentlyDestroyTrashItem,
    "renumberInvoices",
    ()=>renumberInvoices,
    "restoreFromTrash",
    ()=>restoreFromTrash,
    "softDeleteById",
    ()=>softDeleteById,
    "updateById",
    ()=>updateById,
    "updateInventory",
    ()=>updateInventory
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/cached-data.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
;
;
;
;
function getFinancialYear(date = new Date()) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    if (month >= 4) {
        return `${year}-${year + 1}`;
    } else {
        return `${year - 1}-${year}`;
    }
}
async function getCollection(name) {
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
    return db.collection(name);
}
async function getClients(projection, { skip = 0, limit = 0 } = {}) {
    const col = await getCollection("clients");
    return col.find({}, {
        projection
    }).collation({
        locale: "en",
        strength: 2
    }).sort({
        name: 1,
        _id: 1
    }).skip(skip).limit(limit).toArray();
}
async function createClient(client) {
    const col = await getCollection("clients");
    const res = await col.insertOne({
        ...client,
        createdAt: new Date()
    });
    return {
        ...client,
        _id: res.insertedId
    };
}
async function getServices() {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getServiceList"])();
}
async function createService(service) {
    const col = await getCollection("services");
    const res = await col.insertOne({
        ...service,
        createdAt: new Date()
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["invalidateCached"])("services");
    return {
        ...service,
        _id: res.insertedId
    };
}
async function getInventory({ skip = 0, limit = 0 } = {}) {
    const col = await getCollection("inventory");
    return col.find().sort({
        createdAt: -1,
        _id: -1
    }).skip(skip).limit(limit).toArray();
}
async function createInventory(item) {
    const col = await getCollection("inventory");
    const toInsert = {
        itemName: item.itemName || "",
        category: item.category || "",
        quantityAvailable: Number(item.quantityAvailable || 0),
        unit: item.unit || "pcs",
        price: Number(item.price || 0),
        sellingPrice: Number(item.price || 0),
        vendorName: item.vendorName || "",
        vendorContact: item.vendorContact || "",
        vendorGstNumber: item.vendorGstNumber || null,
        gstPercentage: item.gstPercentage != null ? Number(item.gstPercentage) : null,
        gstAmount: item.gstAmount != null ? Number(item.gstAmount) : 0,
        status: Number(item.quantityAvailable || 0) > 0 ? "Available" : "Booked",
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: item.createdBy || "",
        createdByName: item.createdByName || "",
        photo: item.photo || ""
    };
    const res = await col.insertOne(toInsert);
    return {
        ...toInsert,
        _id: res.insertedId
    };
}
async function updateInventory(id, update) {
    const col = await getCollection("inventory");
    const updateDoc = {
        ...update,
        updatedAt: new Date()
    };
    if (updateDoc.price != null) updateDoc.sellingPrice = Number(updateDoc.price);
    const hex24 = typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
    if (hex24) {
        await col.updateOne({
            _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id)
        }, {
            $set: updateDoc
        });
        return await col.findOne({
            _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id)
        });
    }
    await col.updateOne({
        id
    }, {
        $set: updateDoc
    });
    return await col.findOne({
        id
    });
}
async function deleteInventory(id) {
    return softDeleteById("inventory", id);
}
async function softDeleteById(collectionName, id, collectionLabel) {
    const normalizedId = String(id ?? "").trim();
    if (!normalizedId || normalizedId === "undefined" || normalizedId === "null") {
        return false;
    }
    const col = await getCollection(collectionName);
    const trash = await getCollection("_trash");
    const hex24 = /^[a-fA-F0-9]{24}$/.test(normalizedId);
    let doc = null;
    let filter = null;
    if (hex24) {
        try {
            doc = await col.findOne({
                _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](normalizedId)
            });
            if (doc) filter = {
                _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](normalizedId)
            };
        } catch (_) {}
    }
    if (!doc) {
        doc = await col.findOne({
            _id: normalizedId
        });
        if (doc) filter = {
            _id: normalizedId
        };
    }
    if (!doc) {
        doc = await col.findOne({
            id: normalizedId
        });
        if (doc) filter = {
            id: normalizedId
        };
    }
    if (!doc && collectionName === "invoices") {
        doc = await col.findOne({
            invoiceNo: normalizedId
        });
        if (doc) filter = {
            invoiceNo: normalizedId
        };
    }
    if (!doc || !filter) return false;
    if (collectionName === "invoices") {
        if (Array.isArray(doc.inventoryItems) && doc.inventoryItems.length) {
            try {
                const items = doc.inventoryItems.map((r)=>({
                        inventoryId: r.inventoryId,
                        quantity: Number(r.quantity || 0)
                    }));
                await adjustInventoryQuantities(items, "increment");
            } catch (e) {
                console.error("Failed to restore inventory on soft-delete", e);
            }
        }
    }
    const LABELS = {
        invoices: "Invoice",
        clients: "Client",
        quotations: "Quotation",
        projects: "Project",
        tasks: "Task",
        expenses: "Expense",
        emi: "EMI",
        inventory: "Inventory",
        services: "Service",
        blogs: "Blog",
        reels: "Reel",
        photoGalleries: "Photo Gallery",
        workGallery: "Work Gallery",
        enquiries: "Enquiry",
        supportTickets: "Support Ticket",
        journey_events: "Journey Event",
        teamMembers: "Team Member",
        careers: "Career"
    };
    await trash.insertOne({
        _originalId: String(doc._id),
        originalCollection: collectionName,
        collectionLabel: collectionLabel ?? LABELS[collectionName] ?? collectionName,
        document: doc,
        deletedAt: new Date()
    });
    const res = await col.deleteOne(filter);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["invalidateCached"])(collectionName);
    return res.deletedCount === 1;
}
async function restoreFromTrash(trashId) {
    const normalizedId = String(trashId ?? "").trim();
    if (!normalizedId || normalizedId === "undefined" || normalizedId === "null") {
        return false;
    }
    const trash = await getCollection("_trash");
    let trashDoc = null;
    if (/^[a-fA-F0-9]{24}$/.test(normalizedId)) {
        try {
            trashDoc = await trash.findOne({
                _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](normalizedId)
            });
        } catch (_) {}
    }
    if (!trashDoc) {
        trashDoc = await trash.findOne({
            _id: normalizedId
        });
    }
    if (!trashDoc) return false;
    const originalCol = await getCollection(trashDoc.originalCollection);
    const doc = {
        ...trashDoc.document
    };
    if (trashDoc._originalId && /^[a-fA-F0-9]{24}$/.test(trashDoc._originalId)) {
        doc._id = new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](trashDoc._originalId);
    }
    if (trashDoc.originalCollection === "invoices") {
        if (Array.isArray(doc.inventoryItems) && doc.inventoryItems.length) {
            try {
                const items = doc.inventoryItems.map((r)=>({
                        inventoryId: r.inventoryId,
                        quantity: Number(r.quantity || 0)
                    }));
                await adjustInventoryQuantities(items, "decrement");
            } catch (e) {
                console.error("Failed to re-decrement inventory on restore", e);
            }
        }
    }
    try {
        await originalCol.insertOne(doc);
    } catch (e) {
        if (e?.code === 11000) {
            delete doc._id;
            await originalCol.insertOne(doc);
        } else {
            throw e;
        }
    }
    await trash.deleteOne({
        _id: trashDoc._id
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["invalidateCached"])(trashDoc.originalCollection);
    return true;
}
async function permanentlyDestroyTrashItem(trashId) {
    const normalizedId = String(trashId ?? "").trim();
    if (!normalizedId || normalizedId === "undefined" || normalizedId === "null") {
        return false;
    }
    const trash = await getCollection("_trash");
    let res;
    if (/^[a-fA-F0-9]{24}$/.test(normalizedId)) {
        try {
            res = await trash.deleteOne({
                _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](normalizedId)
            });
        } catch (_) {
            res = await trash.deleteOne({
                _id: normalizedId
            });
        }
    } else {
        res = await trash.deleteOne({
            _id: normalizedId
        });
    }
    return (res?.deletedCount ?? 0) === 1;
}
async function adjustInventoryQuantities(items, direction) {
    if (!Array.isArray(items) || items.length === 0) return;
    // Total change per item first, then one bulk write. The new quantity is worked out inside the database, so two
    // bookings saved at the same moment cannot overwrite each other.
    const changes = new Map();
    for (const it of items){
        const id = it.inventoryId || it._id || it.id;
        const qty = Number(it.quantity || 0);
        if (!id || !qty) continue;
        changes.set(String(id), (changes.get(String(id)) ?? 0) + (direction === "decrement" ? -qty : qty));
    }
    if (!changes.size) return;
    try {
        const col = await getCollection("inventory");
        const current = {
            $convert: {
                input: "$quantityAvailable",
                to: "double",
                onError: 0,
                onNull: 0
            }
        };
        await col.bulkWrite([
            ...changes
        ].map(([id, change])=>({
                updateOne: {
                    filter: /^[a-fA-F0-9]{24}$/.test(id) ? {
                        _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id)
                    } : {
                        id
                    },
                    update: [
                        {
                            $set: {
                                quantityAvailable: {
                                    $add: [
                                        current,
                                        change
                                    ]
                                },
                                updatedAt: new Date()
                            }
                        },
                        {
                            $set: {
                                status: {
                                    $cond: [
                                        {
                                            $gt: [
                                                "$quantityAvailable",
                                                0
                                            ]
                                        },
                                        "Available",
                                        "Booked"
                                    ]
                                }
                            }
                        }
                    ]
                }
            })), {
            ordered: false
        });
    } catch (e) {
        console.error("Error adjusting inventory", e);
    }
}
async function getTeamMembers() {
    const col = await getCollection("users");
    return col.find({
        jobRole: {
            $exists: true
        }
    }).collation({
        locale: "en",
        strength: 2
    }).sort({
        name: 1
    }).toArray();
}
async function createTeamMember(member) {
    const usersCol = await getCollection("users");
    const toInsert = {
        ...member,
        jobRole: member.role ?? member.jobRole,
        role: member.authRole ?? "staff",
        createdAt: new Date()
    };
    delete toInsert.role;
    const authRole = member.loginRole ?? member.authRole ?? "staff";
    toInsert.role = authRole;
    if (member.password) {
        toInsert.password = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashPassword"])(member.password);
    }
    const res = await usersCol.insertOne(toInsert);
    return {
        ...toInsert,
        _id: res.insertedId
    };
}
async function getUsers() {
    const col = await getCollection("users");
    return col.find().collation({
        locale: "en",
        strength: 2
    }).sort({
        name: 1
    }).toArray();
}
async function getUserByEmail(email) {
    const col = await getCollection("users");
    return col.findOne({
        email
    });
}
async function createUser(user) {
    const col = await getCollection("users");
    const toInsert = {
        ...user
    };
    if (toInsert.password) {
        toInsert.password = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashPassword"])(toInsert.password);
    }
    const res = await col.insertOne({
        ...toInsert,
        createdAt: new Date()
    });
    return {
        ...toInsert,
        _id: res.insertedId
    };
}
async function findById(collectionName, id) {
    const col = await getCollection(collectionName);
    if (!id) return null;
    const byRawId = await col.findOne({
        _id: id
    });
    if (byRawId) return byRawId;
    const hex24 = typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
    if (hex24) {
        try {
            const byObjectId = await col.findOne({
                _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id)
            });
            if (byObjectId) return byObjectId;
        } catch (e) {}
    }
    if (collectionName === "invoices") {
        const byInvoiceNo = await col.findOne({
            invoiceNo: id
        });
        if (byInvoiceNo) return byInvoiceNo;
    }
    const byCustomId = await col.findOne({
        id: id
    });
    return byCustomId;
}
async function findManyByIds(collectionName, ids) {
    const wanted = [
        ...new Set(ids.filter(Boolean).map(String))
    ];
    if (!wanted.length) return new Map();
    const hex = wanted.filter((id)=>/^[a-fA-F0-9]{24}$/.test(id));
    const col = await getCollection(collectionName);
    const docs = await col.find({
        $or: [
            {
                _id: {
                    $in: [
                        ...wanted,
                        ...hex.map((id)=>new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id))
                    ]
                }
            },
            {
                id: {
                    $in: wanted
                }
            }
        ]
    }).toArray();
    const byId = new Map();
    for (const doc of docs)if (doc.id !== undefined) byId.set(String(doc.id), doc);
    for (const doc of docs)byId.set(String(doc._id), doc); // _id wins, as in findById
    return byId;
}
async function updateById(collectionName, id, update) {
    const col = await getCollection(collectionName);
    const updateDoc = {
        ...update || {}
    };
    if (updateDoc._id) delete updateDoc._id;
    if (updateDoc && updateDoc.password) {
        updateDoc.password = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashPassword"])(updateDoc.password);
    }
    const hex24 = typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
    if (hex24) {
        await col.updateOne({
            _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id)
        }, {
            $set: updateDoc
        });
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["invalidateCached"])(collectionName);
        return findById(collectionName, id);
    }
    if (collectionName === "invoices") {
        const byInvoiceNo = await col.findOne({
            invoiceNo: id
        });
        if (byInvoiceNo) {
            await col.updateOne({
                _id: byInvoiceNo._id
            }, {
                $set: updateDoc
            });
            return findById(collectionName, String(byInvoiceNo._id));
        }
    }
    await col.updateOne({
        id: id
    }, {
        $set: updateDoc
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["invalidateCached"])(collectionName);
    return findById(collectionName, id);
}
async function deleteById(collectionName, id) {
    return softDeleteById(collectionName, id);
}
async function getInvoices() {
    const col = await getCollection("invoices");
    return col.find().sort({
        createdAt: -1,
        _id: -1
    }).toArray();
}
async function renumberInvoices(_financialYear) {
    const col = await getCollection("invoices");
    const invoices = await col.find({}, {
        projection: {
            _id: 1
        }
    }).sort({
        createdAt: 1
    }).toArray();
    if (!invoices || !invoices.length) return {
        updated: 0
    };
    const settingsCol = await getCollection("agencySettings");
    const settings = await settingsCol.findOne({});
    const prefix = settings?.invoicePrefix ?? "KHT/";
    const startNum = settings?.invoiceStartNumber ?? 1;
    let counter = startNum;
    await col.bulkWrite(invoices.map((inv)=>({
            updateOne: {
                filter: {
                    _id: inv._id
                },
                update: {
                    $set: {
                        invoiceNo: `${prefix}${String(counter++).padStart(4, "0")}`
                    }
                }
            }
        })));
    await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("counters").updateOne({
        _id: "invoice"
    }, {
        $set: {
            seq: counter - 1
        }
    }, {
        upsert: true
    });
    return {
        updated: counter - 1
    };
}
async function createInvoice(invoice) {
    const col = await getCollection("invoices");
    const settingsCol = await getCollection("agencySettings");
    const settings = await settingsCol.findOne({});
    const prefix = settings?.invoicePrefix ?? "KHT/";
    const startNum = settings?.invoiceStartNumber ?? 10; // old series ended at KHT/0009
    const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`^${escapedPrefix}(\\d+)$`);
    const docs = await col.find({
        invoiceNo: {
            $regex: `^${escapedPrefix}`
        }
    }).project({
        invoiceNo: 1
    }).toArray();
    let maxNum = startNum - 1;
    for (const d of docs){
        const match = String(d.invoiceNo || "").match(regex);
        if (match) maxNum = Math.max(maxNum, Number.parseInt(match[1], 10) || maxNum);
    }
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
    const counters = db.collection("counters");
    await counters.findOneAndUpdate({
        _id: "invoice"
    }, {
        $setOnInsert: {
            seq: maxNum
        }
    }, {
        upsert: true,
        returnDocument: "after"
    });
    await counters.updateOne({
        _id: "invoice"
    }, {
        $max: {
            seq: maxNum
        }
    });
    const counter = await counters.findOneAndUpdate({
        _id: "invoice"
    }, {
        $inc: {
            seq: 1
        }
    }, {
        returnDocument: "after"
    });
    const nextNum = Number(counter?.seq ?? maxNum + 1);
    try {
        const padded = String(nextNum).padStart(4, "0");
        const invoiceNo = `${prefix}${padded}`;
        const id = `PN-${padded}`;
        const res = await col.insertOne({
            ...invoice,
            id,
            invoiceNo,
            paidAmount: Number(invoice.paidAmount || 0),
            balance: Math.max(0, Number(invoice.amount || 0) - Number(invoice.paidAmount || 0)),
            createdAt: new Date()
        });
        const created = {
            ...invoice,
            id,
            invoiceNo,
            _id: res.insertedId
        };
        if (Array.isArray(invoice.inventoryItems) && invoice.inventoryItems.length) {
            const items = invoice.inventoryItems.map((r)=>({
                    inventoryId: r.inventoryId,
                    quantity: Number(r.quantity || 0)
                }));
            await adjustInventoryQuantities(items, "decrement");
        }
        return created;
    } catch (error) {
        if (invoice.sourceBookingId && Number(error?.code) === 11000) {
            const existing = await col.findOne({
                sourceBookingId: String(invoice.sourceBookingId)
            });
            if (existing) return existing;
        }
        await counters.updateOne({
            _id: "invoice"
        }, {
            $inc: {
                seq: -1
            }
        });
        throw error;
    }
}
async function getQuotations() {
    const col = await getCollection("quotations");
    return col.find().sort({
        createdAt: -1,
        _id: -1
    }).toArray();
}
async function createQuotation(q) {
    const col = await getCollection("quotations");
    try {
        const last = await col.find({}).sort({
            createdAt: -1
        }).limit(1).toArray();
        let lastNum = 0;
        if (last && last.length) {
            const lastId = last[0].id || last[0]._id || "";
            const match = String(lastId).match(/pn-(\d+)/i);
            if (match) lastNum = parseInt(match[1], 10);
        }
        const nextNum = lastNum + 1;
        const padded = String(nextNum).padStart(5, "0");
        const id = `PN-${padded}`;
        const res = await col.insertOne({
            ...q,
            id,
            createdAt: new Date()
        });
        return {
            ...q,
            id,
            _id: res.insertedId
        };
    } catch (e) {
        const res = await col.insertOne({
            ...q,
            createdAt: new Date()
        });
        return {
            ...q,
            _id: res.insertedId
        };
    }
}
async function getNdaApprovals() {
    const col = await getCollection("nda_approvals");
    return col.find().toArray();
}
async function createNdaApproval(data) {
    const col = await getCollection("nda_approvals");
    const toInsert = {
        ...data,
        createdAt: new Date()
    };
    const res = await col.insertOne(toInsert);
    return {
        ...toInsert,
        _id: res.insertedId
    };
}
async function getOnboardings() {
    const col = await getCollection("onboardings");
    return col.find().sort({
        createdAt: -1
    }).toArray();
}
async function createOnboarding(data) {
    const col = await getCollection("onboardings");
    const toInsert = {
        ...data,
        createdAt: new Date()
    };
    const res = await col.insertOne(toInsert);
    return {
        ...toInsert,
        _id: res.insertedId
    };
}
const __TURBOPACK__default__export__ = {
    getClients,
    createClient,
    getServices,
    createService,
    getInventory,
    createInventory,
    updateInventory,
    deleteInventory,
    getTeamMembers,
    createTeamMember,
    getUsers,
    createUser,
    findById,
    updateById,
    deleteById,
    getNdaApprovals,
    createNdaApproval,
    getOnboardings,
    createOnboarding
};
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
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/wa-text.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "tellClient",
    ()=>tellClient,
    "tellInvoiceDue",
    ()=>tellInvoiceDue,
    "tellPhone",
    ()=>tellPhone
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/services.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/wa-log.ts [app-route] (ecmascript)");
;
;
;
async function tellClient(clientId, text, template, vars = [], options = {}) {
    const client = clientId ? await __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findById"]("clients", clientId) : null;
    if (!client || client.whatsapp_opted_in === false) return false;
    return tellPhone({
        name: client.name,
        phone: client.phone || client.whatsapp
    }, text, template, vars, options);
}
async function tellPhone(person, text, template, vars = [], { buttons, feedbackFor } = {}) {
    const { META_ACCESS_TOKEN: token, WHATSAPP_PHONE_NUMBER_ID: id } = process.env;
    let to = String(person.phone || "").replace(/\D/g, "");
    if (to.length === 10) to = "91" + to;
    if (!token || !id || !to) return false;
    const name = String(person.name || "there");
    const send = async (body)=>{
        const r = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v21.0"}/${id}/messages`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                messaging_product: "whatsapp",
                to,
                ...body
            })
        });
        const j = await r.json().catch(()=>({}));
        if (!r.ok) console.warn("[wa-stage]", template || "text", j?.error?.message || r.status);
        return r.ok ? {
            wamid: j?.messages?.[0]?.id
        } : null;
    };
    if (template) {
        // template variables may not contain line breaks
        const parameters = [
            name,
            ...vars
        ].map((v)=>({
                type: "text",
                text: String(v).replace(/\s+/g, " ").trim() || "-"
            }));
        const synced = await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("whatsapp_templates").findOne({
            name: template
        });
        const sent = await send({
            type: "template",
            template: {
                name: template,
                language: {
                    code: synced?.language || "en"
                },
                components: [
                    {
                        type: "body",
                        parameters
                    }
                ]
            }
        });
        if (sent) {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logWaSent"])({
                phone: to,
                messageId: sent.wamid,
                contactName: name,
                templateName: template,
                message: await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["renderTemplate"])(template, parameters),
                feedbackFor
            });
            return true;
        }
    }
    const sent = await send(buttons ? {
        type: "interactive",
        interactive: {
            type: "button",
            body: {
                text
            },
            action: {
                buttons: buttons.map((title)=>({
                        type: "reply",
                        reply: {
                            id: title,
                            title
                        }
                    }))
            }
        }
    } : {
        type: "text",
        text: {
            body: text
        }
    });
    if (!sent) return false;
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logWaSent"])({
        phone: to,
        messageId: sent.wamid,
        contactName: name,
        message: text,
        feedbackFor
    });
    return true;
}
async function tellInvoiceDue(clientId, invoiceNo, amount) {
    const rs = amount.toLocaleString("en-IN");
    return tellClient(clientId, `Invoice ${invoiceNo} of Rs.${rs} is ready. Please pay and upload the payment screenshot in your client dashboard.\n\n— Pixelate Nest`, "invoice_due", [
        invoiceNo,
        rs
    ]).catch(()=>false);
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/invoice-payments.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getInvoicePaymentSummary",
    ()=>getInvoicePaymentSummary
]);
function finiteAmount(value) {
    const amount = Number(value ?? 0);
    return Number.isFinite(amount) ? amount : 0;
}
function getInvoicePaymentSummary(invoice) {
    const taxable = Math.max(0, finiteAmount(invoice.amount) - finiteAmount(invoice.discount));
    const tax = invoice.tax != null ? finiteAmount(invoice.tax) : invoice.applyGst ? taxable * (finiteAmount(invoice.gstPercent) || 18) / 100 : 0;
    const total = taxable + tax;
    const paymentHistoryTotal = (invoice.paymentHistory ?? []).reduce((sum, payment)=>sum + finiteAmount(payment.amount), 0);
    const recordedPaid = finiteAmount(invoice.paidAmount);
    const paid = invoice.paidAmount != null && (recordedPaid > 0 || paymentHistoryTotal === 0) ? recordedPaid : paymentHistoryTotal > 0 ? paymentHistoryTotal : invoice.status?.toUpperCase() === "PAID" ? total : 0;
    const isCancelled = [
        "CANCELLED",
        "CANCELED"
    ].includes(invoice.status?.toUpperCase() ?? "");
    return {
        total,
        paid,
        due: isCancelled ? 0 : Math.max(0, total - paid)
    };
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/project-review.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ADVANCE_PERCENT",
    ()=>ADVANCE_PERCENT,
    "FREE_REVISIONS",
    ()=>FREE_REVISIONS,
    "depositMissing",
    ()=>depositMissing,
    "raiseFinalInvoice",
    ()=>raiseFinalInvoice,
    "unpaidOnProject",
    ()=>unpaidOnProject
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/services.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$wa$2d$text$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/wa-text.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$invoice$2d$payments$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/invoice-payments.ts [app-route] (ecmascript)");
;
;
;
;
;
const FREE_REVISIONS = 2;
const ADVANCE_PERCENT = 50;
const ids = (id)=>__TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(id) ? [
        id,
        new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id)
    ] : [
        id
    ];
async function unpaidOnProject(project) {
    const rows = await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("invoices").find({
        projectId: {
            $in: ids(String(project._id))
        },
        deletedAt: {
            $exists: false
        }
    }).toArray();
    // project.amount carries no GST, so only the non-GST share of each payment counts towards it
    const paid = rows.reduce((sum, i)=>{
        const { total, paid } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$invoice$2d$payments$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getInvoicePaymentSummary"])(i);
        const base = Math.max(0, Number(i.amount || 0) - Number(i.discount || 0));
        return sum + (total > 0 ? paid * base / total : paid);
    }, 0);
    const due = Math.round((Number(project.amount || 0) - paid) * 100) / 100;
    return due >= 1 ? due : 0;
}
async function depositMissing(projectId) {
    if (!__TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(projectId)) return false;
    const project = await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("projects").findOne({
        _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](projectId)
    });
    const amount = Number(project?.amount || 0);
    if (!project?.quotationId || !(amount > 0)) return false;
    const paid = amount - await unpaidOnProject(project);
    return paid + 1 < amount * ADVANCE_PERCENT / 100;
}
async function raiseFinalInvoice(project) {
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
    const _id = new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](String(project._id));
    const claim = await db.collection("projects").updateOne({
        _id,
        finalInvoicedAt: {
            $exists: false
        }
    }, {
        $set: {
            finalInvoicedAt: new Date()
        }
    });
    if (!claim.modifiedCount) return "";
    try {
        const rows = await db.collection("invoices").find({
            projectId: {
                $in: ids(String(_id))
            },
            deletedAt: {
                $exists: false
            }
        }).toArray();
        const billed = rows.reduce((s, i)=>s + Number(i.amount || 0), 0);
        const amount = Math.round((Number(project.amount || 0) - billed) * 100) / 100;
        if (!(amount > 0)) return "";
        const label = `Final payment for ${project.title}`;
        const invoice = await __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createInvoice"]({
            clientId: String(project.clientId || ""),
            clientName: project.clientName,
            projectId: String(_id),
            title: label,
            items: [
                {
                    description: label,
                    quantity: 1,
                    unitPrice: amount,
                    amount
                }
            ],
            amount,
            tax: 0,
            applyGst: false,
            status: "DUE",
            issueDate: new Date().toISOString(),
            dueDate: new Date(Date.now() + 7 * 864e5).toISOString()
        });
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$wa$2d$text$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["tellInvoiceDue"])(String(project.clientId || ""), invoice.invoiceNo, amount);
        return invoice.invoiceNo;
    } catch (e) {
        await db.collection("projects").updateOne({
            _id
        }, {
            $unset: {
                finalInvoicedAt: ""
            }
        });
        throw e;
    }
}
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
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/task-alerts.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// Task alerts: "when <trigger> happens and the conditions hold, send these email / WhatsApp messages".
// Event triggers fire from the tasks API routes; due_soon / overdue are swept by /api/cron/task-alerts.
// Nothing here throws into a caller. Email uses the company mailbox (EMAIL / APP_PASSWORD), WhatsApp the
// company Cloud API number (META_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID) - the same ones the rest of the app uses.
__turbopack_context__.s([
    "LIBRARY",
    ()=>LIBRARY,
    "STATUS_LABEL",
    ()=>STATUS_LABEL,
    "TRIGGERS",
    ()=>TRIGGERS,
    "VARIABLES",
    ()=>VARIABLES,
    "dueKey",
    ()=>dueKey,
    "fillVars",
    ()=>fillVars,
    "fireTaskEvent",
    ()=>fireTaskEvent,
    "matchesConditions",
    ()=>matchesConditions,
    "resolveRecipients",
    ()=>resolveRecipients,
    "runTaskAlerts",
    ()=>runTaskAlerts,
    "sanitizeAlerts",
    ()=>sanitizeAlerts,
    "sendRuleNow",
    ()=>sendRuleNow,
    "toHtml",
    ()=>toHtml
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$nodemailer$2f$lib$2f$nodemailer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/nodemailer/lib/nodemailer.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/wa-log.ts [app-route] (ecmascript)");
;
;
;
;
const TRIGGERS = [
    "assigned",
    "status_changed",
    "due_soon",
    "overdue",
    "completed",
    "comment_added",
    "manual"
];
const STATUS_LABEL = {
    "not-started": "Not Started",
    "in-progress": "In Progress",
    done: "Awaiting Review",
    issues: "Issues",
    completed: "Completed",
    archived: "Archived"
};
const PRIORITY_LABEL = {
    low: "Low",
    medium: "Medium",
    high: "High"
};
const CLOSED = [
    "completed",
    "archived"
];
const VARIABLES = [
    {
        key: "recipient_name",
        label: "Recipient name"
    },
    {
        key: "task_title",
        label: "Task title"
    },
    {
        key: "task_description",
        label: "Task description"
    },
    {
        key: "due_date",
        label: "Due date & time"
    },
    {
        key: "priority",
        label: "Priority"
    },
    {
        key: "status",
        label: "Status"
    },
    {
        key: "assignee_name",
        label: "Assigned to"
    },
    {
        key: "project",
        label: "Project"
    },
    {
        key: "client_name",
        label: "Client name"
    },
    {
        key: "company",
        label: "Company"
    },
    {
        key: "task_link",
        label: "Task link"
    },
    {
        key: "comment",
        label: "Latest remark"
    }
];
const LIBRARY = [
    {
        key: "task_assigned",
        name: "New task assigned",
        category: "Assignment",
        trigger: "assigned",
        emoji: "📌",
        subject: "New task assigned: {{task_title}}",
        email: "Hi {{recipient_name}},\n\nA new task has been assigned to {{assignee_name}}.\n\nTask: {{task_title}}\nProject: {{project}}\nPriority: {{priority}}\nDue: {{due_date}}\n\n{{task_description}}\n\nOpen the task: {{task_link}}\n\nThanks,\n{{company}}",
        whatsapp: "📌 *New task assigned*\n\nHi {{recipient_name}}, *{{task_title}}* has been assigned to {{assignee_name}}.\nPriority: {{priority}}\nDue: {{due_date}}\n\n{{task_link}}",
        waVars: [
            "recipient_name",
            "task_title",
            "due_date",
            "priority"
        ]
    },
    {
        key: "due_soon",
        name: "Due soon reminder",
        category: "Reminder",
        trigger: "due_soon",
        emoji: "⏰",
        subject: "Reminder: {{task_title}} is due {{due_date}}",
        email: "Hi {{recipient_name}},\n\nThis is a reminder that the following task is due soon.\n\nTask: {{task_title}}\nDue: {{due_date}}\nPriority: {{priority}}\nStatus: {{status}}\n\nOpen the task: {{task_link}}\n\nThanks,\n{{company}}",
        whatsapp: "⏰ *Reminder*\n\nHi {{recipient_name}}, *{{task_title}}* is due {{due_date}}.\nStatus: {{status}}\n\n{{task_link}}",
        waVars: [
            "recipient_name",
            "task_title",
            "due_date",
            "status"
        ]
    },
    {
        key: "overdue",
        name: "Overdue alert",
        category: "Reminder",
        trigger: "overdue",
        emoji: "🚨",
        subject: "Overdue: {{task_title}}",
        email: "Hi {{recipient_name}},\n\nThe task below has passed its deadline and is still {{status}}.\n\nTask: {{task_title}}\nWas due: {{due_date}}\nAssigned to: {{assignee_name}}\n\nPlease update it or reply with a new date.\n{{task_link}}\n\nThanks,\n{{company}}",
        whatsapp: "🚨 *Task overdue*\n\nHi {{recipient_name}}, *{{task_title}}* was due {{due_date}} and is still {{status}}.\n\nPlease update it: {{task_link}}",
        waVars: [
            "recipient_name",
            "task_title",
            "due_date",
            "status"
        ]
    },
    {
        key: "task_completed",
        name: "Task completed",
        category: "Update",
        trigger: "completed",
        emoji: "✅",
        subject: "Completed: {{task_title}}",
        email: "Hi {{recipient_name}},\n\nGood news - {{task_title}} has been marked as completed.\n\nDone by: {{assignee_name}}\n\nThanks,\n{{company}}",
        whatsapp: "✅ *Task completed*\n\nHi {{recipient_name}}, *{{task_title}}* is done. Thanks for the support!",
        waVars: [
            "recipient_name",
            "task_title"
        ]
    },
    {
        key: "status_update",
        name: "Status update",
        category: "Update",
        trigger: "status_changed",
        emoji: "🔄",
        subject: "{{task_title}} is now {{status}}",
        email: "Hi {{recipient_name}},\n\nThe status of {{task_title}} has changed to {{status}}.\n\nRemark: {{comment}}\nPriority: {{priority}}\nDue: {{due_date}}\n\nOpen the task: {{task_link}}\n\nThanks,\n{{company}}",
        whatsapp: "🔄 *Status update*\n\nHi {{recipient_name}}, *{{task_title}}* is now *{{status}}*.\n\n{{task_link}}",
        waVars: [
            "recipient_name",
            "task_title",
            "status"
        ]
    },
    {
        key: "new_comment",
        name: "New remark",
        category: "Update",
        trigger: "comment_added",
        emoji: "💬",
        subject: "New remark on {{task_title}}",
        email: "Hi {{recipient_name}},\n\nThere is a new remark on {{task_title}}:\n\n\"{{comment}}\"\n\nOpen the task: {{task_link}}\n\nThanks,\n{{company}}",
        whatsapp: "💬 *New remark* on *{{task_title}}*\n\n\"{{comment}}\"\n\n{{task_link}}",
        waVars: [
            "recipient_name",
            "task_title",
            "comment"
        ]
    },
    {
        key: "client_documents",
        name: "Ask client for documents",
        category: "Client",
        trigger: "manual",
        emoji: "📎",
        subject: "Documents needed: {{task_title}}",
        email: "Dear {{client_name}},\n\nTo move forward with {{task_title}}, could you please share the required documents/details by {{due_date}}?\n\n{{task_description}}\n\nThank you,\n{{company}}",
        whatsapp: "Hello {{client_name}}, to move ahead with *{{task_title}}* please share the required documents/details by {{due_date}}.\n\nThank you,\n{{company}}",
        waVars: [
            "client_name",
            "task_title",
            "due_date",
            "company"
        ]
    },
    {
        key: "client_followup",
        name: "Client follow-up",
        category: "Client",
        trigger: "manual",
        emoji: "🤝",
        subject: "Following up: {{task_title}}",
        email: "Dear {{client_name}},\n\nJust following up on {{task_title}}. Please let us know if you need anything from our side.\n\nWarm regards,\n{{company}}",
        whatsapp: "Hello {{client_name}}, following up on *{{task_title}}*. Let us know if you need anything from our side.\n\n{{company}}",
        waVars: [
            "client_name",
            "task_title",
            "company"
        ]
    }
];
const fillVars = (tpl, vars)=>String(tpl || "").replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k)=>vars[k] == null || vars[k] === "" ? "-" : String(vars[k]));
const escapeHtml = (s)=>s.replace(/[&<>"']/g, (c)=>({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]);
const toHtml = (text, company)=>{
    const body = escapeHtml(text).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#024BAB">$1</a>').replace(/\n/g, "<br>");
    return `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111;line-height:1.55;max-width:560px;margin:auto;border:2px solid #111;padding:20px">${body}</div><p style="font-family:Arial,sans-serif;font-size:11px;color:#888;text-align:center">Sent by ${escapeHtml(company)} via task alerts</p>`;
};
const asList = (v)=>(Array.isArray(v) ? v : String(v ?? "").split(",")).map((x)=>String(x).trim()).filter(Boolean);
function conditionHolds(c, task) {
    const v = c.value;
    switch(c.field){
        case "priority":
        case "status":
            {
                const cur = String(task[c.field]);
                if (c.op === "is_not") return cur !== String(v);
                if (c.op === "in") return asList(v).includes(cur);
                return cur === String(v);
            }
        case "tag":
            {
                const tags = (task.tags || []).map((t)=>t.toLowerCase());
                const want = asList(v).map((t)=>t.toLowerCase());
                return c.op === "is_not" ? !want.some((t)=>tags.includes(t)) : want.some((t)=>tags.includes(t));
            }
        case "has_project":
            {
                const has = !!task.projectId;
                return String(v) === "false" ? !has : has;
            }
        case "has_attachments":
            {
                const has = (task.references || []).length > 0;
                return String(v) === "false" ? !has : has;
            }
        case "checklist_done":
            {
                const list = task.checklist || [];
                const pct = list.length ? list.filter((i)=>i?.done).length / list.length * 100 : 0;
                return c.op === "lte" ? pct <= Number(v) : pct >= Number(v);
            }
        default:
            return true;
    }
}
const matchesConditions = (conds, task)=>(conds || []).every((c)=>conditionHolds(c, task));
function resolveRecipients(people, to = {}) {
    const emails = new Map();
    const phones = new Map();
    const add = (p)=>{
        if (!p) return;
        if (p.email) emails.set(p.email.toLowerCase(), p);
        const d = (p.phone || "").replace(/\D/g, "");
        if (d.length >= 10) phones.set(d.slice(-10), p);
    };
    if (to.assignee) add(people.assignee);
    if (to.creator) add(people.creator);
    if (to.client) add(people.client);
    for (const c of to.custom || []){
        if (/^\S+@\S+\.\S+$/.test(c)) emails.set(c.toLowerCase(), {
            email: c
        });
        else if (c.replace(/\D/g, "").length >= 10) phones.set(c.replace(/\D/g, "").slice(-10), {
            phone: c
        });
    }
    return {
        emails: [
            ...emails.values()
        ],
        phones: [
            ...phones.values()
        ]
    };
}
const istDay = (d)=>new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
function dueKey(rule, dueDate, now) {
    const due = new Date(dueDate);
    if (rule.trigger === "due_soon") {
        const start = new Date(due.getTime() - (rule.offsetMinutes || 0) * 60000);
        return now >= start && now < due ? `due_soon:${due.toISOString()}` : null;
    }
    if (rule.trigger === "overdue" && now >= due) {
        return rule.repeat === "daily" ? `overdue:${due.toISOString()}:${istDay(now)}` : `overdue:${due.toISOString()}`;
    }
    return null;
}
function sanitizeAlerts(input, existing = []) {
    if (!Array.isArray(input)) return existing;
    const old = new Map(existing.map((r)=>[
            r.id,
            r
        ]));
    const to = (t)=>({
            assignee: !!t?.assignee,
            creator: !!t?.creator,
            client: !!t?.client,
            custom: asList(t?.custom).slice(0, 10)
        });
    return input.slice(0, 20).map((r)=>{
        const id = typeof r?.id === "string" && r.id ? r.id.slice(0, 40) : new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"]().toString();
        return {
            id,
            enabled: r?.enabled !== false,
            trigger: TRIGGERS.includes(r?.trigger) ? r.trigger : "manual",
            offsetMinutes: Math.max(0, Math.min(60 * 24 * 30, Number(r?.offsetMinutes) || 0)),
            repeat: r?.repeat === "daily" ? "daily" : "once",
            conditions: (Array.isArray(r?.conditions) ? r.conditions : []).slice(0, 10).map((c)=>({
                    field: String(c?.field || "").slice(0, 30),
                    op: String(c?.op || "is").slice(0, 10),
                    value: String(c?.value ?? "").slice(0, 200)
                })),
            email: {
                enabled: !!r?.email?.enabled,
                to: to(r?.email?.to),
                subject: String(r?.email?.subject || "").slice(0, 200),
                body: String(r?.email?.body || "").slice(0, 5000)
            },
            whatsapp: {
                enabled: !!r?.whatsapp?.enabled,
                to: to(r?.whatsapp?.to),
                text: String(r?.whatsapp?.text || "").slice(0, 2000),
                templateName: String(r?.whatsapp?.templateName || "").slice(0, 100),
                vars: asList(r?.whatsapp?.vars).slice(0, 10)
            },
            firedKeys: old.get(id)?.firedKeys || []
        };
    });
}
/* ---------- delivery ---------- */ const fmtDate = (d)=>d ? new Date(d).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Kolkata"
    }) : "No due date";
const taskLink = (task)=>`${process.env.DASHBOARD_URL || process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || ""}/tasks?open=${task._id}`;
async function loadPeople(db, task) {
    const one = async (col, id)=>{
        if (!id || !__TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(id)) return undefined;
        const d = await db.collection(col).findOne({
            _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id)
        });
        return d ? {
            name: d.name || d.companyName || d.title,
            email: d.email,
            phone: d.phone || d.mobile || d.whatsapp
        } : undefined;
    };
    let client;
    if (task.projectId && __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(task.projectId)) {
        const p = await db.collection("projects").findOne({
            _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](task.projectId)
        });
        client = await one("clients", p?.clientId ? String(p.clientId) : undefined);
    }
    return {
        assignee: await one("users", task.assigneeId),
        creator: await one("users", task.createdBy),
        client
    };
}
async function logResult(db, taskId, trigger, channel, to, error) {
    await db.collection("tasks").updateOne({
        _id: taskId
    }, {
        $push: {
            alertLog: {
                $each: [
                    {
                        at: new Date(),
                        trigger,
                        channel,
                        to,
                        ok: !error,
                        error: error ? error.slice(0, 300) : ""
                    }
                ],
                $slice: -50
            }
        }
    }).catch(()=>{});
}
async function sendMail(to, subject, text) {
    const { EMAIL, APP_PASSWORD } = process.env;
    if (!EMAIL || !APP_PASSWORD) throw new Error("Email credentials not configured on the server");
    const company = process.env.COMPANY_NAME || "Pixelate Nest";
    await __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$nodemailer$2f$lib$2f$nodemailer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].createTransport({
        service: "gmail",
        auth: {
            user: EMAIL,
            pass: APP_PASSWORD
        }
    }).sendMail({
        from: `"${company}" <${EMAIL}>`,
        to,
        subject,
        text,
        html: toHtml(text, company)
    });
}
async function sendWhatsapp(phone, text, templateName, vars = []) {
    const token = process.env.META_ACCESS_TOKEN;
    const id = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!token || !id) throw new Error("WhatsApp credentials not configured on the server");
    let digits = phone.replace(/\D/g, "");
    if (digits.length === 10) digits = "91" + digits;
    const payload = templateName ? {
        messaging_product: "whatsapp",
        to: digits,
        type: "template",
        template: {
            name: templateName,
            language: {
                code: "en"
            },
            components: vars.length ? [
                {
                    type: "body",
                    parameters: vars.map((v)=>({
                            type: "text",
                            text: String(v).slice(0, 500)
                        }))
                }
            ] : []
        }
    } : {
        messaging_product: "whatsapp",
        to: digits,
        type: "text",
        text: {
            body: text.slice(0, 4000),
            preview_url: true
        }
    };
    const res = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v21.0"}/${id}/messages`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });
    const d = await res.json().catch(()=>({}));
    if (!res.ok) throw new Error(d?.error?.message || `WhatsApp error ${res.status}`);
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logWaSent"])({
        phone: digits,
        messageId: d?.messages?.[0]?.id,
        templateName: templateName ?? null,
        message: templateName ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["renderTemplate"])(templateName, vars.map((text)=>({
                text: String(text)
            }))) : text
    });
}
function varsFor(task, recipient, people, ctx) {
    return {
        recipient_name: recipient?.name || "there",
        task_title: task.title,
        task_description: (task.description || "").slice(0, 600),
        due_date: fmtDate(task.dueDate),
        priority: PRIORITY_LABEL[task.priority] || task.priority,
        status: STATUS_LABEL[task.status] || task.status,
        assignee_name: task.assigneeName || "Unassigned",
        project: task.projectTitle || "",
        client_name: people.client?.name || "",
        company: process.env.COMPANY_NAME || "Pixelate Nest",
        task_link: taskLink(task),
        comment: ctx.comment || ""
    };
}
/** Sends one rule's email and/or WhatsApp for a loaded task. Returns how many messages went out. */ async function deliverRule(db, task, rule, ctx = {}) {
    const people = await loadPeople(db, task);
    const trigger = ctx.trigger || rule.trigger;
    let sent = 0;
    if (rule.email?.enabled) {
        for (const r of resolveRecipients(people, rule.email.to).emails){
            const v = varsFor(task, r, people, ctx);
            try {
                await sendMail(r.email, fillVars(rule.email.subject, v), fillVars(rule.email.body, v));
                sent++;
                await logResult(db, task._id, trigger, "email", r.email);
            } catch (e) {
                await logResult(db, task._id, trigger, "email", r.email, e.message);
            }
        }
    }
    if (rule.whatsapp?.enabled) {
        for (const r of resolveRecipients(people, rule.whatsapp.to).phones){
            const v = varsFor(task, r, people, ctx);
            try {
                await sendWhatsapp(r.phone, fillVars(rule.whatsapp.text, v), rule.whatsapp.templateName || undefined, (rule.whatsapp.vars || []).map((k)=>v[k] || "-"));
                sent++;
                await logResult(db, task._id, trigger, "whatsapp", r.phone);
            } catch (e) {
                await logResult(db, task._id, trigger, "whatsapp", r.phone, e.message);
            }
        }
    }
    return sent;
}
function fireTaskEvent(taskId, trigger, ctx = {}) {
    (async ()=>{
        const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
        const task = await db.collection("tasks").findOne({
            _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](String(taskId))
        });
        if (!task) return;
        for (const rule of task.alerts || []){
            if (!rule.enabled || rule.trigger !== trigger || !matchesConditions(rule.conditions, task)) continue;
            await deliverRule(db, task, rule, {
                ...ctx,
                trigger
            });
        }
    })().catch((e)=>console.error("[task-alerts] fireTaskEvent failed", trigger, e?.message));
}
async function sendRuleNow(taskId, ruleId) {
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
    const task = await db.collection("tasks").findOne({
        _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](taskId)
    });
    const rule = (task?.alerts || []).find((r)=>r.id === ruleId);
    if (!rule) throw new Error("Alert not found");
    return deliverRule(db, task, rule, {
        trigger: "manual"
    });
}
async function runTaskAlerts() {
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
    const now = new Date();
    const tasks = await db.collection("tasks").find({
        status: {
            $nin: CLOSED
        },
        dueDate: {
            $nin: [
                null,
                ""
            ]
        },
        alerts: {
            $elemMatch: {
                enabled: true,
                trigger: {
                    $in: [
                        "due_soon",
                        "overdue"
                    ]
                }
            }
        }
    }).limit(1000).toArray();
    let fired = 0;
    for (const t of tasks){
        for (const rule of t.alerts || []){
            if (!rule.enabled) continue;
            const key = dueKey(rule, t.dueDate, now);
            if (!key) continue;
            // Claim the key atomically: only the run that records it sends, so overlapping runs can't double-send.
            const claim = await db.collection("tasks").updateOne({
                _id: t._id,
                alerts: {
                    $elemMatch: {
                        id: rule.id,
                        firedKeys: {
                            $ne: key
                        }
                    }
                }
            }, {
                $push: {
                    "alerts.$.firedKeys": key
                }
            });
            if (!claim.modifiedCount) continue;
            if (matchesConditions(rule.conditions, t)) fired += await deliverRule(db, t, rule, {
                trigger: rule.trigger
            });
        }
    }
    return {
        checked: tasks.length,
        sent: fired
    };
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/task-references.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "sanitizeReferences",
    ()=>sanitizeReferences
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
;
const KINDS = [
    "file",
    "image",
    "video",
    "audio",
    "link",
    "note"
];
// Links must be http(s) or one of our own task uploads - never javascript: or data: URLs.
const safeUrl = (u)=>{
    const s = String(u ?? "").trim().slice(0, 2000);
    return /^https?:\/\//i.test(s) || /^\/uploads\/tasks\/[\w.\-]+$/.test(s) ? s : "";
};
function sanitizeReferences(input) {
    if (!Array.isArray(input)) return [];
    const out = [];
    for (const r of input.slice(0, 50)){
        const kind = KINDS.includes(r?.kind) ? r.kind : "link";
        const ref = {
            id: typeof r?.id === "string" && r.id ? r.id.slice(0, 40) : new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"]().toString(),
            kind,
            title: String(r?.title || "").trim().slice(0, 200)
        };
        if (kind === "note") ref.text = String(r?.text || "").slice(0, 5000);
        else {
            ref.url = safeUrl(r?.url);
            if (!ref.url) continue;
        }
        out.push(ref);
    }
    return out;
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/app/api/tasks/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$page$2d$of$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/page-of.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$project$2d$review$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/project-review.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/require-auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/zod/v3/external.js [app-route] (ecmascript) <export * as z>");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$task$2d$alerts$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/task-alerts.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$task$2d$references$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/task-references.ts [app-route] (ecmascript)");
;
;
;
;
;
;
;
;
const TaskSchema = __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].object({
    title: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().min(1),
    description: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().optional(),
    status: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].enum([
        "not-started",
        "in-progress",
        "done",
        "issues",
        "completed",
        "archived"
    ]).optional(),
    priority: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].enum([
        "low",
        "medium",
        "high"
    ]).optional(),
    projectId: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().nullable().optional(),
    projectTitle: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().nullable().optional(),
    assigneeId: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().nullable().optional(),
    assigneeName: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().nullable().optional(),
    assigneeAvatar: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().nullable().optional(),
    dueDate: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].union([
        __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string(),
        __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].date()
    ]).nullable().optional(),
    milestoneId: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().optional(),
    estimateHrs: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].coerce.number().finite().nonnegative().optional(),
    reviewerId: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().optional(),
    dependsOn: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].array(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string()).optional(),
    checklist: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].array(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].unknown()).optional(),
    billable: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].boolean().optional(),
    tags: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].array(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string()).optional(),
    assetLink: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().nullable().optional(),
    startDate: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].union([
        __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string(),
        __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].date()
    ]).nullable().optional(),
    references: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].array(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].unknown()).optional(),
    alerts: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].array(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].unknown()).optional()
}).passthrough();
async function GET(req) {
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAuth"])(req);
    if (auth.error) return auth.error;
    try {
        const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
        const decoded = auth.decoded;
        const role = String(decoded.role).toLowerCase();
        const requestedUserId = req.nextUrl.searchParams.get("userId");
        const query = [
            "admin",
            "staff",
            "project_manager",
            "manager"
        ].includes(role) ? requestedUserId ? {
            assigneeId: requestedUserId
        } : {} : {
            assigneeId: String(decoded.id)
        };
        const { skip, limit } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$page$2d$of$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pageOf"])(req);
        const tasks = await db.collection("tasks").find(query).sort({
            createdAt: -1,
            _id: -1
        }).skip(skip).limit(limit).toArray();
        // Optional ?from=&to= (ISO) for calendar loads. dueDate is stored as a string or a Date, so filter here.
        const from = req.nextUrl.searchParams.get("from");
        const to = req.nextUrl.searchParams.get("to");
        const lo = from ? new Date(from).getTime() : -Infinity;
        const hi = to ? new Date(to).getTime() : Infinity;
        const inRange = (t)=>{
            if (!from && !to) return true;
            const d = t.dueDate ? new Date(t.dueDate).getTime() : NaN;
            return d >= lo && d <= hi;
        };
        const mappedTasks = tasks.filter(inRange).map((t)=>({
                ...t,
                id: t._id.toString()
            }));
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$page$2d$of$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withMore"])(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(mappedTasks), tasks.length, limit);
    } catch (error) {
        console.error("Failed to fetch tasks", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Failed to fetch tasks"
        }, {
            status: 500
        });
    }
}
async function POST(req) {
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAuth"])(req);
    if (auth.error) return auth.error;
    try {
        const parsed = TaskSchema.safeParse(await req.json());
        if (!parsed.success) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Invalid task",
                details: parsed.error.flatten()
            }, {
                status: 400
            });
        }
        const body = parsed.data;
        const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
        if (!body.title) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Title is required"
            }, {
                status: 400
            });
        }
        if (body.projectId && await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$project$2d$review$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["depositMissing"])(String(body.projectId))) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "The advance for this project is not received yet."
            }, {
                status: 409
            });
        }
        const newTask = {
            title: body.title,
            description: body.description || "",
            status: body.status || "not-started",
            priority: body.priority || "medium",
            projectId: body.projectId ?? undefined,
            projectTitle: body.projectTitle ?? undefined,
            assigneeId: body.assigneeId ?? undefined,
            assigneeName: body.assigneeName ?? undefined,
            assigneeAvatar: body.assigneeAvatar ?? undefined,
            dueDate: body.dueDate ?? undefined,
            assetLink: body.assetLink ?? undefined,
            updates: [],
            tags: body.tags || [],
            startDate: body.startDate ?? undefined,
            checklist: body.checklist || [],
            references: (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$task$2d$references$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sanitizeReferences"])(body.references),
            alerts: (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$task$2d$alerts$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sanitizeAlerts"])(body.alerts),
            requesterId: String(auth.decoded.id),
            createdBy: String(auth.decoded.id),
            createdAt: new Date(),
            updatedAt: new Date()
        };
        const result = await db.collection("tasks").insertOne(newTask);
        if (newTask.assigneeId) (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$task$2d$alerts$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["fireTaskEvent"])(result.insertedId, "assigned");
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            ...newTask,
            id: result.insertedId.toString(),
            _id: result.insertedId
        }, {
            status: 201
        });
    } catch (error) {
        console.error("Failed to create task", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Failed to create task"
        }, {
            status: 500
        });
    }
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__793af7bc._.js.map