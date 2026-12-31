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
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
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
"[project]/src/lib/quotation-pdf.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "generateQuotationPdfBytes",
    ()=>generateQuotationPdfBytes
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/quotation-total.ts [app-route] (ecmascript)");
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
;
const PAGE_W = 595.28; // A4 width pt
const PAGE_H = 841.89; // A4 height pt
const MARGIN_X = 42;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const HEADER_H = 62;
const TOP_Y = PAGE_H - HEADER_H - 26;
const BOTTOM_Y = 46;
const INK = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.07, 0.07, 0.07);
const MUTED = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.35, 0.35, 0.37);
const FAINT = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.58, 0.58, 0.6);
const BLUE = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.016, 0.294, 0.671); // #044bab
const BRIGHT_BLUE = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.145, 0.388, 0.922); // #2563EB
const ORANGE = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.953, 0.435, 0.129); // #F36F21
const BORDER = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.898, 0.906, 0.922); // #e5e7eb
const DARK_BORDER = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.16, 0.16, 0.18);
const ROW_ALT = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.98, 0.98, 0.98);
const WHITE = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(1, 1, 1);
function loadAsset(relPaths) {
    for (const rel of relPaths){
        const full = __TURBOPACK__imported__module__$5b$externals$5d2f$path__$5b$external$5d$__$28$path$2c$__cjs$29$__["default"].join(process.cwd(), rel);
        if (__TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].existsSync(full)) return __TURBOPACK__imported__module__$5b$externals$5d2f$fs__$5b$external$5d$__$28$fs$2c$__cjs$29$__["default"].readFileSync(full);
    }
    return null;
}
function sanitizeText(raw) {
    return String(raw ?? "").replace(/\r\n/g, "\n").replace(/\t/g, "  ").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}
