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
 * - `LruCache`: O(1) get/set with TTL eviction via Map insertion order.
 */ __turbopack_context__.s([
    "LruCache",
    ()=>LruCache,
    "RingBuffer",
    ()=>RingBuffer,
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
                createdAt: -1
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
                createdAt: -1
            }
        },
        {
            collection: "tasks",
            index: {
                assigneeId: 1,
                createdAt: -1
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
        }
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
        client = new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["MongoClient"](uri);
        clientPromise = client.connect();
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
"[externals]/geoip-lite [external] (geoip-lite, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("geoip-lite", () => require("geoip-lite"));

module.exports = mod;
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/app/api/telemetry/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "OPTIONS",
    ()=>OPTIONS,
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [app-route] (ecmascript)");
;
;
// Public ingest for web + mobile telemetry (page views, heartbeats, crashes).
const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
};
const TYPES = new Set([
    "page",
    "ping",
    "crash"
]);
const PLATFORMS = new Set([
    "web",
    "android",
    "ios"
]);
const s = (v, n)=>typeof v === "string" ? v.slice(0, n) : "";
const safeDecode = (v)=>{
    try {
        return decodeURIComponent(v);
    } catch  {
        return v;
    }
};
// Visitor IP + approximate location, only ever attached to web events the browser
// flagged consent:true (cookie banner "Accept"). CDN geo headers win over the local DB.
function visitor(req) {
    const h = req.headers;
    const ip = (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "").trim().slice(0, 64);
    let country = h.get("cf-ipcountry") || h.get("x-vercel-ip-country") || "";
    let region = h.get("x-vercel-ip-country-region") || "";
    let city = h.get("x-vercel-ip-city") || "";
    if (ip && !city) {
        // Lazy + guarded: a missing geoip data file must not take the whole endpoint down.
        let g = null;
        try {
            g = __turbopack_context__.r("[externals]/geoip-lite [external] (geoip-lite, cjs)").lookup(ip);
        } catch  {}
        if (g) ({ country, region, city } = {
            country: g.country,
            region: g.region,
            city: g.city
        });
    }
    return {
        ip,
        country: s(country, 2),
        region: s(region, 40),
        city: s(safeDecode(city), 60)
    };
}
let indexed = false;
async function ensureIndexes(col) {
    if (indexed) return;
    indexed = true;
    // 90-day retention keeps the collection bounded.
    await col.createIndex({
        ts: 1
    }, {
        expireAfterSeconds: 90 * 86400
    });
    await col.createIndex({
        platform: 1,
        type: 1,
        ts: -1
    });
}
async function OPTIONS() {
    return new __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"](null, {
        status: 204,
        headers: CORS
    });
}
async function POST(req) {
    try {
        // text/plain body so navigator.sendBeacon needs no CORS preflight.
        const raw = (await req.text()).slice(0, 100_000);
        const body = JSON.parse(raw);
        const list = (Array.isArray(body?.events) ? body.events : []).slice(0, 25);
        const now = new Date();
        const geo = visitor(req);
        const docs = list.filter((e)=>TYPES.has(e?.type) && PLATFORMS.has(e?.platform) && e?.sid && e?.uid).map((e)=>({
                sid: s(e.sid, 64),
                uid: s(e.uid, 64),
                platform: e.platform,
                type: e.type,
                v: s(e.v, 24),
                device: s(e.device, 80),
                os: s(e.os, 40),
                page: s(e.page, 200),
                msg: s(e.msg, 300),
                stack: s(e.stack, 2000),
                fatal: !!e.fatal,
                ts: now,
                // consented web visitors only
                ...e.type === "page" && e.consent === true && e.platform === "web" ? {
                    ...geo,
                    ref: s(e.ref, 300),
                    qs: s(e.qs, 300),
                    lang: s(e.lang, 20),
                    tz: s(e.tz, 60),
                    screen: s(e.screen, 16)
                } : {}
            }));
        if (docs.length) {
            const col = (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])()).collection("telemetry_events");
            await ensureIndexes(col);
            await col.insertMany(docs);
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            ok: true,
            n: docs.length
        }, {
            headers: CORS
        });
    } catch  {
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            ok: false
        }, {
            status: 400,
            headers: CORS
        });
    }
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__d27395dc._.js.map