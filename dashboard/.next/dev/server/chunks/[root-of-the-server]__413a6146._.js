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
"[externals]/mongodb [external] (mongodb, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("mongodb", () => require("mongodb"));

module.exports = mod;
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
    return conn.db(name);
}
async function closeMongoClient() {
    if (!client) return;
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
"[project]/src/lib/product-config.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
<tr><td style="padding:4px 36px 10px"><p style="margin:0 0 12px;font-size:13px;letter-spacing:1.5px;color:${navy};font-weight:bold">GETTING STARTED</p>
<table cellpadding="0" cellspacing="0" width="100%">${step(1, "Open your welcome card to see your account details.")}${step(2, `Sign in on the ${p} web app, or install the mobile app from the card.`)}${step(3, "Change your password after your first sign-in.")}</table></td></tr>
<tr><td style="padding:6px 36px 30px;font-size:13px;line-height:1.7;color:#777">The card link stays valid for 7 days. Need a hand? Simply reply to this email and our team will help you.</td></tr>
<tr><td bgcolor="${navy}" align="center" style="padding:20px;font-size:12px;line-height:1.7;color:#a9bde0">&copy; 2026 Kalahanu Tech Studios LLP &middot; Pixelate Nest<br>Crafting Digital Experiences</td></tr>
</table></td></tr></table></body></html>`;
}
async function sendMail(to, product, name, company, cardUrl, cert, file) {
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
            company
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
        run(()=>sendMail(a.email, a.product, a.name, a.company, cardUrl, cert, file)),
        a.phone?.replace(/\D/g, "") ? run(()=>sendWhatsApp(a.phone, a.product, a.name, cardUrl, cert, file)) : Promise.resolve("skipped: no phone")
    ]);
    return {
        email,
        whatsapp
    };
}
}),
"[project]/src/app/api/product-accounts/[product]/[[...path]]/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/require-auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$product$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/product-config.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$welcome$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/welcome.ts [app-route] (ecmascript)");
;
;
;
;
// Proxy to <product backend>/api/crm/accounts/*  (list, create, edit, subscription, users). Only those shapes pass.
const ALLOWED = /^(|[a-f0-9]{24}|[a-f0-9]{24}\/(subscription|users|credits)|users\/[a-f0-9]{24})$/;
async function proxy(request, { params }) {
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAuth"])(request);
    if (auth.error) return auth.error;
    const { product, path: parts } = await params;
    const path = (parts ?? []).join("/");
    const p = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$product$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["productConfig"])(product);
    if (!p || !ALLOWED.test(path)) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        success: false,
        error: "Not found"
    }, {
        status: 404
    });
    if (!p.url || !p.secret) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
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
        const res = await fetch(`${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$product$2d$config$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["backendRoot"])(p.url)}/api/crm/accounts${path ? `/${path}` : ""}${search}`, {
            method: request.method,
            headers: {
                "x-api-key": p.secret,
                "Content-Type": "application/json"
            },
            body: reqText,
            cache: "no-store"
        });
        const data = await res.json().catch(()=>null);
        if (!res.ok || !data) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            success: false,
            error: data?.message ?? `Backend returned ${res.status} (is the latest backend deployed?)`
        }, {
            status: res.status || 502
        });
        if (request.method === "POST" && !path && data.email && data.password) {
            const b = JSON.parse(reqText || "{}");
            data.welcome = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$welcome$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sendWelcome"])({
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
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(data, {
            status: res.status
        });
    } catch (e) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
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

//# sourceMappingURL=%5Broot-of-the-server%5D__413a6146._.js.map