function wrapText(rawText, font, size, maxW) {
    const text = sanitizeText(rawText);
    if (!text.trim()) return [];
    const out = [];
    for (const para of text.split("\n")){
        const words = para.split(/\s+/).filter(Boolean);
        if (!words.length) {
            out.push("");
            continue;
        }
        let line = "";
        for (const w of words){
            const candidate = line ? `${line} ${w}` : w;
            if (font.widthOfTextAtSize(candidate, size) <= maxW) {
                line = candidate;
            } else {
                if (line) out.push(line);
                // Break extra-long unspaced tokens if wider than maxW
                if (font.widthOfTextAtSize(w, size) > maxW) {
                    let chunk = "";
                    for (const ch of w){
                        if (font.widthOfTextAtSize(chunk + ch, size) <= maxW) {
                            chunk += ch;
                        } else {
                            if (chunk) out.push(chunk);
                            chunk = ch;
                        }
                    }
                    line = chunk;
                } else {
                    line = w;
                }
            }
        }
        if (line) out.push(line);
    }
    return out;
}
async function generateQuotationPdfBytes(quotation, client, settings) {
    const doc = await __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PDFDocument"].create();
    doc.registerFontkit(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$pdf$2d$lib$2f$fontkit$2f$dist$2f$fontkit$2e$es$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"]);
    const regBytes = loadAsset([
        "public/fonts/NotoSans-Regular.ttf"
    ]);
    const boldBytes = loadAsset([
        "public/fonts/NotoSans-Bold.ttf"
    ]);
    if (!regBytes || !boldBytes) {
        throw new Error("PDF font files missing in public/fonts/");
    }
    const font = await doc.embedFont(regBytes, {
        subset: true
    });
    const bold = await doc.embedFont(boldBytes, {
        subset: true
    });
    const coverLogoBytes = loadAsset([
        "public/assets/images/Logo_Color_Name_Large.png",
        "src/assets/images/Logo_Color_Name_Large.png"
    ]);
    const headerLogoBytes = loadAsset([
        "public/assets/images/logo-transparent.png",
        "src/assets/images/logo-transparent.png"
    ]);
    const signBytes = loadAsset([
        "public/assets/images/sign.png",
        "src/assets/images/sign.png"
    ]);
    const coverLogo = coverLogoBytes ? await doc.embedPng(coverLogoBytes) : null;
    const headerLogo = headerLogoBytes ? await doc.embedPng(headerLogoBytes) : null;
    const signImg = signBytes ? await doc.embedPng(signBytes) : null;
    const clientName = sanitizeText(client?.businessName || client?.name || quotation?.clientName || "Valued Client");
    const agencyName = sanitizeText(settings?.name || "Pixelate Nest");
    const generatedAt = new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
    const formattedDate = new Date(quotation?.date || Date.now()).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
    const services = Array.isArray(quotation?.services) ? quotation.services : [];
    const scope = Array.isArray(quotation?.scope) ? quotation.scope : [];
    const deliverables = Array.isArray(quotation?.deliverables) ? quotation.deliverables : [];
    const timeline = Array.isArray(quotation?.timeline) ? quotation.timeline : [];
    const modules = Array.isArray(quotation?.modules) ? quotation.modules : [];
    const terms = settings?.terms?.length ? settings.terms : [
        "Payment terms: 50% advance, 50% on completion",
        "Project timeline is subject to timely feedback and approvals",
        "Revisions beyond agreed scope will be charged separately",
        "All deliverables remain property of agency until full payment",
        "Client must provide necessary content and assets on time"
    ];
    const allTerms = [
        ...terms,
        ...Array.isArray(quotation?.customTerms) ? quotation.customTerms : []
    ];
    const prices = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["priceRows"])(quotation);
    const grandTotal = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["quotationTotal"])(quotation);
    // ── Helper to draw standard header on inner pages ──────────────────────────
    const drawHeader = (pg)=>{
        const lineY = PAGE_H - HEADER_H;
        pg.drawRectangle({
            x: 0,
            y: lineY,
            width: PAGE_W,
            height: HEADER_H,
            color: WHITE
        });
        pg.drawLine({
            start: {
                x: 0,
                y: lineY
            },
            end: {
                x: PAGE_W,
                y: lineY
            },
            thickness: 1.5,
            color: BORDER
        });
        if (headerLogo) {
            const h = 32;
            const w = headerLogo.width / headerLogo.height * h;
            pg.drawImage(headerLogo, {
                x: MARGIN_X,
                y: lineY + (HEADER_H - h) / 2,
                width: w,
                height: h
            });
        } else {
            pg.drawText(agencyName, {
                x: MARGIN_X,
                y: lineY + 24,
                size: 13,
                font: bold,
                color: BLUE
            });
        }
        const cText = clientName.toUpperCase();
        const cw = bold.widthOfTextAtSize(cText, 9.5);
        pg.drawText(cText, {
            x: PAGE_W - MARGIN_X - cw,
            y: lineY + 33,
            size: 9.5,
            font: bold,
            color: INK
        });
        const dText = `Generated: ${generatedAt}`;
        const dw = font.widthOfTextAtSize(dText, 8.5);
        pg.drawText(dText, {
            x: PAGE_W - MARGIN_X - dw,
            y: lineY + 20,
            size: 8.5,
            font,
            color: FAINT
        });
    };
    // ── Page 1: Cover ──────────────────────────────────────────────────────────
    const cover = doc.addPage([
        PAGE_W,
        PAGE_H
    ]);
    if (coverLogo) {
        const h = 50;
        const w = coverLogo.width / coverLogo.height * h;
        cover.drawImage(coverLogo, {
            x: 44,
            y: PAGE_H - 36 - h,
            width: w,
            height: h
        });
    }
    // Wordmark centered: Pixelate Nest
    const wmSize = 36;
    const parts = [
        {
            text: "P",
            color: BRIGHT_BLUE
        },
        {
            text: "ixelate ",
            color: INK
        },
        {
            text: "N",
            color: ORANGE
        },
        {
            text: "est",
            color: INK
        }
    ];
    const wmTotalW = parts.reduce((s, p)=>s + bold.widthOfTextAtSize(p.text, wmSize), 0);
    let wmX = (PAGE_W - wmTotalW) / 2;
    let coverY = PAGE_H - 220;
    for (const p of parts){
        cover.drawText(p.text, {
            x: wmX,
            y: coverY,
            size: wmSize,
            font: bold,
            color: p.color
        });
        wmX += bold.widthOfTextAtSize(p.text, wmSize);
    }
    coverY -= 46;
    // Quotation Title (centered)
    const titleLines = wrapText(quotation?.title || "Quotation", bold, 38, 440);
    for (const tl of titleLines.slice(0, 4)){
        const tw = bold.widthOfTextAtSize(tl, 38);
        cover.drawText(tl, {
            x: (PAGE_W - tw) / 2,
            y: coverY,
            size: 38,
            font: bold,
            color: INK
        });
        coverY -= 44;
    }
    if (quotation?.subtitle) {
        coverY -= 4;
        for (const sl of wrapText(quotation.subtitle, font, 12.5, 420).slice(0, 2)){
            const sw = font.widthOfTextAtSize(sl, 12.5);
            cover.drawText(sl, {
                x: (PAGE_W - sw) / 2,
                y: coverY,
                size: 12.5,
                font,
                color: FAINT
            });
            coverY -= 18;
        }
    }
    // Prepared For + Client Name
    const prepY = Math.min(coverY - 70, 260);
    const prepLabel = "Prepared For";
    const plw = font.widthOfTextAtSize(prepLabel, 18);
    cover.drawText(prepLabel, {
        x: (PAGE_W - plw) / 2,
        y: prepY,
        size: 18,
        font,
        color: INK
    });
    let cSize = 28;
    while(bold.widthOfTextAtSize(clientName, cSize) > 460 && cSize > 16)cSize -= 1;
    const cnw = bold.widthOfTextAtSize(clientName, cSize);
    cover.drawText(clientName, {
        x: (PAGE_W - cnw) / 2,
        y: prepY - 38,
        size: cSize,
        font: bold,
        color: INK
    });
    const fdw = font.widthOfTextAtSize(formattedDate, 14);
    cover.drawText(formattedDate, {
        x: (PAGE_W - fdw) / 2,
        y: 46,
        size: 14,
        font,
        color: INK
    });
    // ── Content page state & TOC tracking ──────────────────────────────────────
    let page;
    let y = TOP_Y;
    const innerPages = [];
    const tocEntries = [];
    const newInnerPage = ()=>{
        page = doc.addPage([
            PAGE_W,
            PAGE_H
        ]);
        drawHeader(page);
        innerPages.push(page);
        y = TOP_Y;
    };
    const ensure = (needed)=>{
        if (y - needed < BOTTOM_Y) newInnerPage();
    };
    const currentContentPageNum = ()=>doc.getPageCount() + 1; // +1 reserves Page 2 for TOC
    const drawSectionHead = (title)=>{
        ensure(48);
        page.drawText("SECTION", {
            x: MARGIN_X,
            y,
            size: 8.5,
            font: bold,
            color: ORANGE
        });
        y -= 20;
        page.drawText(title, {
            x: MARGIN_X,
            y,
            size: 18,
            font: bold,
            color: INK
        });
        y -= 18;
    };
    // ── Section: About Us ──────────────────────────────────────────────────────
    newInnerPage();
    tocEntries.push({
        title: "About Us",
        page: currentContentPageNum()
    });
    page.drawText(`About ${agencyName}`, {
        x: MARGIN_X,
        y: y - 4,
        size: 24,
        font: bold,
        color: INK
    });
    y -= 32;
    const intro = "In 2026, Pixelate Nest was founded with a clear mission: to help ambitious brands navigate the digital world with confidence. We started by combining our passions for cinematic storytelling and cutting-edge web technology, creating a single, integrated agency where creative ideas can truly take flight.";
    for (const l of wrapText(intro, font, 10, CONTENT_W)){
        ensure(15);
        page.drawText(l, {
            x: MARGIN_X,
            y,
            size: 10,
            font,
            color: MUTED
        });
        y -= 15;
    }
    y -= 10;
    if (settings?.aboutUs) {
        const abLines = wrapText(settings.aboutUs, font, 10, CONTENT_W - 14);
        ensure(abLines.length * 15 + 12);
        const barTop = y + 9;
        for (const l of abLines){
            page.drawText(l, {
                x: MARGIN_X + 12,
                y,
                size: 10,
                font,
                color: MUTED
            });
            y -= 15;
        }
        page.drawLine({
            start: {
                x: MARGIN_X,
                y: barTop
            },
            end: {
                x: MARGIN_X,
                y: y + 10
            },
            thickness: 2.5,
            color: ORANGE
        });
        y -= 12;
    }
    // Mission / Vision / Goal 3 cards
    const mvg = [
        {
            label: "MISSION",
            text: settings?.mission || "To deliver exceptional digital solutions that exceed client expectations."
        },
        {
            label: "VISION",
            text: settings?.vision || "To be the leading creative digital agency transforming businesses globally."
        },
        {
            label: "GOAL",
            text: settings?.goal || "To empower 1000+ businesses with cutting-edge digital solutions."
        }
    ];
    const cardGap = 10;
    const cardW = (CONTENT_W - cardGap * 2) / 3;
    const mvgWrapped = mvg.map((m)=>({
            label: m.label,
            lines: wrapText(m.text, font, 9, cardW - 20)
        }));
    const maxMvgLines = Math.max(...mvgWrapped.map((m)=>m.lines.length), 2);
    const mvgBoxH = 34 + maxMvgLines * 13 + 10;
    ensure(mvgBoxH + 16);
    mvgWrapped.forEach((m, idx)=>{
        const cx = MARGIN_X + idx * (cardW + cardGap);
        page.drawRectangle({
            x: cx,
            y: y - mvgBoxH,
            width: cardW,
            height: mvgBoxH,
            borderWidth: 1,
            borderColor: DARK_BORDER,
            color: WHITE
        });
        page.drawText(m.label, {
            x: cx + 10,
            y: y - 18,
            size: 8.5,
            font: bold,
            color: INK
        });
        let ly = y - 34;
        for (const l of m.lines){
            page.drawText(l, {
                x: cx + 10,
                y: ly,
                size: 9,
                font,
                color: INK
            });
            ly -= 13;
        }
    });
    y -= mvgBoxH + 18;
    // Contact box
    const contacts = [
        {
            label: "EMAIL",
            value: sanitizeText(settings?.email || "info@pixelatenest.com")
        },
        {
            label: "PHONE",
            value: sanitizeText(settings?.phone || "+91 XXXXXXXXXX")
        },
        {
            label: "ADDRESS",
            value: sanitizeText(settings?.address || "Kala Bhawan, Muzaffarpur, Bihar")
        },
        {
            label: "WEBSITE",
            value: sanitizeText(settings?.website || "www.pixelatenest.com")
        }
    ];
    const contactBoxH = 128;
    ensure(contactBoxH);
    page.drawRectangle({
        x: MARGIN_X,
        y: y - contactBoxH,
        width: CONTENT_W,
        height: contactBoxH,
        borderWidth: 1,
        borderColor: DARK_BORDER,
        color: WHITE
    });
    page.drawLine({
        start: {
            x: MARGIN_X + 14,
            y: y - 14
        },
        end: {
            x: MARGIN_X + 14,
            y: y - 28
        },
        thickness: 2.5,
        color: BLUE
    });
    page.drawText("CONTACT", {
        x: MARGIN_X + 24,
        y: y - 24,
        size: 9.5,
        font: bold,
        color: INK
    });
    contacts.forEach((c, idx)=>{
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = MARGIN_X + 16 + col * ((CONTENT_W - 32) / 2);
        const cy = y - 48 - row * 38;
        page.drawText(c.label, {
            x: cx,
            y: cy,
            size: 8.5,
            font: bold,
            color: INK
        });
        for (const l of wrapText(c.value, font, 9.5, (CONTENT_W - 44) / 2).slice(0, 2)){
            page.drawText(l, {
                x: cx,
                y: cy - 13,
                size: 9.5,
                font,
                color: INK
            });
        }
    });
    // ── Section: Client Information ────────────────────────────────────────────
    newInnerPage();
    tocEntries.push({
        title: "Client Information",
        page: currentContentPageNum()
    });
    drawSectionHead("Client Information");
    const addrLines = client?.address ? wrapText(client.address, font, 9.5, CONTENT_W - 28) : [];
    const infoH = 66 + (addrLines.length ? 22 + addrLines.length * 13 : 0);
    page.drawRectangle({
        x: MARGIN_X,
        y: y - infoH,
        width: CONTENT_W,
        height: infoH,
        borderWidth: 1,
        borderColor: BORDER,
        color: ROW_ALT
    });
    const col3W = (CONTENT_W - 28) / 3;
    [
        {
            label: "CLIENT NAME",
            val: sanitizeText(client?.name || clientName),
            isBold: true
        },
        {
            label: "EMAIL",
            val: sanitizeText(client?.email || "N/A"),
            isBold: false
        },
        {
            label: "PHONE",
            val: sanitizeText(client?.phone || "N/A"),
            isBold: false
        }
    ].forEach((c, idx)=>{
        const cx = MARGIN_X + 14 + idx * col3W;
        page.drawText(c.label, {
            x: cx,
            y: y - 20,
            size: 8,
            font: bold,
            color: INK
        });
        const vLine = wrapText(c.val, c.isBold ? bold : font, 10, col3W - 8)[0] || "N/A";
        page.drawText(vLine, {
            x: cx,
            y: y - 36,
            size: 10,
            font: c.isBold ? bold : font,
            color: INK
        });
    });
    if (addrLines.length) {
        page.drawText("ADDRESS", {
            x: MARGIN_X + 14,
            y: y - 60,
            size: 8,
            font: bold,
            color: INK
        });
        let ay = y - 74;
        for (const al of addrLines){
            page.drawText(al, {
                x: MARGIN_X + 14,
                y: ay,
                size: 9.5,
                font,
                color: INK
            });
            ay -= 13;
        }
    }
    y -= infoH + 20;
    if (quotation?.objective) {
        drawSectionHead("Project Objective");
        for (const l of wrapText(quotation.objective, font, 10, CONTENT_W)){
            ensure(15);
            page.drawText(l, {
                x: MARGIN_X,
                y,
                size: 10,
                font,
                color: MUTED
            });
            y -= 15;
        }
        y -= 14;
    }
    if (quotation?.purpose) {
        drawSectionHead("Purpose");
        for (const l of wrapText(quotation.purpose, font, 10, CONTENT_W)){
            ensure(15);
            page.drawText(l, {
                x: MARGIN_X,
                y,
                size: 10,
                font,
                color: MUTED
            });
            y -= 15;
        }
    }
    // ── Conditional Section: Scope of Work ─────────────────────────────────────
    if (scope.length > 0) {
        newInnerPage();
        tocEntries.push({
            title: "Scope of Work",
            page: currentContentPageNum()
        });
        drawSectionHead("Scope of Work");
        for(let idx = 0; idx < scope.length; idx++){
            const lines = wrapText(scope[idx], font, 9.5, CONTENT_W - 46);
            const rowH = Math.max(26, lines.length * 14 + 12);
            ensure(rowH);
            page.drawRectangle({
                x: MARGIN_X,
                y: y - rowH,
                width: CONTENT_W,
                height: rowH,
                borderWidth: 0.75,
                borderColor: BORDER,
                color: idx % 2 === 0 ? WHITE : ROW_ALT
            });
            page.drawText(`${String(idx + 1).padStart(2, "0")}.`, {
                x: MARGIN_X + 12,
                y: y - 16,
                size: 9.5,
                font: bold,
                color: ORANGE
            });
            let ly = y - 16;
            for (const l of lines){
                page.drawText(l, {
                    x: MARGIN_X + 36,
                    y: ly,
                    size: 9.5,
                    font,
                    color: INK
                });
                ly -= 14;
            }
            y -= rowH;
        }
    }
    // ── Section: Deliverables & Services ───────────────────────────────────────
    newInnerPage();
    tocEntries.push({
        title: "Deliverables & Services",
        page: currentContentPageNum()
    });
    if (deliverables.length > 0) {
        drawSectionHead("Deliverables");
        for(let idx = 0; idx < deliverables.length; idx++){
            const lines = wrapText(deliverables[idx], font, 9.5, CONTENT_W - 40);
            const rowH = Math.max(24, lines.length * 14 + 10);
            ensure(rowH);
            page.drawRectangle({
                x: MARGIN_X,
                y: y - rowH,
                width: CONTENT_W,
                height: rowH,
                borderWidth: 0.75,
                borderColor: BORDER,
                color: idx % 2 === 0 ? WHITE : ROW_ALT
            });
            page.drawText("✓", {
                x: MARGIN_X + 12,
                y: y - 15,
                size: 10,
                font: bold,
                color: ORANGE
            });
            let ly = y - 15;
            for (const l of lines){
                page.drawText(l, {
                    x: MARGIN_X + 28,
                    y: ly,
                    size: 9.5,
                    font,
                    color: INK
                });
                ly -= 14;
            }
            y -= rowH;
        }
        y -= 20;
    }
    // Services are listed by name only; money is shown in the Pricing table below.
    const drawRow = (label, amount, idx)=>{
        const lines = wrapText(label, bold, 9.5, CONTENT_W - (amount ? 130 : 20));
        const rowH = Math.max(26, lines.length * 14 + 12);
        if (y - rowH < BOTTOM_Y) newInnerPage();
        page.drawRectangle({
            x: MARGIN_X,
            y: y - rowH,
            width: CONTENT_W,
            height: rowH,
            borderWidth: 0.5,
            borderColor: BORDER,
            color: idx % 2 === 0 ? WHITE : ROW_ALT
        });
        lines.forEach((line, i)=>page.drawText(line, {
                x: MARGIN_X + 10,
                y: y - 16 - i * 14,
                size: 9.5,
                font: bold,
                color: INK
            }));
        if (amount) page.drawText(amount, {
            x: MARGIN_X + CONTENT_W - bold.widthOfTextAtSize(amount, 9.5) - 10,
            y: y - 16,
            size: 9.5,
            font: bold,
            color: INK
        });
        y -= rowH;
    };
    if (services.length > 0) {
        drawSectionHead("Services");
        services.forEach((item, idx)=>drawRow(item?.serviceName || "Service", null, idx));
        y -= 20;
    }
    if (prices.length > 0) {
        drawSectionHead("Pricing");
        prices.forEach((row, idx)=>drawRow(row.name, `Rs.${row.amount.toLocaleString("en-IN")}`, idx));
        drawRow("GRAND TOTAL", `Rs.${grandTotal.toLocaleString("en-IN")}`, 0);
    }
    // ── Section: Project Timeline ──────────────────────────────────────────────
    newInnerPage();
    tocEntries.push({
        title: "Project Timeline",
        page: currentContentPageNum()
    });
    drawSectionHead("Project Timeline");
    const tPhaseW = 135;
    const tDurW = 95;
    const tDescW = CONTENT_W - tPhaseW - tDurW;
    const drawTimelineHeader = ()=>{
        ensure(28);
        page.drawText("PHASE", {
            x: MARGIN_X + 10,
            y: y - 16,
            size: 9,
            font: bold,
            color: INK
        });
        page.drawText("DESCRIPTION", {
            x: MARGIN_X + tPhaseW + 8,
            y: y - 16,
            size: 9,
            font: bold,
            color: INK
        });
        const dw = bold.widthOfTextAtSize("DURATION", 9);
        page.drawText("DURATION", {
            x: MARGIN_X + CONTENT_W - dw - 10,
            y: y - 16,
            size: 9,
            font: bold,
            color: INK
        });
        page.drawLine({
            start: {
                x: MARGIN_X,
                y: y - 24
            },
            end: {
                x: MARGIN_X + CONTENT_W,
                y: y - 24
            },
            thickness: 1.5,
            color: INK
        });
        y -= 24;
    };
    drawTimelineHeader();
    for(let idx = 0; idx < timeline.length; idx++){
        const item = timeline[idx];
        const pLines = wrapText(item?.phase || "", bold, 9.5, tPhaseW - 16);
        const dLines = wrapText(item?.description || "", font, 9.5, tDescW - 16);
        const durLines = wrapText(item?.duration || "", bold, 9.5, tDurW - 14);
        const maxL = Math.max(pLines.length, dLines.length, durLines.length, 1);
        const rowH = Math.max(26, maxL * 14 + 12);
        if (y - rowH < BOTTOM_Y) {
            newInnerPage();
            drawTimelineHeader();
        }
        page.drawRectangle({
            x: MARGIN_X,
            y: y - rowH,
            width: CONTENT_W,
            height: rowH,
            borderWidth: 0.5,
            borderColor: BORDER,
            color: idx % 2 === 0 ? WHITE : ROW_ALT
        });
        let ly = y - 16;
        for (const pl of pLines){
            page.drawText(pl, {
                x: MARGIN_X + 10,
                y: ly,
                size: 9.5,
                font: bold,
                color: INK
            });
            ly -= 14;
        }
        ly = y - 16;
        for (const dl of dLines){
            page.drawText(dl, {
                x: MARGIN_X + tPhaseW + 8,
                y: ly,
                size: 9.5,
                font,
                color: MUTED
            });
            ly -= 14;
        }
        ly = y - 16;
        for (const dr of durLines){
            const drW = bold.widthOfTextAtSize(dr, 9.5);
            page.drawText(dr, {
                x: MARGIN_X + CONTENT_W - drW - 10,
                y: ly,
                size: 9.5,
                font: bold,
                color: ORANGE
            });
            ly -= 14;
        }
        y -= rowH;
    }
    // ── Conditional Section: Modules & Features ────────────────────────────────
    if (modules.length > 0) {
        newInnerPage();
        tocEntries.push({
            title: "Modules & Features",
            page: currentContentPageNum()
        });
        drawSectionHead("Modules & Features");
        const modGap = 10;
        const modW = (CONTENT_W - modGap) / 2;
        for(let i = 0; i < modules.length; i += 2){
            const pair = modules.slice(i, i + 2);
            const prepared = pair.map((m)=>({
                    nameLines: wrapText(m?.moduleName || "Module", bold, 10, modW - 86),
                    descLines: wrapText(m?.description || "", font, 9, modW - 22),
                    status: sanitizeText(m?.status || "Planned")
                }));
            const maxH = Math.max(...prepared.map((p)=>16 + p.nameLines.length * 14 + p.descLines.length * 13 + 12), 62);
            ensure(maxH + 10);
            prepared.forEach((p, colIdx)=>{
                const mx = MARGIN_X + colIdx * (modW + modGap);
                page.drawRectangle({
                    x: mx,
                    y: y - maxH,
                    width: modW,
                    height: maxH,
                    borderWidth: 1,
                    borderColor: BORDER,
                    color: WHITE
                });
                const badgeBg = p.status === "Completed" ? INK : p.status === "Ongoing" ? BLUE : (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$pdf$2d$lib$2f$es$2f$api$2f$colors$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["rgb"])(0.95, 0.96, 0.97);
                const badgeFg = p.status === "Planned" ? INK : WHITE;
                const stUpper = p.status.toUpperCase();
                const bTextW = bold.widthOfTextAtSize(stUpper, 7.5);
                const badgeW = bTextW + 12;
                page.drawRectangle({
                    x: mx + modW - badgeW - 10,
                    y: y - 22,
                    width: badgeW,
                    height: 15,
                    color: badgeBg
                });
                page.drawText(stUpper, {
                    x: mx + modW - badgeW - 4,
                    y: y - 17,
                    size: 7.5,
                    font: bold,
                    color: badgeFg
                });
                let ly = y - 18;
                for (const nl of p.nameLines){
                    page.drawText(nl, {
                        x: mx + 11,
                        y: ly,
                        size: 10,
                        font: bold,
                        color: INK
                    });
                    ly -= 14;
                }
                ly -= 4;
                for (const dl of p.descLines){
                    page.drawText(dl, {
                        x: mx + 11,
                        y: ly,
                        size: 9,
                        font,
                        color: MUTED
                    });
                    ly -= 13;
                }
            });
            y -= maxH + 10;
        }
    }
    // ── Final Section: Terms & Conditions + Signatures ─────────────────────────
    newInnerPage();
    tocEntries.push({
        title: "Terms & Conditions",
        page: currentContentPageNum()
    });
    const info = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["extraInfo"])(quotation).map((b)=>({
            label: b.label.toUpperCase(),
            lines: wrapText(b.text, font, 9.5, CONTENT_W - 28)
        }));
    if (info.length) {
        drawSectionHead("Additional Information");
        const boxH = 12 + info.reduce((h, b)=>h + 20 + b.lines.length * 14, 0);
        ensure(boxH + 12);
        page.drawRectangle({
            x: MARGIN_X,
            y: y - boxH,
            width: CONTENT_W,
            height: boxH,
            borderWidth: 1,
            borderColor: BORDER,
            color: ROW_ALT
        });
        let by = y - 18;
        for (const b of info){
            page.drawText(b.label, {
                x: MARGIN_X + 14,
                y: by,
                size: 8,
                font: bold,
                color: FAINT
            });
            by -= 14;
            for (const l of b.lines){
                page.drawText(l, {
                    x: MARGIN_X + 14,
                    y: by,
                    size: 9.5,
                    font,
                    color: MUTED
                });
                by -= 14;
            }
            by -= 6;
        }
        y -= boxH + 18;
    }
    drawSectionHead("Terms & Conditions");
    const termEntries = allTerms.map((t, idx)=>({
            num: `${idx + 1}.`,
            lines: wrapText(t, font, 9.5, CONTENT_W - 44)
        }));
    const termsTotalH = 18 + termEntries.reduce((s, e)=>s + Math.max(1, e.lines.length) * 14 + 4, 0);
    ensure(termsTotalH + 140);
    page.drawRectangle({
        x: MARGIN_X,
        y: y - termsTotalH,
        width: CONTENT_W,
        height: termsTotalH,
        borderWidth: 1,
        borderColor: BORDER,
        color: ROW_ALT
    });
    let ty = y - 18;
    for (const te of termEntries){
        page.drawText(te.num, {
            x: MARGIN_X + 14,
            y: ty,
            size: 9.5,
            font: bold,
            color: ORANGE
        });
        for (const l of te.lines){
            page.drawText(l, {
                x: MARGIN_X + 30,
                y: ty,
                size: 9.5,
                font,
                color: MUTED
            });
            ty -= 14;
        }
        ty -= 4;
    }
    // Signature block + footer at bottom of final page
    ensure(150);
    const sigTop = 165;
    page.drawLine({
        start: {
            x: MARGIN_X,
            y: sigTop
        },
        end: {
            x: PAGE_W - MARGIN_X,
            y: sigTop
        },
        thickness: 1.5,
        color: INK
    });
    const colW = (CONTENT_W - 36) / 2;
    if (signImg) {
        const sh = 40;
        const sw = signImg.width / signImg.height * sh;
        page.drawImage(signImg, {
            x: MARGIN_X,
            y: sigTop - 52,
            width: sw,
            height: sh
        });
    }
    const lineY = sigTop - 58;
    page.drawLine({
        start: {
            x: MARGIN_X,
            y: lineY
        },
        end: {
            x: MARGIN_X + colW,
            y: lineY
        },
        thickness: 1,
        color: INK
    });
    page.drawText("AUTHORIZED SIGNATORY", {
        x: MARGIN_X,
        y: lineY - 14,
        size: 8.5,
        font: bold,
        color: INK
    });
    page.drawText(agencyName, {
        x: MARGIN_X,
        y: lineY - 28,
        size: 9,
        font,
        color: MUTED
    });
    const rightX = MARGIN_X + colW + 36;
    page.drawLine({
        start: {
            x: rightX,
            y: lineY
        },
        end: {
            x: PAGE_W - MARGIN_X,
            y: lineY
        },
        thickness: 1,
        color: INK
    });
    page.drawText("CLIENT SIGNATURE", {
        x: rightX,
        y: lineY - 14,
        size: 8.5,
        font: bold,
        color: INK
    });
    page.drawText(clientName, {
        x: rightX,
        y: lineY - 28,
        size: 9,
        font,
        color: MUTED
    });
    page.drawText("Date: __________________", {
        x: rightX,
        y: lineY - 41,
        size: 8,
        font,
        color: FAINT
    });
    // Footer strip
    page.drawLine({
        start: {
            x: MARGIN_X,
            y: 54
        },
        end: {
            x: PAGE_W - MARGIN_X,
            y: 54
        },
        thickness: 0.75,
        color: BORDER
    });
    const ft1 = sanitizeText(settings?.footerText || `© 2026 ${agencyName}. All Rights Reserved.`);
    const ft1W = font.widthOfTextAtSize(ft1, 8.5);
    page.drawText(ft1, {
        x: (PAGE_W - ft1W) / 2,
        y: 40,
        size: 8.5,
        font,
        color: FAINT
    });
    const ft2 = `${sanitizeText(settings?.phone || "+91 84069 12345")} | ${sanitizeText(settings?.email || "support@pixelatenest.com")} | ${sanitizeText(settings?.website || "www.pixelatenest.com")}`;
    const ft2W = font.widthOfTextAtSize(ft2, 8);
    page.drawText(ft2, {
        x: (PAGE_W - ft2W) / 2,
        y: 28,
        size: 8,
        font,
        color: FAINT
    });
    // ── Insert Page 2: Table of Contents ───────────────────────────────────────
    const tocPage = doc.insertPage(1, [
        PAGE_W,
        PAGE_H
    ]);
    drawHeader(tocPage);
    let tocY = TOP_Y - 12;
    tocPage.drawText("CONTENTS", {
        x: MARGIN_X,
        y: tocY,
        size: 9,
        font: bold,
        color: BLUE
    });
    tocY -= 28;
    tocPage.drawText("Table of Contents", {
        x: MARGIN_X,
        y: tocY,
        size: 26,
        font: bold,
        color: INK
    });
    tocY -= 32;
    for(let idx = 0; idx < tocEntries.length; idx++){
        const entry = tocEntries[idx];
        const rowH = 38;
        tocPage.drawRectangle({
            x: MARGIN_X,
            y: tocY - rowH,
            width: CONTENT_W,
            height: rowH,
            borderWidth: 1,
            borderColor: INK,
            color: WHITE
        });
        tocPage.drawRectangle({
            x: MARGIN_X + 12,
            y: tocY - rowH + 8,
            width: 22,
            height: 22,
            borderWidth: 0.75,
            borderColor: BORDER,
            color: WHITE
        });
        const numStr = String(idx + 1).padStart(2, "0");
        tocPage.drawText(numStr, {
            x: MARGIN_X + 17,
            y: tocY - rowH + 15,
            size: 9,
            font: bold,
            color: INK
        });
        tocPage.drawText(entry.title, {
            x: MARGIN_X + 46,
            y: tocY - rowH + 14,
            size: 11,
            font: bold,
            color: INK
        });
        const pStr = String(entry.page);
        const pStrW = bold.widthOfTextAtSize(pStr, 11);
        tocPage.drawText(pStr, {
            x: PAGE_W - MARGIN_X - pStrW - 14,
            y: tocY - rowH + 14,
            size: 11,
            font: bold,
            color: INK
        });
        const dotsStart = MARGIN_X + 54 + bold.widthOfTextAtSize(entry.title, 11);
        const dotsEnd = PAGE_W - MARGIN_X - pStrW - 24;
        if (dotsEnd > dotsStart + 10) {
            tocPage.drawLine({
                start: {
                    x: dotsStart,
                    y: tocY - rowH + 17
                },
                end: {
                    x: dotsEnd,
                    y: tocY - rowH + 17
                },
                thickness: 1,
                dashArray: [
                    2,
                    3
                ],
                color: INK
            });
        }
        tocY -= rowH;
    }
    // ── Draw page numbers on all inner pages (2 .. totalPages) ──────────────────
    const allPages = doc.getPages();
    const totalPages = allPages.length;
    for(let i = 1; i < totalPages; i++){
        const p = allPages[i];
        const label = `${i + 1} / ${totalPages}`;
        const lw = bold.widthOfTextAtSize(label, 8.5);
        p.drawText(label, {
            x: PAGE_W - MARGIN_X - lw,
            y: 16,
            size: 8.5,
            font: bold,
            color: FAINT
        });
    }
    doc.setTitle(`${quotation?.quoteId || "Quotation"} - ${quotation?.title || "Pixelate Nest"}`);
    doc.setAuthor(agencyName);
    return doc.save();
}
}),
"[project]/src/app/api/generate-quotation-pdf/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "POST",
    ()=>POST,
    "dynamic",
    ()=>dynamic,
    "runtime",
    ()=>runtime
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/cached-data.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/require-auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$pdf$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/quotation-pdf.ts [app-route] (ecmascript)");
;
;
;
;
;
;
const runtime = "nodejs";
const dynamic = "force-dynamic";
async function POST(request) {
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAuth"])(request);
    if (auth.error) return auth.error;
    try {
        const { quotationId } = await request.json();
        if (!quotationId) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "quotationId required"
            }, {
                status: 400
            });
        }
        const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
        let quotation = null;
        try {
            quotation = await db.collection("quotations").findOne({
                _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](quotationId)
            });
        } catch  {
            quotation = await db.collection("quotations").findOne({
                _id: quotationId
            });
        }
        if (!quotation) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: "Quotation not found"
            }, {
                status: 404
            });
        }
        let client = null;
        if (quotation.clientId) {
            try {
                client = await db.collection("clients").findOne({
                    _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](quotation.clientId)
                });
            } catch  {
                client = await db.collection("clients").findOne({
                    _id: quotation.clientId
                });
            }
        }
        const settings = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$cached$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getAgencySettings"])() || await db.collection("settings").findOne({});
        const pdfBytes = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$pdf$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["generateQuotationPdfBytes"])(quotation, client, settings);
        const safeTitle = (quotation.title || "Quotation").replace(/[^a-zA-Z0-9-_]/g, "-");
        const filename = `${quotation.quoteId || quotationId}-${safeTitle}.pdf`;
        return new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"](Buffer.from(pdfBytes), {
            status: 200,
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `attachment; filename="${filename}"`,
                "X-Filename": filename,
                "Content-Length": String(pdfBytes.length)
            }
        });
    } catch (e) {
        console.error("generate-quotation-pdf error:", e);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: e.message || "PDF generation failed"
        }, {
            status: 500
        });
    }
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__7311af64._.js.map