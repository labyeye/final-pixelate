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
"[project]/src/lib/journey-helpers.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createOnboardingJourneyEvent",
    ()=>createOnboardingJourneyEvent,
    "createProjectJourneyEvent",
    ()=>createProjectJourneyEvent,
    "createQuotationJourneyEvent",
    ()=>createQuotationJourneyEvent,
    "parseJourneyOccurredAt",
    ()=>parseJourneyOccurredAt
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
;
function parseJourneyOccurredAt(value, fallback = new Date()) {
    if (!value) return fallback;
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? fallback : value;
    }
    const raw = String(value).trim();
    if (!raw) return fallback;
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        const localDate = new Date(`${raw}T00:00:00`);
        return Number.isNaN(localDate.getTime()) ? fallback : localDate;
    }
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}
async function createQuotationJourneyEvent(db, quotationId, quotationDoc) {
    const rawClientId = quotationDoc.clientId;
    let clientDoc = null;
    try {
        clientDoc = await db.collection("clients").findOne({
            _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](String(rawClientId))
        });
    } catch  {
        clientDoc = await db.collection("clients").findOne({
            _id: rawClientId
        });
    }
    const clientName = clientDoc?.name ?? clientDoc?.businessName ?? "";
    const clientId = String(rawClientId);
    const statusMap = {
        SENT: "Sent",
        APPROVED: "Approved",
        REJECTED: "Rejected",
        CONVERTED: "Completed",
        PENDING: "Pending"
    };
    const journeyStatus = statusMap[quotationDoc.status] ?? "Pending";
    const services = quotationDoc.services ?? [];
    const timeline = quotationDoc.timeline ?? [];
    const modules = quotationDoc.modules ?? [];
    const scope = quotationDoc.scope ?? [];
    const deliverables = quotationDoc.deliverables ?? [];
    const grandTotal = services.reduce((sum, s)=>sum + (Number(s.price) || 0) * (Number(s.qty) || 1), 0);
    const parts = [];
    parts.push(`📄 Quote ID: ${quotationDoc.quoteId}`);
    if (quotationDoc.subtitle) parts.push(`📝 ${quotationDoc.subtitle}`);
    if (quotationDoc.objective) parts.push(`🎯 Objective: ${quotationDoc.objective}`);
    if (quotationDoc.purpose) parts.push(`💡 Purpose: ${quotationDoc.purpose}`);
    if (scope.length > 0) parts.push(`🔧 Scope of Work:\n${scope.map((s)=>`  • ${s}`).join("\n")}`);
    if (services.length > 0) {
        const lines = services.map((s)=>`${s.serviceName} × ${s.qty ?? 1}` + (s.price ? ` @ ₹${Number(s.price).toLocaleString("en-IN")}` : ""));
        parts.push(`💼 Services:\n${lines.map((l)=>`  • ${l}`).join("\n")}`);
        parts.push(`💰 Grand Total: ₹${grandTotal.toLocaleString("en-IN")}`);
    }
    if (timeline.length > 0) {
        const lines = timeline.map((t)=>`${t.phase} – ${t.duration}`);
        parts.push(`🗓 Timeline:\n${lines.map((l)=>`  • ${l}`).join("\n")}`);
    }
    if (modules.length > 0) {
        const lines = modules.map((m)=>`${m.moduleName}${m.description ? ` (${m.description})` : ""}`);
        parts.push(`🧩 Modules:\n${lines.map((l)=>`  • ${l}`).join("\n")}`);
    }
    if (deliverables.length > 0) parts.push(`📦 Deliverables:\n${deliverables.map((d)=>`  • ${d}`).join("\n")}`);
    if (quotationDoc.paymentTerms) parts.push(`💳 Payment Terms: ${quotationDoc.paymentTerms}`);
    if (quotationDoc.notes) parts.push(`📌 Notes: ${quotationDoc.notes}`);
    await db.collection("journey_events").insertOne({
        clientId,
        clientName,
        projectId: null,
        projectName: quotationDoc.title ?? null,
        type: "quotation",
        title: `Quotation Sent – ${quotationDoc.title || quotationDoc.quoteId}`,
        description: parts.join("\n\n"),
        performedBy: "System",
        status: journeyStatus,
        fileUrl: null,
        linkUrl: `/quotations/${quotationId}/view`,
        occurredAt: new Date(),
        metadata: {
            quotationId,
            quoteId: quotationDoc.quoteId,
            grandTotal,
            servicesCount: services.length,
            modulesCount: modules.length,
            scopeCount: scope.length,
            timelinePhases: timeline.length,
            quotationStatus: quotationDoc.status
        },
        createdAt: new Date()
    });
}
async function createOnboardingJourneyEvent(db, onboardingId, onboardingDoc) {
    const rawClientId = onboardingDoc.clientId;
    if (!rawClientId) {
        return;
    }
    let clientDoc = null;
    try {
        clientDoc = await db.collection("clients").findOne({
            _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](String(rawClientId))
        });
    } catch  {
        clientDoc = await db.collection("clients").findOne({
            _id: rawClientId
        });
    }
    const clientName = onboardingDoc.clientName ?? onboardingDoc.company ?? clientDoc?.name ?? clientDoc?.businessName ?? "";
    const projectTitle = onboardingDoc.projectTitle ?? onboardingDoc.projectType ?? onboardingDoc.productType ?? null;
    const descriptionParts = [];
    if (onboardingDoc.projectType) {
        descriptionParts.push(`🧩 Project Type: ${onboardingDoc.projectType}`);
    }
    if (onboardingDoc.productType) {
        descriptionParts.push(`🛠 Product Type: ${onboardingDoc.productType}`);
    }
    if (onboardingDoc.budget) {
        descriptionParts.push(`💰 Budget: ${onboardingDoc.budget}`);
    }
    if (onboardingDoc.startDate) {
        descriptionParts.push(`🚀 Start Date: ${onboardingDoc.startDate}`);
    }
    if (onboardingDoc.deadline) {
        descriptionParts.push(`📅 Deadline: ${onboardingDoc.deadline}`);
    }
    if (onboardingDoc.brief) {
        descriptionParts.push(`📝 Brief: ${onboardingDoc.brief}`);
    }
    await db.collection("journey_events").insertOne({
        clientId: String(rawClientId),
        clientName,
        projectId: onboardingDoc.projectId ? String(onboardingDoc.projectId) : null,
        projectName: projectTitle,
        type: "onboarding",
        title: `Onboarding Completed${projectTitle ? ` – ${projectTitle}` : ""}`,
        description: descriptionParts.join("\n\n") || "Client onboarding record created.",
        performedBy: "System",
        status: "Completed",
        fileUrl: null,
        linkUrl: `/onboarding`,
        occurredAt: parseJourneyOccurredAt(onboardingDoc.date),
        metadata: {
            onboardingId,
            projectTitle: onboardingDoc.projectTitle ?? null,
            projectType: onboardingDoc.projectType ?? null,
            productType: onboardingDoc.productType ?? null
        },
        createdAt: new Date()
    });
}
async function createProjectJourneyEvent(db, projectId, projectDoc, mode = "created") {
    const rawClientId = projectDoc.clientId ?? projectDoc.client;
    if (!rawClientId) {
        return;
    }
    let clientDoc = null;
    try {
        clientDoc = await db.collection("clients").findOne({
            _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](String(rawClientId))
        });
    } catch  {
        clientDoc = await db.collection("clients").findOne({
            _id: rawClientId
        });
    }
    const clientName = projectDoc.clientName ?? clientDoc?.name ?? clientDoc?.businessName ?? "";
    const title = projectDoc.title ?? "Project Created";
    const services = Array.isArray(projectDoc.services) ? projectDoc.services : [];
    const serviceNames = services.map((s)=>s?.name).filter((name)=>typeof name === "string" && name.trim().length > 0);
    const descriptionParts = [
        `📁 Project: ${title}`
    ];
    if (projectDoc.amount != null) {
        descriptionParts.push(`💰 Amount: ₹${Number(projectDoc.amount || 0).toLocaleString("en-IN")}`);
    }
    if (projectDoc.deliveryDate) {
        descriptionParts.push(`📅 Delivery Date: ${projectDoc.deliveryDate}`);
    }
    if (serviceNames.length > 0) {
        descriptionParts.push(`🧩 Services: ${serviceNames.join(", ")}`);
    }
    await db.collection("journey_events").insertOne({
        clientId: String(rawClientId),
        clientName,
        projectId,
        projectName: title,
        type: "project_update",
        title: `${mode === "updated" ? "Project Updated" : "Project Created"} – ${title}`,
        description: descriptionParts.join("\n\n"),
        performedBy: "System",
        status: "Completed",
        fileUrl: null,
        linkUrl: `/projects`,
        occurredAt: parseJourneyOccurredAt(mode === "updated" ? projectDoc.updatedAt : projectDoc.createdAt),
        metadata: {
            projectId,
            eventMode: mode,
            amount: projectDoc.amount ?? null,
            servicesCount: services.length
        },
        createdAt: new Date()
    });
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
"[project]/src/lib/welcome-certificate.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "makeCertificate",
    ()=>makeCertificate
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/fs [external] (fs, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/path [external] (path, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/pdf-lib/es/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/pdf-lib/es/api/index.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/pdf-lib/es/api/colors.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$pdf$2d$lib$2f$fontkit$2f$dist$2f$fontkit$2e$es$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@pdf-lib/fontkit/dist/fontkit.es.js [app-route] (ecmascript)");
;
;
;
;
// Fills the blanks of src/assets/welcomecertificate.pdf (A4 landscape, 842x595 pt) with DM Sans text.
// Coordinates are pt measured from the page's top-left, read off the template's own text boxes.
const DIR = __TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__["default"].join(process.cwd(), "src", "assets");
const H = 595.28;
const INK = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.07, 0.07, 0.07);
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
    const doc = await __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PDFDocument"].load(__TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].readFileSync(__TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__["default"].join(DIR, "welcomecertificate.pdf")));
    doc.registerFontkit(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$pdf$2d$lib$2f$fontkit$2f$dist$2f$fontkit$2e$es$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"]);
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
"[project]/src/lib/wa-log.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "logWaSent",
    ()=>logWaSent,
    "renderTemplate",
    ()=>renderTemplate
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/mongodb.ts [app-route] (ecmascript)");
;
async function renderTemplate(templateName, params) {
    try {
        const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"])();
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
        const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"])();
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
"[project]/src/lib/welcome.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$nodemailer$2f$lib$2f$nodemailer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/nodemailer/lib/nodemailer.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$welcome$2d$certificate$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/welcome-certificate.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/wa-log.ts [app-route] (ecmascript)");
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
const appBase = ()=>(("TURBOPACK compile-time value", "https://backend.pixelatenest.com") || "").replace(/\/$/, "");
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
    await __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$nodemailer$2f$lib$2f$nodemailer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].createTransport({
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
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logWaSent"])({
        phone: to,
        messageId: j?.messages?.[0]?.id,
        contactName: name,
        templateName: tpl,
        attachment: file,
        message: await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["renderTemplate"])(tpl, [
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
        cert = Buffer.from(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$welcome$2d$certificate$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["makeCertificate"])({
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
"[externals]/fs/promises [external] (fs/promises, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("fs/promises", () => require("fs/promises"));

module.exports = mod;
}),
"[project]/src/lib/agreement-pdf.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AGREEMENT_PREFIX",
    ()=>AGREEMENT_PREFIX,
    "formatAgreementNo",
    ()=>formatAgreementNo,
    "generateAgreementPdf",
    ()=>generateAgreementPdf
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$fs$2f$promises__$5b$external$5d$__$28$fs$2f$promises$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/fs/promises [external] (fs/promises, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/path [external] (path, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/pdf-lib/es/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/pdf-lib/es/api/index.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/pdf-lib/es/api/colors.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$pdf$2d$lib$2f$fontkit$2f$dist$2f$fontkit$2e$es$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@pdf-lib/fontkit/dist/fontkit.es.js [app-route] (ecmascript)");
;
;
;
;
const AGREEMENT_PREFIX = "KTSLLP/AGREEMENT/";
// ---- Layout (A4 = 595.28 x 841.89 pt, origin bottom-left) ----
const PAGE_H = 841.89;
const MARGIN_X = 58;
const CONTENT_TOP = PAGE_H - 140; // below letterhead header (ends ~117pt from top)
const CONTENT_BOTTOM = 88; // above letterhead footer (starts ~65pt from bottom)
const BODY_SIZE = 11;
const LINE_H = 16;
const TITLE_SIZE = 16;
const INK = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.07, 0.07, 0.09);
const publicPath = (...p)=>__TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__["default"].join(process.cwd(), "public", ...p);
function formatAgreementNo(n) {
    return `${AGREEMENT_PREFIX}${String(n).padStart(4, "0")}`;
}
function wrap(text, font, size, maxW) {
    const out = [];
    for (const para of text.split("\n")){
        const words = para.split(/\s+/).filter(Boolean);
        if (!words.length) {
            out.push("");
            continue;
        }
        let line = "";
        for (const w of words){
            const t = line ? `${line} ${w}` : w;
            if (font.widthOfTextAtSize(t, size) <= maxW) line = t;
            else {
                if (line) out.push(line);
                line = w;
            }
        }
        out.push(line);
    }
    return out;
}
async function generateAgreementPdf(c) {
    const [letterheadBytes, regBytes, boldBytes, signBytes] = await Promise.all([
        __TURBOPACK__imported__module__$5b$externals$5d2f$fs$2f$promises__$5b$external$5d$__$28$fs$2f$promises$2c$__cjs$29$__["default"].readFile(publicPath("assets", "letterhead.pdf")),
        __TURBOPACK__imported__module__$5b$externals$5d2f$fs$2f$promises__$5b$external$5d$__$28$fs$2f$promises$2c$__cjs$29$__["default"].readFile(publicPath("fonts", "NotoSans-Regular.ttf")),
        __TURBOPACK__imported__module__$5b$externals$5d2f$fs$2f$promises__$5b$external$5d$__$28$fs$2f$promises$2c$__cjs$29$__["default"].readFile(publicPath("fonts", "NotoSans-Bold.ttf")),
        c.includeCompanySign !== false ? __TURBOPACK__imported__module__$5b$externals$5d2f$fs$2f$promises__$5b$external$5d$__$28$fs$2f$promises$2c$__cjs$29$__["default"].readFile(publicPath("assets", "images", "sign.png")).catch(()=>null) : Promise.resolve(null)
    ]);
    const doc = await __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PDFDocument"].create();
    doc.registerFontkit(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$pdf$2d$lib$2f$fontkit$2f$dist$2f$fontkit$2e$es$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"]);
    const font = await doc.embedFont(regBytes, {
        subset: true
    });
    const bold = await doc.embedFont(boldBytes, {
        subset: true
    });
    const sign = signBytes ? await doc.embedPng(signBytes) : null;
    const [letterhead] = await doc.embedPdf(letterheadBytes, [
        0
    ]);
    const { width: PAGE_W, height } = letterhead;
    let page;
    let y = 0;
    const textW = PAGE_W - MARGIN_X * 2;
    const newPage = ()=>{
        page = doc.addPage([
            PAGE_W,
            height
        ]);
        page.drawPage(letterhead, {
            x: 0,
            y: 0
        });
        y = CONTENT_TOP;
    };
    const ensure = (h)=>{
        if (y - h < CONTENT_BOTTOM) newPage();
    };
    const draw = (t, x, size = BODY_SIZE, f = font)=>page.drawText(t, {
            x,
            y,
            size,
            font: f,
            color: INK
        });
    for(let di = 0; di < c.documents.length; di++){
        const d = c.documents[di];
        newPage();
        // Agreement no. (left) and date (right) on the same row
        draw(`Ref: ${c.agreementNo}`, MARGIN_X, 9.5, bold);
        const dateTxt = `Date: ${c.date}`;
        draw(dateTxt, PAGE_W - MARGIN_X - font.widthOfTextAtSize(dateTxt, BODY_SIZE), BODY_SIZE);
        y -= 34;
        // Title (centered, bold)
        const tw = bold.widthOfTextAtSize(d.title, TITLE_SIZE);
        draw(d.title, (PAGE_W - tw) / 2, TITLE_SIZE, bold);
        y -= 34;
        // Addressee
        for (const l of [
            "To,",
            c.toName
        ]){
            draw(l, MARGIN_X);
            y -= LINE_H;
        }
        for (const l of wrap(`Subject: ${d.subject}`, bold, BODY_SIZE, textW)){
            draw(l, MARGIN_X, BODY_SIZE, bold);
            y -= LINE_H;
        }
        draw(`Dear ${c.toName},`, MARGIN_X);
        y -= LINE_H + 8;
        // Body blocks
        for (const b of d.blocks){
            if (b.type === "space") {
                y -= b.size ?? 8;
            } else if (b.type === "p") {
                const lines = wrap(b.text, font, BODY_SIZE, textW);
                for (const l of lines){
                    ensure(LINE_H);
                    draw(l, MARGIN_X);
                    y -= LINE_H;
                }
                y -= 6;
            } else if (b.type === "kv") {
                const lines = wrap(`${b.label}: ${b.value}`, font, BODY_SIZE, textW);
                lines.forEach((l, i)=>{
                    ensure(LINE_H);
                    if (i === 0) {
                        const lab = `${b.label}:`;
                        draw(lab, MARGIN_X, BODY_SIZE, bold);
                        draw(l.slice(lab.length), MARGIN_X + bold.widthOfTextAtSize(lab, BODY_SIZE));
                    } else draw(l, MARGIN_X);
                    y -= LINE_H;
                });
                y -= 4;
            } else if (b.type === "bullets") {
                const indent = 16;
                for (const item of b.items){
                    const lines = wrap(item, font, BODY_SIZE, textW - indent);
                    lines.forEach((l, i)=>{
                        ensure(LINE_H);
                        if (i === 0) draw("•", MARGIN_X + 4);
                        draw(l, MARGIN_X + indent);
                        y -= LINE_H;
                    });
                    y -= 3;
                }
                y -= 4;
            }
        }
        // Signature block — keep together on one page
        const SIGN_H = 104;
        ensure(SIGN_H);
        y -= 8;
        draw("Sincerely,", MARGIN_X);
        y -= 8;
        const sigTop = y;
        if (sign) {
            const w = 100;
            const h = sign.height / sign.width * w;
            page.drawImage(sign, {
                x: MARGIN_X,
                y: sigTop - h,
                width: w,
                height: h
            });
        }
        y = sigTop - 50;
        const left = [
            c.signatory.name,
            c.signatory.designation,
            c.signatory.company
        ];
        const rightX = PAGE_W - MARGIN_X - 170;
        const right = c.recipient ? [
            c.recipient.name,
            c.recipient.designation
        ] : [];
        const rowY = y;
        left.forEach((l, i)=>{
            page.drawText(l, {
                x: MARGIN_X,
                y: rowY - i * LINE_H,
                size: BODY_SIZE,
                font: i === 0 ? bold : font,
                color: INK
            });
        });
        // Recipient signature line (left blank for Adobe Sign placement)
        if (c.recipient) page.drawLine({
            start: {
                x: rightX,
                y: rowY + 14
            },
            end: {
                x: PAGE_W - MARGIN_X,
                y: rowY + 14
            },
            thickness: 0.6,
            color: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.4, 0.4, 0.45)
        });
        right.forEach((l, i)=>{
            page.drawText(l, {
                x: rightX,
                y: rowY - i * LINE_H,
                size: BODY_SIZE,
                font: i === 0 ? bold : font,
                color: INK
            });
        });
    }
    doc.setTitle(c.docTitle || `Agreement - ${c.agreementNo}`);
    doc.setAuthor("Kalahanu Tech Studios LLP");
    return doc.save();
}
}),
"[project]/src/lib/agreement-templates.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ROLES",
    ()=>ROLES,
    "SIGNATORY",
    ()=>SIGNATORY,
    "buildDocuments",
    ()=>buildDocuments,
    "fmtDMY",
    ()=>fmtDMY,
    "fmtLong",
    ()=>fmtLong
]);
const ROLES = [
    "Graphic Designer",
    "Video Editor",
    "Content Writer",
    "Social Media Manager",
    "UI/UX Designer",
    "Web Developer",
    "SEO Specialist",
    "Photographer",
    "Videographer",
    "Voice-over Artist",
    "Animator",
    "Digital Marketing Executive"
];
const COMPANY = "Pixelate Nest";
function fmtDMY(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
}
function fmtLong(iso) {
    if (!iso) return "";
    const dt = new Date(`${iso}T00:00:00`);
    return `${dt.getDate()} ${dt.toLocaleString("en-GB", {
        month: "long"
    })}, ${dt.getFullYear()}`;
}
const lines = (t)=>(t || "").split("\n").map((x)=>x.trim()).filter(Boolean);
function workBlocks(f) {
    const deliverables = lines(f.deliverables);
    const resp = lines(f.responsibilities);
    const amt = Number(f.compensation);
    const b = [
        {
            type: "p",
            text: `We are pleased to assign you the role of ${f.role} for our ongoing projects at ${COMPANY}.`
        }
    ];
    if (deliverables.length) {
        b.push({
            type: "p",
            text: "Work deliverables:"
        }, {
            type: "bullets",
            items: deliverables
        });
    }
    if (resp.length) {
        b.push({
            type: "p",
            text: "Your key responsibilities will include:"
        }, {
            type: "bullets",
            items: resp
        });
        b.push({
            type: "p",
            text: "You are expected to maintain consistency, ensure timely execution, and provide regular updates on progress and performance."
        });
    }
    if (f.startDate && f.endDate) b.push({
        type: "kv",
        label: "Project Duration",
        value: `${fmtLong(f.startDate)} - ${fmtLong(f.endDate)}`
    });
    if (amt) b.push({
        type: "kv",
        label: "Compensation",
        value: `₹${amt.toLocaleString("en-IN")} (as per agreed payment terms)`
    });
    if (f.paymentTerms?.trim()) b.push({
        type: "p",
        text: f.paymentTerms.trim()
    });
    b.push({
        type: "p",
        text: "This agreement does not constitute employment and is strictly a freelance/contract-based engagement."
    });
    return b;
}
function ndaBlocks() {
    return [
        {
            type: "p",
            text: `This letter serves as a formal Non-Disclosure Agreement (NDA) between you and ${COMPANY}.`
        },
        {
            type: "p",
            text: "During the course of your engagement, you may have access to confidential information including, but not limited to, business strategies, client data, content, designs, marketing plans, financial information, and internal processes."
        },
        {
            type: "p",
            text: "You agree to the following:"
        },
        {
            type: "bullets",
            items: [
                "Not to disclose, share, or distribute any confidential information to any third party without prior written consent",
                "Not to use any confidential information for personal or external purposes",
                "To maintain strict confidentiality of all data, files, and materials shared during the project",
                "To return or delete all company-related data upon completion of your work or termination of engagement"
            ]
        },
        {
            type: "p",
            text: "This obligation of confidentiality will continue even after the completion or termination of your role with the company."
        },
        {
            type: "p",
            text: "Any breach of this agreement may result in immediate termination and may lead to legal action as per applicable laws."
        },
        {
            type: "p",
            text: `By continuing your work with ${COMPANY}, you acknowledge and agree to abide by the terms stated above.`
        }
    ];
}
function buildDocuments(f) {
    return [
        {
            title: "WORK AGREEMENT DOCUMENT",
            subject: `Assignment of Role – ${f.role}`,
            blocks: workBlocks(f)
        },
        {
            title: "NON-DISCLOSURE AGREEMENT (NDA)",
            subject: "Confidentiality & Non-Disclosure Agreement",
            blocks: ndaBlocks()
        }
    ];
}
const SIGNATORY = {
    name: "Labh Chandra Bothra",
    designation: "Co-Founder",
    company: COMPANY
};
}),
"[project]/src/lib/quotation-total.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Priced rows of a quotation. Prices live in the Pricing Breakdown (lineItems);
 * older quotations priced their services instead, so those are the fallback.
 */ __turbopack_context__.s([
    "extraInfo",
    ()=>extraInfo,
    "lineTotal",
    ()=>lineTotal,
    "priceRows",
    ()=>priceRows,
    "quotationTotal",
    ()=>quotationTotal
]);
function priceRows(q) {
    const lines = (q?.lineItems || []).map((l)=>({
            name: (String(l?.name || "").trim() || "Project cost") + (Number(l?.qty) > 1 ? ` × ${l.qty}` : ""),
            amount: Number(l?.total) || 0
        })).filter((r)=>r.amount > 0);
    if (lines.length) return lines;
    return (q?.services || []).map((s)=>({
            name: String(s?.serviceName || "Service"),
            amount: (Number(s?.price) || 0) * (Number(s?.qty) || 1)
        })).filter((r)=>r.amount > 0);
}
const quotationTotal = (q)=>priceRows(q).reduce((sum, r)=>sum + r.amount, 0);
const lineTotal = (l)=>Math.round((Number(l?.qty) || 0) * (Number(l?.unitPrice) || 0) * (100 + (Number(l?.tax) || 0))) / 100;
const asText = (v)=>(Array.isArray(v) ? v.join("\n") : String(v || "")).trim();
function extraInfo(q) {
    const valid = q?.validUntil ? new Date(q.validUntil) : null;
    return [
        {
            label: "Valid Until",
            text: valid && !isNaN(+valid) ? valid.toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "long",
                year: "numeric",
                timeZone: "UTC"
            }) : ""
        },
        {
            label: "Payment Terms",
            text: asText(q?.paymentTerms)
        },
        {
            label: "Not Included",
            text: asText(q?.outOfScope)
        },
        {
            label: "Notes",
            text: asText(q?.notes)
        }
    ].filter((b)=>b.text);
}
}),
"[project]/src/lib/welcome-letter.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "letterMessage",
    ()=>letterMessage,
    "sendWelcomeLetter",
    ()=>sendWelcomeLetter,
    "welcomeLetterPdf",
    ()=>welcomeLetterPdf
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$nodemailer$2f$lib$2f$nodemailer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/nodemailer/lib/nodemailer.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/services.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$agreement$2d$pdf$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/agreement-pdf.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$agreement$2d$templates$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/agreement-templates.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/quotation-total.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/wa-log.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/mongodb.ts [app-route] (ecmascript)");
;
;
;
;
;
;
;
const rs = (n)=>`Rs. ${n.toLocaleString("en-IN")}`;
const list = (items)=>(items || []).map((x)=>String(x || "").trim()).filter(Boolean);
async function welcomeLetterPdf(quote, client) {
    const name = client?.contactPerson || client?.name || quote.clientName || "Client";
    const project = quote.title || "your project";
    const total = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["quotationTotal"])(quote);
    const blocks = [];
    const heading = (text)=>blocks.push({
            type: "space",
            size: 6
        }, {
            type: "kv",
            label: text,
            value: ""
        });
    const section = (title, items)=>{
        if (!items.length) return;
        heading(title);
        blocks.push({
            type: "bullets",
            items
        });
    };
    blocks.push({
        type: "p",
        text: `Welcome to the Pixelate Nest family. Thank you for choosing us for ${project}. This letter records what we have agreed and what happens next, so that both of us start on the same page.`
    });
    blocks.push({
        type: "kv",
        label: "Project",
        value: project
    });
    if (quote.quoteId) blocks.push({
        type: "kv",
        label: "Quotation",
        value: String(quote.quoteId)
    });
    if (total > 0) blocks.push({
        type: "kv",
        label: "Project value",
        value: rs(total)
    });
    blocks.push({
        type: "kv",
        label: "Payment terms",
        value: String(quote.paymentTerms || "").trim() || "50% advance to begin, 50% on completion"
    });
    section("Services", list((quote.services || []).map((s)=>s.serviceName)));
    section("Deliverables", list(quote.deliverables));
    section("Modules", list((quote.modules || []).map((m)=>m.moduleName)));
    if (total > 0 && (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["priceRows"])(quote).length > 1) section("Price break-up", (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["priceRows"])(quote).map((r)=>`${r.name}: ${rs(r.amount)}`));
    section("Timeline", (quote.timeline || []).filter((t)=>t?.phase).map((t)=>[
            t.phase,
            t.duration
        ].filter(Boolean).join(" - ")));
    section("What happens next", [
        "Sign in to your client dashboard to follow progress, files and invoices.",
        "Pay the advance invoice and upload the payment screenshot in the dashboard. Work starts once it is verified.",
        "Share your content, logo, photos and access details with us as early as possible.",
        "You test each build and tell us the changes before final delivery."
    ]);
    blocks.push({
        type: "space"
    }, {
        type: "p",
        text: "For anything at all, reply to this message, call +91 84069 12345 or raise a ticket from your dashboard. We look forward to building this with you."
    });
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$agreement$2d$pdf$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["generateAgreementPdf"])({
        agreementNo: String(quote.quoteId || "WELCOME"),
        date: new Date().toLocaleDateString("en-GB"),
        toName: name,
        documents: [
            {
                title: "WELCOME LETTER",
                subject: `Welcome aboard - ${project}`,
                blocks
            }
        ],
        signatory: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$agreement$2d$templates$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["SIGNATORY"],
        docTitle: `Welcome Letter - ${project}`
    });
}
async function mail(to, name, project, pdf, file) {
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
        subject: `Welcome aboard - ${project}`,
        text: `Dear ${name},\n\nWelcome to the Pixelate Nest family. Your welcome letter for ${project} is attached; it has the scope, timeline, payment terms and next steps.\n\nRegards,\nPixelate Nest`,
        attachments: [
            {
                filename: file,
                content: pdf,
                contentType: "application/pdf"
            }
        ]
    });
}
const letterTemplate = ()=>process.env.WHATSAPP_LETTER_TEMPLATE || "welcome_letter";
const letterParams = (name, project)=>[
        name,
        project
    ].map((text)=>({
            type: "text",
            text: text.replace(/\s+/g, " ")
        }));
