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
"[externals]/mongodb [external] (mongodb, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("mongodb", () => require("mongodb"));

module.exports = mod;
}),
"[project]/src/lib/dsa.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/src/lib/logger.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$dsa$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/dsa.ts [app-route] (ecmascript)");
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
const logRing = g.__pnLogRing ??= new __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$dsa$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["RingBuffer"](500);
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
"[project]/src/lib/db-indexes.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ensureDbIndexes",
    ()=>ensureDbIndexes
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/logger.ts [app-route] (ecmascript)");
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
            collection: "supportTickets",
            index: {
                nestdocTicketId: 1
            }
        },
        {
            collection: "supportTickets",
            index: {
                source: 1,
                sourceTicketId: 1
            }
        },
        {
            collection: "nesthr_wa_campaigns",
            index: {
                product: 1,
                createdAt: -1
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
            __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logger"].warn("db-indexes", "ensure_partial", {
                durationMs: Date.now() - start,
                meta: {
                    total: specs.length,
                    failed: failed.length
                }
            });
        } else {
            __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logger"].info("db-indexes", "ensure_complete", {
                durationMs: Date.now() - start,
                meta: {
                    total: specs.length
                }
            });
        }
    }).catch((error)=>{
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logger"].error("db-indexes", "ensure_failed", {
            error
        });
    });
}
}),
"[project]/src/lib/mongodb.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2d$indexes$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/db-indexes.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/logger.ts [app-route] (ecmascript)");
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
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$db$2d$indexes$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ensureDbIndexes"])(db);
    return db;
}
async function closeMongoClient() {
    if (!client) return;
    __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logger"].info("mongodb", "closing_client");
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
"[project]/src/lib/client-access.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
        /^\/api\/(projects|invoices|quotations|clients|tasks|my\/dashboard|my\/shoots|settings\/client-sidebar|hour-packs)$/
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
"[project]/src/lib/auth.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$bcryptjs$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/bcryptjs/index.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$jsonwebtoken$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/jsonwebtoken/index.js [app-route] (ecmascript)");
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
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$bcryptjs$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].hashSync(password, 10);
}
function verifyPassword(password, hash) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$bcryptjs$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].compareSync(password, hash);
}
async function verifyPasswordAsync(password, hash) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$bcryptjs$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].compare(password, hash);
}
function signToken(payload, opts = {}) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$jsonwebtoken$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].sign(payload, getJwtSecret(), {
        expiresIn: "7d",
        ...opts
    });
}
function verifyToken(token) {
    try {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$jsonwebtoken$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].verify(token, getJwtSecret());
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
"[project]/src/lib/security.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$nodemailer$2f$lib$2f$nodemailer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/nodemailer/lib/nodemailer.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/auth.ts [app-route] (ecmascript)");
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
    return (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("users");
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
    await __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$nodemailer$2f$lib$2f$nodemailer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].createTransport({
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
        await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("erp_events").insertOne({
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
        const rows = await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("auth_sessions").find({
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
    const col = (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("auth_sessions");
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
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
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
    const token = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["signToken"])({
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
"[project]/src/lib/require-auth.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "requireAuth",
    ()=>requireAuth,
    "requireRole",
    ()=>requireRole
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$client$2d$access$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/client-access.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$security$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/security.ts [app-route] (ecmascript)");
;
;
;
;
function requireAuth(request) {
    const auth = request.headers.get("authorization") || "";
    const token = auth.replace("Bearer ", "");
    const decoded = token ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyToken"])(token) : null;
    if (!decoded || (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$security$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["isRevoked"])(decoded.sid)) {
        return {
            decoded: null,
            error: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "unauthorized"
            }, {
                status: 401
            })
        };
    }
    if (String(decoded.role).toLowerCase() === "client" && !(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$client$2d$access$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["clientMayCall"])(request.method, new URL(request.url).pathname)) {
        return {
            decoded: null,
            error: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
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
            error: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "forbidden"
            }, {
                status: 403
            })
        };
    }
    return auth;
}
}),
"[externals]/node:crypto [external] (node:crypto, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("node:crypto", () => require("node:crypto"));

module.exports = mod;
}),
"[project]/src/lib/cached-data.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/cache.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/mongodb.ts [app-route] (ecmascript)");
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
const getAgencySettings = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unstable_cache"])(async ()=>(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("agencySettings").findOne({}), [
    "agencySettings"
], {
    tags: [
        tagOf("agencySettings")
    ],
    revalidate: TTL_SECONDS
});
const getModules = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unstable_cache"])(async ()=>(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("modules").find().sort({
        name: 1
    }).toArray(), [
    "modules"
], {
    tags: [
        tagOf("modules")
    ],
    revalidate: TTL_SECONDS
});
const getServiceList = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unstable_cache"])(async ()=>(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("services").find().collation({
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
const getAboutTeam = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unstable_cache"])(async ()=>(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("aboutTeam").find().sort({
        order: 1
    }).toArray(), [
    "aboutTeam"
], {
    tags: [
        tagOf("aboutTeam")
    ],
    revalidate: TTL_SECONDS
});
const getWhatsAppTemplates = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unstable_cache"])(async ()=>(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("whatsapp_templates").find().sort({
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
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$cache$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["revalidateTag"])(tagOf(collection), {
        expire: 0
    });
}
}),
"[project]/src/lib/services.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/cached-data.ts [app-route] (ecmascript)");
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
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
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
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getServiceList"])();
}
async function createService(service) {
    const col = await getCollection("services");
    const res = await col.insertOne({
        ...service,
        createdAt: new Date()
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["invalidateCached"])("services");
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
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["invalidateCached"])(collectionName);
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
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["invalidateCached"])(trashDoc.originalCollection);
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
        toInsert.password = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashPassword"])(member.password);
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
        toInsert.password = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashPassword"])(toInsert.password);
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
        updateDoc.password = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashPassword"])(updateDoc.password);
    }
    const hex24 = typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
    if (hex24) {
        await col.updateOne({
            _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id)
        }, {
            $set: updateDoc
        });
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["invalidateCached"])(collectionName);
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
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["invalidateCached"])(collectionName);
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
    await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("counters").updateOne({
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
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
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
        // "Invoice Date" chosen in the form; the list and the PDF both print createdAt
        const pickedDate = invoice.createdAt ? new Date(invoice.createdAt) : null;
        const res = await col.insertOne({
            ...invoice,
            id,
            invoiceNo,
            paidAmount: Number(invoice.paidAmount || 0),
            balance: Math.max(0, Number(invoice.amount || 0) - Number(invoice.paidAmount || 0)),
            createdAt: pickedDate && !isNaN(+pickedDate) ? pickedDate : new Date()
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
"[project]/src/lib/booking-workflow.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "BookingConflictError",
    ()=>BookingConflictError,
    "BookingValidationError",
    ()=>BookingValidationError,
    "assertBookingResourcesAvailable",
    ()=>assertBookingResourcesAvailable,
    "createDraftInvoiceForBooking",
    ()=>createDraftInvoiceForBooking,
    "ensureBookingIndexes",
    ()=>ensureBookingIndexes,
    "getMaxReservedInventoryQuantity",
    ()=>getMaxReservedInventoryQuantity,
    "scheduleSlotsOverlap",
    ()=>scheduleSlotsOverlap,
    "withBookingResourceLocks",
    ()=>withBookingResourceLocks,
    "withInventoryResourceLock",
    ()=>withInventoryResourceLock
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:crypto [external] (node:crypto, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/services.ts [app-route] (ecmascript)");
;
;
;
function slotMinutes(slot) {
    const toMinutes = (time, fallback)=>{
        if (!time) return fallback;
        const [hours, minutes] = time.split(":").map(Number);
        return hours * 60 + minutes;
    };
    return [
        toMinutes(slot.startTime, 0),
        toMinutes(slot.endTime, 24 * 60)
    ];
}
function scheduleSlotsOverlap(a, b) {
    if (a.date !== b.date) return false;
    const [aStart, aEnd] = slotMinutes(a);
    const [bStart, bEnd] = slotMinutes(b);
    return aStart < bEnd && bStart < aEnd;
}
async function withResourceLocks(db, resourceKeys, action) {
    const locks = db.collection("booking_resource_locks");
    const lockId = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["randomUUID"])();
    const acquired = [];
    try {
        for (const resourceKey of resourceKeys){
            const now = new Date();
            const lockedUntil = new Date(now.getTime() + 60_000);
            const existing = await locks.findOneAndUpdate({
                _id: resourceKey,
                $or: [
                    {
                        lockedUntil: {
                            $lte: now
                        }
                    },
                    {
                        lockedUntil: {
                            $exists: false
                        }
                    }
                ]
            }, {
                $set: {
                    lockId,
                    lockedUntil
                }
            }, {
                returnDocument: "after"
            });
            if (existing) {
                acquired.push(resourceKey);
                continue;
            }
            try {
                await locks.insertOne({
                    _id: resourceKey,
                    lockId,
                    lockedUntil
                });
                acquired.push(resourceKey);
            } catch (error) {
                if (error?.code === 11000) {
                    throw new BookingConflictError("A booking is currently reserving one of the selected resources. Please retry.");
                }
                throw error;
            }
        }
        return await action();
    } finally{
        for (const resourceKey of acquired){
            try {
                await locks.deleteOne({
                    _id: resourceKey,
                    lockId
                });
            } catch (error) {
                console.error("Failed to release booking resource lock:", resourceKey, error);
            }
        }
    }
}
function withBookingResourceLocks(db, schedule, action, extraKeys = []) {
    const resourceKeys = Array.from(new Set([
        ...extraKeys,
        ...schedule.flatMap((slot)=>slot.teamMemberIds.map((id)=>`member:${id}`)),
        ...schedule.flatMap((slot)=>slot.inventoryItems.map((item)=>`inventory:${item.inventoryId}`))
    ])).sort();
    return withResourceLocks(db, resourceKeys, action);
}
function withInventoryResourceLock(db, inventoryId, action) {
    return withResourceLocks(db, [
        `inventory:${inventoryId}`
    ], action);
}
async function assertBookingResourcesAvailable(db, schedule, excludeBookingId) {
    const inventoryIds = Array.from(new Set(schedule.flatMap((slot)=>slot.inventoryItems.map((item)=>item.inventoryId))));
    const memberIds = Array.from(new Set(schedule.flatMap((slot)=>slot.teamMemberIds)));
    const resourceQueries = [];
    if (inventoryIds.length) {
        resourceQueries.push({
            "schedule.inventoryItems.inventoryId": {
                $in: inventoryIds
            }
        });
    }
    if (memberIds.length) {
        resourceQueries.push({
            "schedule.teamMemberIds": {
                $in: memberIds
            }
        });
    }
    const bookingQuery = {
        status: {
            $nin: [
                "cancelled",
                "CANCELLED",
                "completed",
                "COMPLETED"
            ]
        }
    };
    if (excludeBookingId) bookingQuery._id = {
        $ne: excludeBookingId
    };
    if (resourceQueries.length) bookingQuery.$or = resourceQueries;
    const existingBookings = resourceQueries.length ? await db.collection("bookings").find(bookingQuery).project({
        schedule: 1
    }).toArray() : [];
    const inventory = await db.collection("inventory").find({
        _id: {
            $in: inventoryIds.map((id)=>new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id))
        }
    }).project({
        itemName: 1,
        quantityAvailable: 1
    }).toArray();
    const inventoryById = new Map(inventory.map((item)=>[
            String(item._id),
            item
        ]));
    const members = await db.collection("users").find({
        _id: {
            $in: memberIds.map((id)=>new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id))
        },
        jobRole: {
            $exists: true,
            $ne: ""
        }
    }).project({
        name: 1
    }).toArray();
    const memberNames = new Map(members.map((member)=>[
            String(member._id),
            String(member.name || "Team member")
        ]));
    for(let slotIndex = 0; slotIndex < schedule.length; slotIndex += 1){
        const slot = schedule[slotIndex];
        for (const memberId of slot.teamMemberIds){
            const overlapsExisting = existingBookings.some((booking)=>(Array.isArray(booking.schedule) ? booking.schedule : []).some((existingSlot)=>existingSlot.teamMemberIds?.includes(memberId) && scheduleSlotsOverlap(slot, existingSlot)));
            const overlapsWithinBooking = schedule.some((otherSlot, otherIndex)=>otherIndex !== slotIndex && otherSlot.teamMemberIds.includes(memberId) && scheduleSlotsOverlap(slot, otherSlot));
            if (overlapsExisting || overlapsWithinBooking) {
                throw new BookingConflictError(`${memberNames.get(memberId) || "A team member"} is already assigned during this time.`);
            }
        }
        for (const selection of slot.inventoryItems){
            const item = inventoryById.get(selection.inventoryId);
            if (!item) {
                throw new BookingValidationError("Selected inventory item was not found.");
            }
            const overlappingRequested = schedule.reduce((sum, otherSlot)=>{
                if (!scheduleSlotsOverlap(slot, otherSlot)) return sum;
                const selected = otherSlot.inventoryItems.find((candidate)=>candidate.inventoryId === selection.inventoryId);
                return sum + Number(selected?.quantity || 0);
            }, 0);
            const alreadyReserved = existingBookings.reduce((sum, booking)=>{
                const overlapping = (Array.isArray(booking.schedule) ? booking.schedule : []).filter((existingSlot)=>scheduleSlotsOverlap(slot, existingSlot)).reduce((slotSum, existingSlot)=>{
                    const selected = existingSlot.inventoryItems?.find((candidate)=>candidate.inventoryId === selection.inventoryId);
                    return slotSum + Number(selected?.quantity || 0);
                }, 0);
                return sum + overlapping;
            }, 0);
            const available = Number(item.quantityAvailable || 0);
            if (alreadyReserved + overlappingRequested > available) {
                throw new BookingConflictError(`${item.itemName || "Selected equipment"} does not have enough quantity for this time.`);
            }
        }
    }
}
async function getMaxReservedInventoryQuantity(db, inventoryId) {
    const bookings = await db.collection("bookings").find({
        status: {
            $nin: [
                "cancelled",
                "CANCELLED",
                "completed",
                "COMPLETED"
            ]
        },
        "schedule.inventoryItems.inventoryId": inventoryId
    }).project({
        schedule: 1
    }).toArray();
    const eventsByDate = new Map();
    for (const booking of bookings){
        for (const slot of Array.isArray(booking.schedule) ? booking.schedule : []){
            const selection = slot.inventoryItems?.find((item)=>item.inventoryId === inventoryId);
            if (!selection || Number(selection.quantity) <= 0) continue;
            const [start, end] = slotMinutes(slot);
            const events = eventsByDate.get(slot.date) || [];
            events.push({
                minute: start,
                delta: Number(selection.quantity)
            });
            events.push({
                minute: end,
                delta: -Number(selection.quantity)
            });
            eventsByDate.set(slot.date, events);
        }
    }
    let maximum = 0;
    for (const events of eventsByDate.values()){
        events.sort((a, b)=>a.minute - b.minute || a.delta - b.delta);
        let active = 0;
        for (const event of events){
            active += event.delta;
            maximum = Math.max(maximum, active);
        }
    }
    return maximum;
}
class BookingConflictError extends Error {
    status = 409;
}
class BookingValidationError extends Error {
    status = 400;
}
async function ensureBookingIndexes(db) {
    await Promise.all([
        db.collection("bookings").createIndex({
            bookingNo: 1
        }, {
            unique: true,
            partialFilterExpression: {
                bookingNo: {
                    $type: "string"
                }
            },
            name: "booking_number_unique"
        }),
        db.collection("invoices").createIndex({
            sourceBookingId: 1
        }, {
            unique: true,
            partialFilterExpression: {
                sourceBookingId: {
                    $type: "string"
                }
            },
            name: "invoice_source_booking_unique"
        })
    ]);
}
async function createDraftInvoiceForBooking(db, booking) {
    await ensureBookingIndexes(db);
    const invoices = db.collection("invoices");
    const sourceBookingId = String(booking._id);
    const existing = await invoices.findOne({
        sourceBookingId
    });
    if (existing) {
        if ([
            "DRAFT",
            "draft"
        ].includes(String(existing.status || ""))) {
            await invoices.updateOne({
                _id: existing._id
            }, {
                $set: {
                    balance: Number(booking.totalAmount),
                    bookingId: sourceBookingId,
                    projectId: booking.projectId || null
                }
            });
            return await invoices.findOne({
                _id: existing._id
            }) || existing;
        }
        return existing;
    }
    const invoiceItems = booking.items.map((item)=>({
            description: item.description || item.name,
            hsnCode: item.hsnCode || "998314",
            quantity: Number(item.quantity),
            price: Number(item.rate),
            unit: "Nos",
            discount: 0,
            amount: Number(item.amount)
        }));
    const created = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createInvoice"]({
        sourceBookingId,
        bookingId: sourceBookingId,
        bookingNo: booking.bookingNo,
        projectId: booking.projectId || null,
        clientId: booking.clientId,
        clientName: booking.clientName,
        clientAddress: booking.clientAddress || "",
        clientCity: booking.clientCity || "",
        clientState: booking.clientState || "",
        clientPin: booking.clientPin || "",
        clientGst: booking.clientGst || "",
        title: booking.title,
        lineItems: invoiceItems,
        amount: Number(booking.subtotal),
        discount: Number(booking.discount),
        tax: Number(booking.tax),
        applyGst: Number(booking.gstRate) > 0,
        gstPercent: Number(booking.gstRate),
        status: "DRAFT",
        dueDate: booking.dueDate || "",
        createdAt: new Date(booking.createdAt || Date.now()),
        inventoryItems: []
    });
    await invoices.updateOne({
        _id: created._id
    }, {
        $set: {
            balance: Number(booking.totalAmount),
            bookingId: sourceBookingId,
            sourceBookingId,
            projectId: booking.projectId || null
        }
    });
    return await invoices.findOne({
        _id: created._id
    });
}
}),
"[project]/src/lib/booking-expenses.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "assertPaidCostsKept",
    ()=>assertPaidCostsKept,
    "costsSchema",
    ()=>costsSchema,
    "syncBookingExpenses",
    ()=>syncBookingExpenses,
    "withIds",
    ()=>withIds
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__ = __turbopack_context__.i("[project]/node_modules/zod/v3/external.js [app-route] (ecmascript) <export * as z>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/booking-workflow.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/services.ts [app-route] (ecmascript)");
;
;
;
;
const costsSchema = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].array(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].object({
    id: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().regex(/^[a-f\d]{24}$/i).optional(),
    kind: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].enum([
        "rent",
        "person",
        "other"
    ]).default("other"),
    label: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().min(1).max(120),
    /** Who the thing is rented from. */ vendor: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().max(120).default(""),
    phone: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().max(20).default(""),
    amount: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].coerce.number().finite().nonnegative().max(100000000)
})).max(30);
function withIds(costs) {
    const seen = new Set();
    return costs.map((c)=>{
        const id = c.id && !seen.has(c.id) ? c.id : new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"]().toHexString();
        seen.add(id);
        return {
            ...c,
            id
        };
    });
}
const toExpense = (c)=>c.kind !== "other" && c.amount > 0;
const paid = (e)=>!e.status || e.status === "paid";
const linked = (db, bookingId)=>db.collection("expenses").find({
        sourceBookingId: String(bookingId)
    }).toArray();
