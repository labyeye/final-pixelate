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
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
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
async function getClients(projection) {
    const col = await getCollection("clients");
    return col.find({}, {
        projection
    }).collation({
        locale: "en",
        strength: 2
    }).sort({
        name: 1
    }).toArray();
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
    const col = await getCollection("services");
    return col.find().collation({
        locale: "en",
        strength: 2
    }).sort({
        name: 1
    }).toArray();
}
async function createService(service) {
    const col = await getCollection("services");
    const res = await col.insertOne({
        ...service,
        createdAt: new Date()
    });
    return {
        ...service,
        _id: res.insertedId
    };
}
async function getInventory() {
    const col = await getCollection("inventory");
    return col.find().sort({
        createdAt: -1,
        _id: -1
    }).toArray();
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
    const col = await getCollection("inventory");
    for (const it of items){
        try {
            const id = it.inventoryId || it._id || it.id;
            const qty = Number(it.quantity || 0);
            if (!id || qty === 0) continue;
            const hex24 = typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
            const filter = hex24 ? {
                _id: new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id)
            } : {
                id
            };
            const doc = await col.findOne(filter);
            if (!doc) continue;
            const current = Number(doc.quantityAvailable || 0);
            const next = direction === "decrement" ? current - qty : current + qty;
            const status = next > 0 ? "Available" : "Booked";
            await col.updateOne(filter, {
                $set: {
                    quantityAvailable: next,
                    status,
                    updatedAt: new Date()
                }
            });
        } catch (e) {
            console.error("Error adjusting inventory", e);
        }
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
    const invoices = await col.find({}).sort({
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
    for (const inv of invoices){
        const padded = String(counter).padStart(4, "0");
        const invoiceNo = `${prefix}${padded}`;
        await col.updateOne({
            _id: inv._id
        }, {
            $set: {
                invoiceNo
            }
        });
        counter++;
    }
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
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/created-by.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "creator",
    ()=>creator
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/services.ts [app-route] (ecmascript)");
;
async function creator(auth) {
    const id = String(auth.decoded?.id || "");
    const user = id ? await __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findById"]("users", id).catch(()=>null) : null;
    return {
        createdBy: id,
        createdByName: String(user?.name || user?.email || "")
    };
}
}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/journey-helpers.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/audit.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "writeAuditLog",
    ()=>writeAuditLog
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [app-route] (ecmascript)");
;
async function writeAuditLog(input) {
    const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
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
}
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/action-logger.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "logProjectAction",
    ()=>logProjectAction,
    "resolveActor",
    ()=>resolveActor
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$audit$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/audit.ts [app-route] (ecmascript)");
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
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$audit$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["writeAuditLog"])({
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
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/project-flow.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$action$2d$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/action-logger.ts [app-route] (ecmascript)");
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
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$action$2d$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logProjectAction"])(db, {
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
"[project]/Desktop/Projects/final-pixelate/dashboard/src/app/api/projects/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$created$2d$by$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/created-by.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/services.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$journey$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/journey-helpers.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/require-auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$action$2d$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/action-logger.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$project$2d$flow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/project-flow.ts [app-route] (ecmascript)");
(async ()=>{})();
;
;
;
;
;
;
;
;
async function GET(request) {
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAuth"])(request);
    if (auth.error) return auth.error;
    try {
        const [col, clientCol, usersCol] = await Promise.all([
            __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getCollection"]("projects"),
            __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getCollection"]("clients"),
            __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getCollection"]("users")
        ]);
        const [items, clients, teamMembers] = await Promise.all([
            // brandLogo is base64 (MBs per project): the list never shows it, edit loads it via /api/projects/[id]
            col.find({}, {
                projection: {
                    brandLogo: 0
                }
            }).sort({
                createdAt: -1,
                _id: -1
            }).toArray(),
            clientCol.find({}, {
                projection: {
                    name: 1
                }
            }).toArray(),
            usersCol.find({
                jobRole: {
                    $exists: true
                }
            }, {
                projection: {
                    name: 1
                }
            }).toArray()
        ]);
        const enrichedItems = items.map((project)=>{
            let enriched = {
                ...project
            };
            if (project.clientId || project.client) {
                const clientId = project.clientId || project.client;
                const clientIdStr = String(clientId);
                const clientDoc = clients.find((c)=>{
                    const cId = String(c._id || c.id || "");
                    return cId === clientIdStr;
                });
                if (clientDoc) {
                    enriched.clientName = clientDoc.name;
                }
            }
            if (Array.isArray(project.assignees) && project.assignees.length > 0) {
                enriched.assignees = project.assignees.map((assignee)=>{
                    const assigneeId = String(assignee.id ?? assignee);
                    const teamMember = teamMembers.find((t)=>{
                        const tId = String(t._id || t.id || "");
                        return tId === assigneeId;
                    });
                    return {
                        ...assignee,
                        name: teamMember?.name || assignee.name || "—"
                    };
                });
            }
            return enriched;
        });
        const me = auth.decoded;
        const visible = me.role === "client" ? enrichedItems.filter((p)=>me.clientId && String(p.clientId) === String(me.clientId))// team, payouts and internal notes are not for the client
        .map(({ assignees, workflowSteps, createdBy, ...p })=>p) : enrichedItems;
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(visible, {
            headers: {
                "Cache-Control": "private, max-age=30, stale-while-revalidate=60"
            }
        });
    } catch (e) {
        console.error("GET /api/projects error:", e);
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: e.message || String(e)
        }, {
            status: 500
        });
    }
}
async function POST(request) {
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$require$2d$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAuth"])(request);
    if (auth.error) return auth.error;
    try {
        const body = await request.json();
        const col = await __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$services$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getCollection"]("projects");
        const toInsert = {
            ...body,
            createdAt: new Date(),
            ...await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$created$2d$by$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["creator"])(auth)
        };
        const res = await col.insertOne(toInsert);
        const created = {
            ...toInsert,
            _id: res.insertedId
        };
        try {
            const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
            const projectId = String(res.insertedId);
            const actor = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$action$2d$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["resolveActor"])(db, auth.decoded);
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$action$2d$logger$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logProjectAction"])(db, {
                projectId,
                projectTitle: created.title,
                clientId: String(created.clientId ?? created.client ?? ""),
                clientName: created.clientName,
                action: "project_created",
                stage: "Intake",
                stepKey: "project_created",
                stepLabel: "Project Intake & Brief Recorded",
                mode: "manual",
                actor,
                details: `Created project "${created.title || "Untitled"}"`,
                after: {
                    status: created.status || "BACKLOG",
                    amount: created.amount ?? 0
                }
            });
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$project$2d$flow$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["syncProjectFlow"])(db, created, actor, true);
            const existing = await db.collection("journey_events").findOne({
                "metadata.projectId": projectId,
                type: "project_update"
            });
            if (!existing) {
                await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$journey$2d$helpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createProjectJourneyEvent"])(db, projectId, created, "created");
            }
        } catch (journeyErr) {
            console.error("Failed to auto-create journey event for project:", journeyErr);
        }
        const db = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getDb"])();
        const latest = await db.collection("projects").findOne({
            _id: res.insertedId
        });
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(latest || created, {
            status: 201
        });
    } catch (e) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: e.message || String(e)
        }, {
            status: 500
        });
    }
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__392d774e._.js.map