const letterMessage = (quote, client)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["renderTemplate"])(letterTemplate(), letterParams(client?.contactPerson || client?.name || "there", quote.title || "your project"));
/** Template (WHATSAPP_LETTER_TEMPLATE, document header, {{1}} name, {{2}} project); else a plain document, which Meta delivers only within 24h of their last message. */ async function whatsapp(phone, name, project, pdf, file) {
    const { META_ACCESS_TOKEN: token, WHATSAPP_PHONE_NUMBER_ID: id } = process.env;
    if (!token || !id) throw new Error("WhatsApp env not set");
    let to = phone.replace(/\D/g, "");
    if (to.length === 10) to = "91" + to;
    const api = `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v21.0"}/${id}`;
    const auth = {
        Authorization: `Bearer ${token}`
    };
    const form = new FormData();
    form.append("messaging_product", "whatsapp");
    form.append("type", "application/pdf");
    form.append("file", new Blob([
        new Uint8Array(pdf)
    ], {
        type: "application/pdf"
    }), file);
    const up = await (await fetch(`${api}/media`, {
        method: "POST",
        headers: auth,
        body: form
    })).json().catch(()=>({}));
    if (!up.id) throw new Error(up?.error?.message || "media upload failed");
    const send = async (body)=>{
        const r = await fetch(`${api}/messages`, {
            method: "POST",
            headers: {
                ...auth,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                messaging_product: "whatsapp",
                to,
                ...body
            })
        });
        const j = await r.json().catch(()=>({}));
        return {
            ok: r.ok,
            wamid: j?.messages?.[0]?.id,
            error: j?.error?.message
        };
    };
    const caption = `Dear ${name}, welcome to Pixelate Nest! Here is your welcome letter for ${project}.`;
    const template = letterTemplate();
    // use whatever language Meta approved it in (synced from the Templates page)
    const synced = await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("whatsapp_templates").findOne({
        name: template
    });
    const params = letterParams(name, project);
    let res = await send({
        type: "template",
        template: {
            name: template,
            language: {
                code: synced?.language || "en"
            },
            components: [
                {
                    type: "header",
                    parameters: [
                        {
                            type: "document",
                            document: {
                                id: up.id,
                                filename: file
                            }
                        }
                    ]
                },
                {
                    type: "body",
                    parameters: params
                }
            ]
        }
    });
    const usedTemplate = res.ok;
    if (!res.ok) res = await send({
        type: "document",
        document: {
            id: up.id,
            filename: file,
            caption
        }
    });
    if (!res.ok) throw new Error(res.error || "send failed");
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logWaSent"])({
        phone: to,
        messageId: res.wamid,
        contactName: name,
        templateName: usedTemplate ? template : null,
        attachment: file,
        message: usedTemplate ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["renderTemplate"])(template, params) : caption
    });
    return usedTemplate ? "sent" : "sent without template (reaches them only if they messaged in last 24h)";
}
async function sendWelcomeLetter(quote, channels) {
    const client = quote?.clientId ? await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findById"]("clients", String(quote.clientId)) : null;
    if (!client) return {
        error: "Quotation has no client"
    };
    const pdf = Buffer.from(await welcomeLetterPdf(quote, client));
    const file = "Pixelate-Nest-Welcome-Letter.pdf";
    const name = client.contactPerson || client.name || "there";
    const project = quote.title || "your project";
    const result = {};
    const fail = (e)=>`failed: ${e.message}`;
    if (channels.includes("email")) {
        const to = String(client.loginEmail || client.email || "").trim();
        result.email = to ? await mail(to, name, project, pdf, file).then(()=>"sent", fail) : "skipped: no email";
    }
    if (channels.includes("whatsapp")) {
        const phone = String(client.whatsapp || client.phone || "");
        result.whatsapp = !phone.replace(/\D/g, "") || client.whatsapp_opted_in === false ? "skipped: no number or opted out" : await whatsapp(phone, name, project, pdf, file).catch(fail);
    }
    return result;
}
}),
"[project]/src/lib/client-welcome.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "sendClientWelcome",
    ()=>sendClientWelcome,
    "welcomeNewClient",
    ()=>welcomeNewClient
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/crypto [external] (crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/services.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$welcome$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/welcome.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$welcome$2d$letter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/welcome-letter.ts [app-route] (ecmascript)");
;
;
;
;
// When a quotation is approved: make sure the client has a portal login, then send the SAME welcome package the
// product accounts get (lib/welcome.ts): envelope email + Certificate of Welcome PDF + sealed card page + WhatsApp.
// Existing login + no reset -> card says "use your existing password" (their password is never touched).
const AL = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const genPassword = ()=>Array.from({
        length: 10
    }, ()=>AL[(0, __TURBOPACK__imported__module__$5b$externals$5d2f$crypto__$5b$external$5d$__$28$crypto$2c$__cjs$29$__["randomInt"])(AL.length)]).join("");
async function sendClientWelcome(quote, opts = {}) {
    const client = quote?.clientId ? await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findById"]("clients", String(quote.clientId)) : null;
    if (!client) return "skipped: quotation has no client";
    const to = String(client.loginEmail || client.email || "").trim();
    if (!/^\S+@\S+\.\S+$/.test(to)) return "skipped: client has no email";
    const cid = String(client._id ?? client.id);
    let password = "(use your existing password)";
    const existing = client.userId ? await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findById"]("users", String(client.userId)) : null;
    if (!existing) {
        if (await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getUserByEmail"](to)) return "skipped: this email already belongs to another login";
        password = genPassword();
        const u = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createUser"]({
            name: client.name,
            email: to,
            password,
            role: "client",
            clientId: cid
        });
        await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["updateById"]("clients", cid, {
            userId: String(u._id),
            loginEmail: to
        });
    } else if (opts.reset) {
        password = genPassword();
        await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["updateById"]("users", String(existing._id), {
            password
        });
    }
    const base = (("TURBOPACK compile-time value", "https://backend.pixelatenest.com") || "").replace(/\/$/, "");
    const r = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$welcome$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sendWelcome"])({
        productId: "portal",
        product: "Client Portal",
        name: client.name || "there",
        company: client.businessName || undefined,
        email: existing?.email || to,
        phone: String(client.phone || client.whatsapp || ""),
        password,
        web: `${base}/login`
    });
    // first welcome only; a "resend login" must not send the letter again
    let letter = "";
    if (!opts.reset) {
        const l = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$welcome$2d$letter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sendWelcomeLetter"])(quote, [
            "email",
            "whatsapp"
        ]).catch((e)=>({
                error: e.message
            }));
        letter = `, letter (mail: ${l.email || l.error}; wa: ${l.whatsapp || l.error})`;
    }
    return `email ${r.email}, whatsapp ${r.whatsapp}${letter}`;
}
async function welcomeNewClient(client, loginEmail, loginPassword) {
    const to = String(loginEmail || client.email || "").trim();
    if (!/^\S+@\S+\.\S+$/.test(to)) return {
        welcome: "No welcome mail: the client has no email."
    };
    if (await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getUserByEmail"](to)) return {
        welcome: `No login or welcome mail: ${to} already has a login.`
    };
    const base = (("TURBOPACK compile-time value", "https://backend.pixelatenest.com") || "").replace(/\/$/, "");
    // without the site address the mail's links are dead, and a generated password would be lost
    if (!base && !loginPassword) return {
        welcome: "No login or welcome mail: NEXT_PUBLIC_APP_URL is not set."
    };
    const cid = String(client._id ?? client.id);
    const password = loginPassword || genPassword();
    const user = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createUser"]({
        name: client.name,
        email: to,
        password,
        role: "client",
        clientId: cid
    });
    const userId = String(user._id);
    await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["updateById"]("clients", cid, {
        userId,
        loginEmail: to
    });
    if (!base) return {
        userId,
        loginEmail: to,
        welcome: "Login created, but no mail: NEXT_PUBLIC_APP_URL is not set."
    };
    // the client and login are already saved, so a mail problem must not fail the request
    const result = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$welcome$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sendWelcome"])({
        productId: "portal",
        product: "Client Portal",
        name: client.contactPerson || client.name || "there",
        company: client.businessName || client.gstCompanyName || undefined,
        email: to,
        phone: String(client.phone || ""),
        password,
        web: `${base}/login`,
        mailOnly: true
    }).then((r)=>r.email, (e)=>`failed: ${e.message}`);
    return {
        userId,
        loginEmail: to,
        welcome: result === "sent" ? `Welcome mail sent to ${to}.` : `Welcome mail ${result}`
    };
}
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
"[project]/src/lib/wa-text.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "optedOutPhones",
    ()=>optedOutPhones,
    "tellClient",
    ()=>tellClient,
    "tellInvoiceDue",
    ()=>tellInvoiceDue,
    "tellPhone",
    ()=>tellPhone
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/services.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/wa-log.ts [app-route] (ecmascript)");
;
;
;
async function tellClient(clientId, text, template, vars = [], options = {}) {
    const client = clientId ? await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findById"]("clients", clientId) : null;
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
        const synced = await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("whatsapp_templates").findOne({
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
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logWaSent"])({
                phone: to,
                messageId: sent.wamid,
                contactName: name,
                templateName: template,
                message: await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["renderTemplate"])(template, parameters),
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
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$log$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logWaSent"])({
        phone: to,
        messageId: sent.wamid,
        contactName: name,
        message: text,
        feedbackFor
    });
    return true;
}
const OPT_OUT = /^\s*(stop|unsubscribe|cancel|opt out|optout|quit|end)\s*$/i;
async function optedOutPhones(db) {
    const rows = await db.collection("whatsapp_messages").find({
        messageType: "received",
        message: {
            $regex: OPT_OUT
        }
    }).project({
        phone: 1
    }).toArray();
    return new Set(rows.map((m)=>String(m.phone ?? "").replace(/\D/g, "").slice(-10)));
}
async function tellInvoiceDue(clientId, invoiceNo, amount) {
    const rs = amount.toLocaleString("en-IN");
    return tellClient(clientId, `Invoice ${invoiceNo} of Rs.${rs} is ready. Please pay and upload the payment screenshot in your client dashboard.\n\n— Pixelate Nest`, "invoice_due", [
        invoiceNo,
        rs
    ]).catch(()=>false);
}
}),
"[project]/src/lib/invoice-payments.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getInvoicePaymentSummary",
    ()=>getInvoicePaymentSummary,
    "invoiceStatus",
    ()=>invoiceStatus,
    "isCancelled",
    ()=>isCancelled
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
const isCancelled = (status)=>[
        "CANCELLED",
        "CANCELED"
    ].includes(String(status).toUpperCase());