async function assertPaidCostsKept(db, booking, next) {
    const done = new Set((await linked(db, booking._id)).filter(paid).map((e)=>e.sourceCostId));
    for (const old of booking.costs || []){
        if (!old.id || !done.has(old.id)) continue;
        const now = next.find((c)=>c.id === old.id);
        if (!now || now.kind !== old.kind || now.label !== old.label || now.amount !== old.amount) throw new __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["BookingConflictError"](`"${old.label}" is already marked paid in Expenses, so it cannot be changed here. Change it in Expenses first.`);
    }
}
async function syncBookingExpenses(db, booking, by) {
    const wanted = booking.status === "cancelled" ? [] : (booking.costs || []).filter(toExpense);
    const existing = await linked(db, booking._id);
    const byCost = new Map(existing.map((e)=>[
            String(e.sourceCostId),
            e
        ]));
    const now = new Date();
    const date = (booking.schedule || []).map((s)=>String(s.date)).sort()[0] || now.toISOString().slice(0, 10);
    for (const c of wanted){
        const old = byCost.get(c.id);
        if (old && paid(old)) continue;
        const doc = {
            title: c.kind === "rent" ? `Rent: ${c.label} (${booking.title})` : `${c.label}, for shoot (${booking.title})`,
            category: c.kind === "rent" ? "equipment" : "freelancer",
            vendor: c.kind === "rent" ? c.vendor : c.label,
            amount: c.amount,
            note: [
                `Shoot of ${booking.clientName}`,
                c.phone && `Phone ${c.phone}`
            ].filter(Boolean).join(". "),
            updatedAt: now
        };
        if (old) await db.collection("expenses").updateOne({
            _id: old._id
        }, {
            $set: doc
        });
        else await db.collection("expenses").insertOne({
            ...doc,
            date,
            status: "pending",
            paymentMethod: "",
            reference: "",
            sourceBookingId: String(booking._id),
            sourceCostId: c.id,
            createdAt: now,
            ...by
        });
    }
    const keep = new Set(wanted.map((c)=>c.id));
    for (const e of existing)if (!keep.has(e.sourceCostId) && e.status === "pending") await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["softDeleteById"]("expenses", String(e._id));
}
}),
"[project]/src/lib/created-by.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "creator",
    ()=>creator
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/services.ts [app-route] (ecmascript)");
;
async function creator(auth) {
    const id = String(auth.decoded?.id || "");
    const user = id ? await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findById"]("users", id).catch(()=>null) : null;
    return {
        createdBy: id,
        createdByName: String(user?.name || user?.email || "")
    };
}
}),
"[project]/src/lib/plan-usage.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** How much of a social plan is used, month by month. Pure: shared by the server, the bookings page and the client's page. */ __turbopack_context__.s([
    "addMonths",
    ()=>addMonths,
    "monthOf",
    ()=>monthOf,
    "monthlyError",
    ()=>monthlyError,
    "planMonths",
    ()=>planMonths,
    "planRoomError",
    ()=>planRoomError,
    "shootDays",
    ()=>shootDays,
    "suggestMonthly",
    ()=>suggestMonthly
]);
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const whole = (n, min, max)=>Number.isInteger(n) && Number(n) >= min && Number(n) <= max;
function monthlyError(m) {
    if (!m || !whole(m.shoots, 0, 31) || !whole(m.reels, 0, 500)) return "Write the shoots and reels per month as whole numbers";
    if (!whole(m.months, 1, 36)) return "The plan can run for 1 to 36 months";
    if (typeof m.start !== "string" || !DAY.test(m.start) || addMonths(m.start, 0) !== m.start) return "Choose the plan's start date";
    return "";
}
function addMonths(date, n) {
    const [y, m, d] = date.split("-").map(Number);
    const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
}
const shootDays = (schedule)=>[
        ...new Set((schedule || []).map((s)=>String(s.date)))
    ].sort();
function planMonths(monthly, planBookings) {
    const counted = planBookings.filter((b)=>b.planUse === "included" && b.status !== "cancelled").map((b)=>({
            days: shootDays(b.schedule),
            reels: Number(b.reelsDone || 0)
        }));
    return Array.from({
        length: monthly.months
    }, (_, i)=>{
        const from = addMonths(monthly.start, i);
        const to = addMonths(monthly.start, i + 1);
        const inside = (d)=>!!d && d >= from && d < to;
        const days = [
            ...new Set(counted.flatMap((b)=>b.days.filter(inside)))
        ];
        return {
            from,
            to,
            days,
            shootsUsed: days.length,
            // reels belong to the month the shoot began in
            reelsDone: counted.reduce((n, b)=>n + (inside(b.days[0]) ? b.reels : 0), 0)
        };
    });
}
const monthOf = (months, date)=>months.find((m)=>date >= m.from && date < m.to);
function planRoomError(monthly, months, days) {
    if (days.some((d)=>!monthOf(months, d))) return "One of the dates is outside the plan period. Book it as an extra shoot.";
    const full = months.find((m)=>{
        const fresh = days.filter((d)=>d >= m.from && d < m.to && !m.days.includes(d)).length;
        return fresh > 0 && m.shootsUsed + fresh > monthly.shoots;
    });
    return full ? `The plan has ${monthly.shoots} shoot day(s) a month and ${full.shootsUsed} are already booked. Book this as an extra shoot.` : "";
}
function suggestMonthly(deliverables = []) {
    const qty = (match)=>parseInt(deliverables.find((d)=>match(String(d.item)))?.qty || "", 10) || 0;
    return {
        shoots: qty((i)=>/shoot/i.test(i) && !/reel/i.test(i)),
        reels: qty((i)=>/reel/i.test(i))
    };
}
}),
"[project]/src/lib/plan-shoots.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "planRows",
    ()=>planRows
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$plan$2d$usage$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/plan-usage.ts [app-route] (ecmascript)");
;
;
async function planRows(db, clientId) {
    const plans = await db.collection("social_plans").find({
        status: "APPROVED",
        ...clientId && {
            clientId
        }
    }).sort({
        createdAt: -1
    }).toArray();
    if (!plans.length) return [];
    const clientIds = [
        ...new Set(plans.map((p)=>String(p.clientId)))
    ].filter((id)=>__TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(id));
    const [bookings, clients] = await Promise.all([
        db.collection("bookings").find({
            planId: {
                $in: plans.map((p)=>String(p._id))
            }
        }).project({
            planId: 1,
            planUse: 1,
            status: 1,
            "schedule.date": 1,
            reelsDone: 1
        }).toArray(),
        db.collection("clients").find({
            _id: {
                $in: clientIds.map((id)=>new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id))
            }
        }).project({
            name: 1,
            businessName: 1
        }).toArray()
    ]);
    const names = new Map(clients.map((c)=>[
            String(c._id),
            String(c.businessName || c.name || "Client")
        ]));
    return plans.map((p)=>({
            planId: String(p._id),
            code: String(p.planId || ""),
            title: String(p.title || ""),
            clientId: String(p.clientId),
            clientName: names.get(String(p.clientId)) || "Client",
            monthly: p.monthly || null,
            suggested: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$plan$2d$usage$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["suggestMonthly"])(p.deliverables),
            months: p.monthly ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$plan$2d$usage$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["planMonths"])(p.monthly, bookings.filter((b)=>b.planId === String(p._id))) : []
        }));
}
}),
"[project]/src/lib/audit.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "writeAuditLog",
    ()=>writeAuditLog
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/logger.ts [app-route] (ecmascript)");
;
;
async function writeAuditLog(input) {
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
    await db.collection("audit_logs").insertOne({
        actorId: input.actorId || null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        before: input.before ?? null,
        after: input.after ?? null,
        ip: input.ip || null,
        at: new Date()
    });
    __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logger"].info("audit", input.action, {
        userId: input.actorId,
        meta: {
            entityType: input.entityType,
            entityId: input.entityId,
            ip: input.ip || null
        }
    });
}
}),
"[project]/src/app/api/bookings/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__ = __turbopack_context__.i("[project]/node_modules/zod/v3/external.js [app-route] (ecmascript) <export * as z>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/require-auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$expenses$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/booking-expenses.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$created$2d$by$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/created-by.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$plan$2d$shoots$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/plan-shoots.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$plan$2d$usage$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/plan-usage.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$audit$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/audit.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/booking-workflow.ts [app-route] (ecmascript)");
;
;
;
;
;
;
;
;
;
;
;
const inventorySelectionSchema = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].object({
    inventoryId: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().regex(/^[a-f\d]{24}$/i),
    quantity: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].coerce.number().int().min(1).max(100)
});
const isValidDate = (value)=>{
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};
const scheduleSchema = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].object({
    date: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(isValidDate),
    startTime: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].literal("")),
    endTime: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].literal("")),
    functionName: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().max(120).default(""),
    venueName: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().max(160).default(""),
    venueAddress: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().max(500).default(""),
    teamMemberIds: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].array(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().regex(/^[a-f\d]{24}$/i)).max(30),
    inventoryItems: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].array(inventorySelectionSchema).max(30)
}).superRefine((slot, context)=>{
    if (Boolean(slot.startTime) !== Boolean(slot.endTime)) {
        context.addIssue({
            code: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].ZodIssueCode.custom,
            message: "Add both a start and end time, or leave both blank.",
            path: [
                "endTime"
            ]
        });
    }
    if (slot.startTime && slot.endTime && slot.endTime <= slot.startTime) {
        context.addIssue({
            code: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].ZodIssueCode.custom,
            message: "End time must be after start time.",
            path: [
                "endTime"
            ]
        });
    }
    if (new Set(slot.teamMemberIds).size !== slot.teamMemberIds.length) {
        context.addIssue({
            code: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].ZodIssueCode.custom,
            message: "A team member can only be selected once per slot.",
            path: [
                "teamMemberIds"
            ]
        });
    }
    const inventoryIds = slot.inventoryItems.map((item)=>item.inventoryId);
    if (new Set(inventoryIds).size !== inventoryIds.length) {
        context.addIssue({
            code: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].ZodIssueCode.custom,
            message: "An inventory item can only be selected once per slot.",
            path: [
                "inventoryItems"
            ]
        });
    }
});
const createBookingSchema = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].object({
    clientId: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().regex(/^[a-f\d]{24}$/i),
    projectId: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
    title: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().min(2).max(160),
    dueDate: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(isValidDate).or(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].literal("")).optional(),
    schedule: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].array(scheduleSchema).min(1).max(20),
    items: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].array(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].object({
        name: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().min(1).max(160),
        description: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().max(500).default(""),
        hsnCode: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().max(20).default(""),
        quantity: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].coerce.number().finite().positive().max(10000),
        rate: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].coerce.number().finite().nonnegative().max(100000000)
    })).min(1).max(30),
    discount: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].coerce.number().finite().nonnegative().max(100000000).default(0),
    gstRate: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].coerce.number().finite().min(0).max(100).default(0),
    notes: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().max(2000).default(""),
    isDemo: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].boolean().default(false),
    costs: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$expenses$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["costsSchema"].default([]),
    shootType: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].enum([
        "social",
        "event"
    ]).default("social"),
    eventType: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().trim().max(80).default(""),
    /** "included": uses up a shoot of this social plan, no invoice. "extra": on top of the plan, invoiced as usual. */ planId: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
    planUse: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].enum([
        "included",
        "extra"
    ]).default("included")
});
const roundMoney = (value)=>Math.round((value + Number.EPSILON) * 100) / 100;
async function GET(request) {
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireRole"])(request, [
        "admin"
    ]);
    if (auth.error) return auth.error;
    try {
        const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
        const bookings = await db.collection("bookings").find({}).sort({
            createdAt: -1
        }).limit(500).toArray();
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(bookings, {
            headers: {
                "Cache-Control": "private, no-store"
            }
        });
    } catch (error) {
        console.error("GET /api/bookings failed:", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Failed to load bookings"
        }, {
            status: 500
        });
    }
}
async function POST(request) {
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireRole"])(request, [
        "admin"
    ]);
    if (auth.error) return auth.error;
    try {
        let body;
        try {
            body = await request.json();
        } catch  {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Request body must be valid JSON"
            }, {
                status: 400
            });
        }
        const parsed = createBookingSchema.safeParse(body);
        if (!parsed.success) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Invalid booking details",
                details: parsed.error.flatten()
            }, {
                status: 400
            });
        }
        const input = parsed.data;
        const schedule = input.schedule.map((slot)=>({
                ...slot,
                teamMemberIds: Array.from(new Set(slot.teamMemberIds)),
                inventoryItems: slot.inventoryItems.map((selection)=>({
                        ...selection,
                        inventoryId: selection.inventoryId.toLowerCase()
                    }))
            }));
        const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
        const clients = db.collection("clients");
        const client = await clients.findOne({
            _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](input.clientId)
        });
        if (!client) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Selected client was not found"
            }, {
                status: 404
            });
        }
        let project = null;
        if (input.projectId) {
            project = await db.collection("projects").findOne({
                _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](input.projectId)
            });
            if (!project) {
                return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                    error: "Selected project was not found"
                }, {
                    status: 404
                });
            }
            if (String(project.clientId ?? project.client ?? "") !== input.clientId) {
                return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                    error: "The selected project does not belong to this client"
                }, {
                    status: 400
                });
            }
        }
        const allMemberIds = Array.from(new Set(schedule.flatMap((slot)=>slot.teamMemberIds)));
        const allInventoryIds = Array.from(new Set(schedule.flatMap((slot)=>slot.inventoryItems.map((item)=>item.inventoryId))));
        const [teamMembers, inventoryItems] = await Promise.all([
            db.collection("users").find({
                _id: {
                    $in: allMemberIds.map((id)=>new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id))
                },
                jobRole: {
                    $exists: true,
                    $ne: ""
                }
            }).project({
                name: 1,
                jobRole: 1
            }).toArray(),
            db.collection("inventory").find({
                _id: {
                    $in: allInventoryIds.map((id)=>new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id))
                }
            }).project({
                itemName: 1,
                category: 1,
                quantityAvailable: 1,
                unit: 1
            }).toArray()
        ]);
        if (teamMembers.length !== allMemberIds.length) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "One or more selected team members are unavailable"
            }, {
                status: 400
            });
        }
        const memberById = new Map(teamMembers.map((member)=>[
                String(member._id),
                member
            ]));
        const inventoryById = new Map(inventoryItems.map((item)=>[
                String(item._id),
                item
            ]));
        const included = !!input.planId && input.planUse === "included";
        // checked again under the lock below, so two people can't both take the last shoot
        const checkPlan = async ()=>{
            if (!input.planId) return;
            const plan = (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$plan$2d$shoots$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["planRows"])(db, input.clientId)).find((p)=>p.planId === input.planId.toLowerCase());
            if (!plan?.monthly || input.shootType !== "social" || input.isDemo) throw new __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["BookingValidationError"]("This booking cannot be put on that plan. Refresh the page and try again.");
            const problem = included && (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$plan$2d$usage$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["planRoomError"])(plan.monthly, plan.months, (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$plan$2d$usage$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["shootDays"])(schedule));
            if (problem) throw new __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["BookingConflictError"](problem);
        };
        await checkPlan();
        const bookingItems = input.items.map((item)=>({
                ...item,
                ...included && {
                    rate: 0
                },
                amount: included ? 0 : roundMoney(item.quantity * item.rate)
            }));
        const subtotal = roundMoney(bookingItems.reduce((sum, item)=>sum + item.amount, 0));
        if (!included && input.discount > subtotal) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Discount cannot be greater than the service subtotal"
            }, {
                status: 400
            });
        }
        const discount = included ? 0 : input.discount;
        const taxable = roundMoney(subtotal - discount);
        const tax = roundMoney(taxable * (input.gstRate / 100));
        const totalAmount = roundMoney(taxable + tax);
        // a free demo has nothing to bill, and a plan shoot is paid by the monthly fee
        const needsInvoice = !included && !(input.isDemo && totalAmount === 0);
        const bookingId = new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"]();
        const createdAt = new Date();
        const booking = {
            _id: bookingId,
            bookingNo: `BK-${createdAt.getFullYear()}-${bookingId.toHexString().toUpperCase()}`,
            clientId: input.clientId,
            clientName: String(client.name || "Client"),
            clientAddress: String(client.address || ""),
            clientCity: String(client.city || ""),
            clientState: String(client.state || ""),
            clientPin: String(client.pin || ""),
            clientGst: String(client.gst || client.gstin || client.gstNumber || ""),
            projectId: input.projectId || null,
            projectTitle: project ? String(project.title || "") : "",
            title: input.title,
            dueDate: input.dueDate || "",
            schedule: schedule.map((slot)=>({
                    ...slot,
                    teamMembers: slot.teamMemberIds.map((memberId)=>{
                        const member = memberById.get(memberId);
                        return {
                            memberId,
                            name: String(member?.name || "Team member"),
                            jobRole: String(member?.jobRole || "")
                        };
                    }),
                    inventoryItems: slot.inventoryItems.map((selection)=>{
                        const item = inventoryById.get(selection.inventoryId);
                        if (!item) throw new __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["BookingValidationError"]("Selected inventory item was not found.");
                        if (selection.quantity > Number(item.quantityAvailable || 0)) {
                            throw new __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["BookingConflictError"](`${item.itemName || "Selected equipment"} does not have enough quantity.`);
                        }
                        return {
                            ...selection,
                            itemName: String(item.itemName || "Inventory item"),
                            category: String(item.category || ""),
                            unit: String(item.unit || "pcs")
                        };
                    })
                })),
            items: bookingItems,
            subtotal,
            discount,
            gstRate: input.gstRate,
            tax,
            totalAmount,
            status: "pending",
            invoiceId: null,
            invoiceNo: null,
            invoiceStatus: needsInvoice ? "pending" : "not_needed",
            isDemo: input.isDemo,
            shootType: input.shootType,
            eventType: input.shootType === "event" ? input.eventType : "",
            ...input.isDemo && {
                demoOutcome: "waiting"
            },
            ...input.planId && {
                planId: input.planId.toLowerCase(),
                planUse: input.planUse
            },
            costs: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$expenses$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withIds"])(input.costs),
            notes: input.notes,
            createdBy: String(auth.decoded.id),
            createdAt,
            updatedAt: createdAt
        };
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ensureBookingIndexes"])(db);
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withBookingResourceLocks"])(db, schedule, async ()=>{
            await checkPlan();
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["assertBookingResourcesAvailable"])(db, schedule);
            await db.collection("bookings").insertOne(booking);
        }, included ? [
            `plan:${booking.planId}`
        ] : []);
        // the booking is saved: a failure here is reported, and saving its costs again repairs it
        const expensesSaved = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$created$2d$by$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["creator"])(auth).then((by)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$expenses$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["syncBookingExpenses"])(db, booking, by)).then(()=>true, (e)=>(console.error("Booking expenses not saved:", bookingId, e), false));
        if (!needsInvoice) {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$audit$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["writeAuditLog"])({
                actorId: String(auth.decoded.id),
                action: "create",
                entityType: "booking",
                entityId: String(bookingId),
                after: booking
            }).catch((e)=>console.error("Failed to audit booking creation:", e));
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                ...booking,
                expensesSaved
            }, {
                status: 201
            });
        }
        try {
            const invoice = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createDraftInvoiceForBooking"])(db, booking);
            if (!invoice) throw new Error("Invoice creation returned no invoice");
            await db.collection("bookings").updateOne({
                _id: bookingId
            }, {
                $set: {
                    invoiceId: String(invoice._id),
                    invoiceNo: String(invoice.invoiceNo || invoice.id || ""),
                    invoiceStatus: "created",
                    updatedAt: new Date()
                }
            });
            try {
                await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$audit$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["writeAuditLog"])({
                    actorId: String(auth.decoded.id),
                    action: "create",
                    entityType: "booking",
                    entityId: String(bookingId),
                    after: {
                        ...booking,
                        invoiceId: String(invoice._id)
                    }
                });
            } catch (auditError) {
                console.error("Failed to audit booking creation:", auditError);
            }
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                ...booking,
                invoiceId: String(invoice._id),
                invoiceNo: invoice.invoiceNo,
                invoiceStatus: "created",
                expensesSaved
            }, {
                status: 201
            });
        } catch (error) {
            if (error?.code === 11000) {
                const existingInvoice = await db.collection("invoices").findOne({
                    sourceBookingId: String(bookingId)
                });
                if (existingInvoice) {
                    await db.collection("bookings").updateOne({
                        _id: bookingId
                    }, {
                        $set: {
                            invoiceId: String(existingInvoice._id),
                            invoiceNo: String(existingInvoice.invoiceNo || existingInvoice.id || ""),
                            invoiceStatus: "created",
                            invoiceError: null,
                            updatedAt: new Date()
                        }
                    });
                    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                        ...booking,
                        invoiceId: String(existingInvoice._id),
                        invoiceNo: existingInvoice.invoiceNo,
                        invoiceStatus: "created"
                    }, {
                        status: 201
                    });
                }
            }
            console.error("Draft invoice generation failed for booking:", bookingId, error);
            await db.collection("bookings").updateOne({
                _id: bookingId
            }, {
                $set: {
                    invoiceStatus: "failed",
                    invoiceError: "Draft invoice generation failed; retry is available.",
                    updatedAt: new Date()
                }
            });
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Booking was saved, but its draft invoice could not be generated.",
                bookingId: String(bookingId),
                invoiceRetryAvailable: true,
                expensesSaved
            }, {
                status: 503
            });
        }
    } catch (error) {
        if (error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["BookingConflictError"] || error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$booking$2d$workflow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["BookingValidationError"]) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: error.message
            }, {
                status: error.status
            });
        }
        console.error("POST /api/bookings failed:", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Failed to create booking"
        }, {
            status: 500
        });
    }
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__1a34b399._.js.map