function invoiceStatus(invoice) {
    if (!invoice) return "DELETED";
    if (isCancelled(invoice.status)) return "CANCELLED";
    const { paid, due } = getInvoicePaymentSummary(invoice);
    return due <= 0 ? "PAID" : paid > 0 ? "PARTIAL" : "DUE";
}
}),
"[project]/src/lib/project-review.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/services.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$text$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/wa-text.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$invoice$2d$payments$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/invoice-payments.ts [app-route] (ecmascript)");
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
    const rows = await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("invoices").find({
        projectId: {
            $in: ids(String(project._id))
        },
        deletedAt: {
            $exists: false
        }
    }).toArray();
    // project.amount carries no GST, so only the non-GST share of each payment counts towards it
    const paid = rows.reduce((sum, i)=>{
        const { total, paid } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$invoice$2d$payments$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getInvoicePaymentSummary"])(i);
        const base = Math.max(0, Number(i.amount || 0) - Number(i.discount || 0));
        return sum + (total > 0 ? paid * base / total : paid);
    }, 0);
    const due = Math.round((Number(project.amount || 0) - paid) * 100) / 100;
    return due >= 1 ? due : 0;
}
async function depositMissing(projectId) {
    if (!__TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(projectId)) return false;
    const project = await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("projects").findOne({
        _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](projectId)
    });
    const amount = Number(project?.amount || 0);
    if (!project?.quotationId || !(amount > 0)) return false;
    const paid = amount - await unpaidOnProject(project);
    return paid + 1 < amount * ADVANCE_PERCENT / 100;
}
async function raiseFinalInvoice(project) {
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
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
        const invoice = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createInvoice"]({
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
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$text$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["tellInvoiceDue"])(String(project.clientId || ""), invoice.invoiceNo, amount);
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
"[project]/src/lib/action-logger.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "logProjectAction",
    ()=>logProjectAction,
    "resolveActor",
    ()=>resolveActor
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$audit$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/audit.ts [app-route] (ecmascript)");
;
;
async function resolveActor(db, decoded) {
    if (!decoded) return {
        name: "System",
        role: "system"
    };
    const id = decoded.id ? String(decoded.id) : undefined;
    let name = decoded.name ? String(decoded.name) : undefined;
    const email = decoded.email ? String(decoded.email) : undefined;
    const role = decoded.role ? String(decoded.role) : undefined;
    if (!name && id) {
        try {
            const q = __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(id) ? {
                _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id)
            } : {
                _id: id
            };
            const user = await db.collection("users").findOne(q, {
                projection: {
                    name: 1,
                    email: 1
                }
            });
            if (user?.name) name = String(user.name);
        } catch  {
        // ignore lookup failure
        }
    }
    return {
        id,
        name: name || email || "Admin",
        email,
        role: role || "staff"
    };
}
async function logProjectAction(db, input) {
    const now = new Date();
    const doc = {
        projectId: input.projectId,
        projectTitle: input.projectTitle || "",
        clientId: input.clientId || "",
        clientName: input.clientName || "",
        action: input.action,
        stage: input.stage || null,
        stepKey: input.stepKey || null,
        stepLabel: input.stepLabel || null,
        mode: input.mode || "manual",
        actorId: input.actor?.id || null,
        actorName: input.actor?.name || (input.mode === "auto" ? "System Auto-Sync" : "Admin"),
        actorEmail: input.actor?.email || null,
        actorRole: input.actor?.role || (input.mode === "auto" ? "system" : null),
        details: input.details || "",
        note: input.note || null,
        before: input.before ?? null,
        after: input.after ?? null,
        createdAt: now
    };
    try {
        await db.collection("project_action_logs").insertOne(doc);
    } catch (e) {
        console.error("[project-action-log] insert failed:", e);
    }
    try {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$audit$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["writeAuditLog"])({
            actorId: input.actor?.id,
            action: input.action,
            entityType: "project",
            entityId: input.projectId,
            before: input.before,
            after: input.after ?? {
                stepKey: input.stepKey,
                mode: input.mode,
                details: input.details
            }
        });
    } catch (e) {
        console.error("[audit-log] write failed:", e);
    }
}
}),
"[project]/src/lib/project-flow.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PROJECT_FLOW_STAGES",
    ()=>PROJECT_FLOW_STAGES,
    "PROJECT_FLOW_STEPS",
    ()=>PROJECT_FLOW_STEPS,
    "computeAutoSignals",
    ()=>computeAutoSignals,
    "syncProjectFlow",
    ()=>syncProjectFlow
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$action$2d$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/action-logger.ts [app-route] (ecmascript)");
;
;
const PROJECT_FLOW_STAGES = [
    "Intake",
    "Kickoff",
    "Execution",
    "Delivery"
];
const PROJECT_FLOW_STEPS = [
    {
        key: "project_created",
        stage: "Intake",
        label: "Project Intake & Brief Recorded",
        description: "Project record created with client, deliverables, and pricing."
    },
    {
        key: "client_onboarded",
        stage: "Intake",
        label: "Client Onboarding Completed",
        description: "Client onboarding form and business details submitted.",
        href: "/onboarding",
        hrefLabel: "Onboarding"
    },
    {
        key: "quotation_approved",
        stage: "Intake",
        label: "Quotation Sent & Approved",
        description: "Scope, timeline, and quotation approved by the client.",
        href: "/quotations",
        hrefLabel: "Quotations"
    },
    {
        key: "nda_agreement_signed",
        stage: "Intake",
        label: "NDA & Service Agreement Signed",
        description: "Confidentiality NDA and service agreement executed.",
        href: "/nda-approval",
        hrefLabel: "NDA & Agreements"
    },
    {
        key: "advance_payment_received",
        stage: "Kickoff",
        label: "Advance Invoice & Payment Received",
        description: "Kickoff invoice generated and initial advance payment logged.",
        href: "/invoicing",
        hrefLabel: "Invoicing"
    },
    {
        key: "brand_guide_collected",
        stage: "Kickoff",
        label: "Brand Guide & Assets Collected",
        description: "Brand colors, typography, logos, and assets uploaded.",
        href: "/brand-guide",
        hrefLabel: "Brand Guide"
    },
    {
        key: "team_assigned",
        stage: "Kickoff",
        label: "Team Assigned & Delivery Date Locked",
        description: "Team members assigned with payouts and delivery deadline set."
    },
    {
        key: "kickoff_tasks_created",
        stage: "Kickoff",
        label: "Execution Tasks Planned",
        description: "Project tasks broken down and assigned to the execution team.",
        href: "/tasks",
        hrefLabel: "Tasks"
    },
    {
        key: "milestones_in_progress",
        stage: "Execution",
        label: "Core Build / Production Completed",
        description: "Main development, design, or production work finished (>=80% or milestones done)."
    },
    {
        key: "internal_qa_passed",
        stage: "Execution",
        label: "Internal QA & Staging Review Passed",
        description: "Internal testing, responsiveness, and quality checks cleared."
    },
    {
        key: "client_review_approved",
        stage: "Execution",
        label: "Client Review & Sign-Off Approved",
        description: "Client reviewed staging/deliverables and approved for final launch."
    },
    {
        key: "final_payment_settled",
        stage: "Delivery",
        label: "Final Invoice & Full Payment Settled",
        description: "All project invoices marked PAID with zero pending balance.",
        href: "/dashboard/payments",
        hrefLabel: "Payments"
    },
    {
        key: "final_delivery_handover",
        stage: "Delivery",
        label: "Final Delivery, Live URL & Handover Sent",
        description: "Live link/files delivered, credentials handed over, project marked Completed."
    },
    {
        key: "review_feedback_collected",
        stage: "Delivery",
        label: "Client Review / Testimonial Collected",
        description: "Feedback or testimonial collected after project delivery.",
        href: "/reviews",
        hrefLabel: "Reviews"
    }
];
function idMatches(fieldVal, targetId) {
    if (!fieldVal || !targetId) return false;
    return String(fieldVal) === String(targetId);
}
function clientQuery(clientId) {
    const vals = [
        clientId
    ];
    if (__TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(clientId)) vals.push(new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](clientId));
    return {
        $or: [
            {
                clientId: {
                    $in: vals
                }
            },
            {
                client: {
                    $in: vals
                }
            }
        ]
    };
}
async function computeAutoSignals(db, project) {
    const projectId = String(project._id ?? project.id ?? "");
    const clientId = String(project.clientId ?? project.client ?? "");
    let clientName = String(project.clientName ?? "").trim();
    if (!clientName && clientId) {
        try {
            const cq = __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(clientId) ? {
                _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](clientId)
            } : {
                _id: clientId
            };
            const cDoc = await db.collection("clients").findOne(cq, {
                projection: {
                    name: 1,
                    businessName: 1
                }
            });
            clientName = String(cDoc?.name || cDoc?.businessName || "");
        } catch  {
        // ignore
        }
    }
    const [onboardings, quotations, ndas, agreements, brandGuides, invoices, tasks, milestones, deliverables, reviews] = await Promise.all([
        clientId ? db.collection("onboardings").find(clientQuery(clientId)).toArray() : Promise.resolve([]),
        clientId ? db.collection("quotations").find({
            $or: [
                ...__TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(clientId) ? [
                    {
                        clientId: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](clientId)
                    },
                    {
                        clientId
                    }
                ] : [
                    {
                        clientId
                    }
                ],
                {
                    projectId
                }
            ]
        }).toArray() : db.collection("quotations").find({
            projectId
        }).toArray(),
        clientId ? db.collection("nda_approvals").find(clientQuery(clientId)).toArray() : Promise.resolve([]),
        clientName ? db.collection("agreements").find({
            name: {
                $regex: clientName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                $options: "i"
            }
        }).toArray() : Promise.resolve([]),
        clientId ? db.collection("brand_guides").find(clientQuery(clientId)).toArray() : Promise.resolve([]),
        db.collection("invoices").find({
            $or: [
                {
                    projectId
                },
                ...clientId ? clientQuery(clientId).$or : []
            ]
        }).toArray(),
        db.collection("tasks").find({
            projectId
        }).toArray(),
        db.collection("milestones").find({
            projectId
        }).toArray(),
        db.collection("deliverables").find({
            projectId
        }).toArray(),
        clientName ? db.collection("reviews").find({
            $or: [
                {
                    projectId
                },
                ...clientId ? [
                    {
                        clientId
                    }
                ] : [],
                {
                    name: {
                        $regex: clientName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                        $options: "i"
                    }
                }
            ]
        }).toArray() : db.collection("reviews").find({
            projectId
        }).toArray()
    ]);
    const approvedQuote = quotations.find((q)=>[
            "APPROVED",
            "CONVERTED"
        ].includes(String(q.status || "").toUpperCase()));
    const projectInvoices = invoices.filter((i)=>idMatches(i.projectId, projectId));
    const relevantInvoices = projectInvoices.length ? projectInvoices : invoices;
    const anyPaidInvoice = relevantInvoices.find((i)=>[
            "PAID",
            "PARTIAL"
        ].includes(String(i.status || "").toUpperCase()) || Number(i.paidAmount || 0) > 0 || Array.isArray(i.paymentHistory) && i.paymentHistory.length > 0);
    const allInvoicesPaid = relevantInvoices.length > 0 && relevantInvoices.every((i)=>String(i.status || "").toUpperCase() === "PAID");
    const milestonesDone = milestones.length > 0 && milestones.every((m)=>[
            "completed",
            "approved",
            "done",
            "paid"
        ].includes(String(m.status || "").toLowerCase()));
    const qaDeliverable = deliverables.find((d)=>[
            "internal-review",
            "client-review",
            "approved"
        ].includes(String(d.status || "").toLowerCase()));
    const approvedDeliverable = deliverables.find((d)=>String(d.status || "").toLowerCase() === "approved");
    const isCompleted = String(project.status || "").toUpperCase() === "COMPLETED";
    return {
        project_created: {
            detected: true,
            reason: "Project record exists"
        },
        client_onboarded: {
            detected: onboardings.length > 0,
            reason: onboardings.length > 0 ? `Detected: ${onboardings.length} onboarding record(s)` : "No onboarding record yet"
        },
        quotation_approved: {
            detected: !!approvedQuote,
            reason: approvedQuote ? `Detected: Quotation ${approvedQuote.quoteId || ""} approved` : quotations.length > 0 ? `${quotations.length} quotation(s) pending approval` : "No approved quotation yet"
        },
        nda_agreement_signed: {
            detected: ndas.length > 0 || agreements.length > 0,
            reason: ndas.length > 0 || agreements.length > 0 ? `Detected: ${ndas.length} NDA(s), ${agreements.length} agreement(s)` : "No NDA or agreement recorded yet"
        },
        advance_payment_received: {
            detected: !!anyPaidInvoice,
            reason: anyPaidInvoice ? `Detected: Invoice ${anyPaidInvoice.invoiceNo || ""} (${anyPaidInvoice.status || "Paid"})` : relevantInvoices.length > 0 ? `${relevantInvoices.length} invoice(s) awaiting payment` : "No invoice payment recorded yet"
        },
        brand_guide_collected: {
            detected: brandGuides.length > 0,
            reason: brandGuides.length > 0 ? `Detected: ${brandGuides.length} brand guide(s)` : "No brand guide uploaded yet"
        },
        team_assigned: {
            detected: Array.isArray(project.assignees) && project.assignees.length > 0 && !!project.deliveryDate,
            reason: Array.isArray(project.assignees) && project.assignees.length > 0 && project.deliveryDate ? `Detected: ${project.assignees.length} member(s) & delivery date set` : "Assign team members and delivery date"
        },
        kickoff_tasks_created: {
            detected: tasks.length > 0,
            reason: tasks.length > 0 ? `Detected: ${tasks.length} task(s) linked` : "No tasks linked to this project yet"
        },
        milestones_in_progress: {
            detected: Number(project.progress || 0) >= 80 || milestonesDone || isCompleted,
            reason: milestonesDone ? "Detected: All milestones completed" : Number(project.progress || 0) >= 80 ? `Detected: Progress at ${project.progress}%` : "Mark when main build/production is done"
        },
        internal_qa_passed: {
            detected: !!qaDeliverable || isCompleted,
            reason: qaDeliverable ? `Detected: Deliverable in ${qaDeliverable.status}` : isCompleted ? "Project marked completed" : "Tick after internal QA & staging check"
        },
        client_review_approved: {
            detected: !!approvedDeliverable || isCompleted,
            reason: approvedDeliverable ? "Detected: Client approved deliverable" : isCompleted ? "Project marked completed" : "Tick once client approves staging/work"
        },
        final_payment_settled: {
            detected: allInvoicesPaid,
            reason: allInvoicesPaid ? `Detected: All ${relevantInvoices.length} invoice(s) PAID` : relevantInvoices.length > 0 ? "Pending invoice balance remains" : "No final invoice paid yet"
        },
        final_delivery_handover: {
            detected: isCompleted && !!project.workUrl,
            reason: isCompleted && project.workUrl ? "Detected: Completed with live delivery URL" : "Tick once final files/credentials/URL are handed over"
        },
        review_feedback_collected: {
            detected: reviews.length > 0,
            reason: reviews.length > 0 ? `Detected: ${reviews.length} review(s)` : "Tick once client review is collected"
        }
    };
}
async function syncProjectFlow(db, project, actor, persist = true) {
    const projectId = String(project._id ?? project.id ?? "");
    const existingSteps = {
        ...project.workflowSteps || {}
    };
    const autoSignals = await computeAutoSignals(db, project);
    const nowIso = new Date().toISOString();
    const newlyAutoCompleted = [];
    for (const step of PROJECT_FLOW_STEPS){
        const cur = existingSteps[step.key];
        const sig = autoSignals[step.key];
        if (!cur) {
            existingSteps[step.key] = sig?.detected ? {
                completed: true,
                mode: "auto",
                completedAt: nowIso,
                completedByName: "System Auto-Sync"
            } : {
                completed: false,
                mode: "manual"
            };
            if (sig?.detected) newlyAutoCompleted.push(step);
        } else if (!cur.completed && !cur.manualOverride && sig?.detected) {
            existingSteps[step.key] = {
                ...cur,
                completed: true,
                mode: "auto",
                completedAt: nowIso,
                completedByName: "System Auto-Sync"
            };
            newlyAutoCompleted.push(step);
        }
    }
    const completedCount = PROJECT_FLOW_STEPS.filter((s)=>existingSteps[s.key]?.completed).length;
    const totalSteps = PROJECT_FLOW_STEPS.length;
    const flowProgress = Math.round(completedCount / totalSteps * 100);
    if (persist && projectId && (newlyAutoCompleted.length > 0 || !project.workflowSteps)) {
        const query = __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(projectId) ? {
            _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](projectId)
        } : {
            _id: projectId
        };
        const nextProgress = project.hasMilestones ? Number(project.progress || 0) : Math.max(Number(project.progress || 0), flowProgress);
        await db.collection("projects").updateOne(query, {
            $set: {
                workflowSteps: existingSteps,
                flowProgress,
                progress: nextProgress,
                updatedAt: new Date()
            }
        });
        for (const step of newlyAutoCompleted){
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$action$2d$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logProjectAction"])(db, {
                projectId,
                projectTitle: project.title,
                clientId: String(project.clientId ?? project.client ?? ""),
                clientName: project.clientName,
                action: "step_auto_completed",
                stage: step.stage,
                stepKey: step.key,
                stepLabel: step.label,
                mode: "auto",
                actor,
                details: `Auto-checked "${step.label}" (${autoSignals[step.key]?.reason || "CRM signal"})`,
                after: existingSteps[step.key]
            });
        }
    }
    const steps = PROJECT_FLOW_STEPS.map((def)=>({
            ...def,
            state: existingSteps[def.key] || {
                completed: false,
                mode: "manual"
            },
            autoSignal: autoSignals[def.key] || {
                detected: false,
                reason: ""
            }
        }));
    return {
        steps,
        workflowSteps: existingSteps,
        autoSignals,
        completedCount,
        totalSteps,
        progress: flowProgress
    };
}
}),
"[project]/src/lib/quote-accept.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "convertQuotation",
    ()=>convertQuotation
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/quotation-total.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/services.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$text$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/wa-text.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$project$2d$review$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/project-review.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$project$2d$flow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/project-flow.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$journey$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/journey-helpers.ts [app-route] (ecmascript)");
;
;
;
;
;
;
;
;
async function convertQuotation(quotationId) {
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
    const _id = __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"].isValid(quotationId) ? new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](quotationId) : quotationId;
    const quotes = db.collection("quotations");
    // atomic claim, so a WhatsApp tap and a dashboard click can't both create
    const claim = await quotes.updateOne({
        _id,
        status: "APPROVED",
        convertedAt: {
            $exists: false
        }
    }, {
        $set: {
            convertedAt: new Date()
        }
    });
    if (!claim.modifiedCount) {
        // an earlier run may have made the project but failed before the advance invoice
        const q = await quotes.findOne({
            _id,
            status: "APPROVED"
        });
        const project = q && await db.collection("projects").findOne({
            quotationId
        });
        const no = project ? await raiseAdvance(_id, quotationId, project, String(project._id)) : "";
        return no ? `advance invoice ${no} created` : "already created (or quotation not approved)";
    }
    let projectId = "";
    try {
        const q = await quotes.findOne({
            _id
        });
        const client = q.clientId ? await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findById"]("clients", String(q.clientId)) : null;
        const total = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["quotationTotal"])(q);
        const clientName = client?.businessName || client?.name || q.clientName || "Client";
        const title = q.title || `Project for ${clientName}`;
        const project = {
            title,
            clientId: String(q.clientId || ""),
            clientName,
            description: `From quotation ${q.quoteId || quotationId}. ${(q.services || []).map((x)=>x.serviceName).filter(Boolean).join(", ")}`,
            status: "BACKLOG",
            progress: 0,
            amount: total,
            quotationId,
            createdAt: new Date()
        };
        projectId = String((await db.collection("projects").insertOne(project)).insertedId);
        await quotes.updateOne({
            _id
        }, {
            $set: {
                projectId
            }
        });
        const invoiceNo = await raiseAdvance(_id, quotationId, project, projectId);
        // nice-to-have timeline entries; never undo the project for these
        try {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$project$2d$flow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["syncProjectFlow"])(db, {
                ...project,
                _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](projectId)
            }, undefined, true);
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$journey$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createProjectJourneyEvent"])(db, projectId, project, "created");
        } catch (e) {
            console.error("[quote-accept] timeline sync failed:", e);
        }
        return invoiceNo ? `project and advance invoice ${invoiceNo} created` : "project created (quotation total is 0, no invoice)";
    } catch (e) {
        console.error("[quote-accept] failed:", e);
        // release the claim only if nothing was created, so a retry can't duplicate the project
        if (!projectId) await quotes.updateOne({
            _id
        }, {
            $unset: {
                convertedAt: ""
            }
        });
        throw e;
    }
}
/** The advance invoice for an accepted quotation, once. Returns "" when there is nothing to raise. */ async function raiseAdvance(_id, quotationId, project, projectId) {
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
    const total = Number(project.amount || 0);
    if (!(total > 0)) return "";
    if (await db.collection("invoices").findOne({
        quotationId
    })) return "";
    const quotes = db.collection("quotations");
    const claim = await quotes.updateOne({
        _id,
        advanceInvoicedAt: {
            $exists: false
        }
    }, {
        $set: {
            advanceInvoicedAt: new Date()
        }
    });
    if (!claim.modifiedCount) return "";
    try {
        const amount = Math.round(total * __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$project$2d$review$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADVANCE_PERCENT"]) / 100;
        const label = `${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$project$2d$review$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADVANCE_PERCENT"]}% advance for ${project.title}`;
        const invoice = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createInvoice"]({
            clientId: project.clientId,
            clientName: project.clientName,
            projectId,
            quotationId,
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
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$wa$2d$text$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["tellInvoiceDue"])(project.clientId, invoice.invoiceNo, amount);
        return invoice.invoiceNo;
    } catch (e) {
        await quotes.updateOne({
            _id
        }, {
            $unset: {
                advanceInvoicedAt: ""
            }
        });
        throw e;
    }
}
}),
"[project]/src/app/api/quotations/[id]/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DELETE",
    ()=>DELETE,
    "GET",
    ()=>GET,
    "PUT",
    ()=>PUT
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/services.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$journey$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/journey-helpers.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$client$2d$welcome$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/client-welcome.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/require-auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quote$2d$accept$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/quote-accept.ts [app-route] (ecmascript)");
;
;
;
;
;
;
;
;
async function GET(request, { params }) {
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAuth"])(request);
    if (auth.error) return auth.error;
    try {
        const { id } = await params;
        const quote = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findById"]("quotations", id);
        if (!quote) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Not found"
        }, {
            status: 404
        });
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(quote);
    } catch (error) {
        console.error("Error fetching quotation:", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: error.message || "Failed to fetch quotation"
        }, {
            status: 500
        });
    }
}
async function PUT(request, { params }) {
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAuth"])(request);
    if (auth.error) return auth.error;
    try {
        const { id } = await params;
        const body = await request.json();
        const existing = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findById"]("quotations", id);
        const prevStatus = existing?.status ?? "DRAFT";
        const newStatus = body.status ?? prevStatus;
        await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["updateById"]("quotations", id, {
            ...body,
            updatedAt: new Date()
        });
        const updated = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findById"]("quotations", id);
        if (updated && updated.clientId && prevStatus === "DRAFT" && newStatus !== "DRAFT") {
            try {
                const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
                const alreadyExists = await db.collection("journey_events").findOne({
                    "metadata.quotationId": id
                });
                if (!alreadyExists) {
                    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$journey$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createQuotationJourneyEvent"])(db, id, updated);
                }
            } catch (journeyErr) {
                console.error("Failed to auto-create journey event on update:", journeyErr);
            }
        }
        // Approved -> project + advance invoice (once)
        let conversion = "";
        if (updated && newStatus === "APPROVED" && prevStatus !== "APPROVED") {
            conversion = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quote$2d$accept$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["convertQuotation"])(id).catch((e)=>`failed: ${e.message}`);
        }
        // Approved -> create the client's portal login (if missing) and email the welcome, once per quotation.
        if (updated && newStatus === "APPROVED" && prevStatus !== "APPROVED" && !updated.welcomeSentAt) {
            let welcome = "";
            try {
                welcome = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$client$2d$welcome$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sendClientWelcome"])(updated);
                if (welcome.includes("email sent")) await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["updateById"]("quotations", id, {
                    welcomeSentAt: new Date()
                });
            } catch (e) {
                console.error("Client welcome failed:", e);
                welcome = `failed: ${e.message}`;
            }
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                ...updated,
                welcome,
                conversion
            });
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            ...updated,
            conversion
        });
    } catch (error) {
        console.error("Error updating quotation:", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: error.message || "Failed to update quotation"
        }, {
            status: 500
        });
    }
}
async function DELETE(request, { params }) {
    try {
        const auth = request.headers.get("authorization") || "";
        const token = auth.replace(/^Bearer\s*/, "") || "";
        const decoded = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyToken"])(token);
        if (!decoded) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Unauthorized"
        }, {
            status: 401
        });
        if (decoded.role !== "admin") return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Forbidden"
        }, {
            status: 403
        });
        const resolvedParams = await params;
        const id = resolvedParams.id;
        const ok = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["softDeleteById"]("quotations", id);
        if (!ok) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: "Not found"
        }, {
            status: 404
        });
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            success: true
        });
    } catch (error) {
        console.error("Error deleting quotation:", error);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: error.message || "Failed to delete quotation"
        }, {
            status: 500
        });
    }
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__2bee793e._.js.map