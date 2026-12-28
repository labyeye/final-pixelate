module.exports = [
"[externals]/mongodb [external] (mongodb, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("mongodb", () => require("mongodb"));

module.exports = mod;
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [instrumentation] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/account-delete.ts [instrumentation] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "deletable",
    ()=>deletable,
    "hardDelete",
    ()=>hardDelete,
    "listScheduled",
    ()=>listScheduled,
    "preview",
    ()=>preview,
    "productDb",
    ()=>productDb,
    "purgeDue",
    ()=>purgeDue,
    "restore",
    ()=>restore,
    "softDelete",
    ()=>softDelete
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/mongodb [external] (mongodb, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$instrumentation$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/mongodb.ts [instrumentation] (ecmascript)");
;
;
const SPECS = {
    hrms: {
        company: "companies",
        users: "users",
        tenantFields: [
            "company",
            "companyId"
        ],
        userFields: [
            "user",
            "userId"
        ],
        inactive: "inactive",
        employees: {
            col: "employees",
            fields: [
                "employee",
                "employeeId"
            ]
        }
    },
    leads: {
        company: "tenants",
        users: "users",
        tenantFields: [
            "tenantId",
            "tenant",
            "ownerId"
        ],
        userFields: [
            "user",
            "userId"
        ],
        inactive: "suspended"
    },
    gym: {
        company: "tenants",
        users: "users",
        tenantFields: [
            "tenantId",
            "tenant",
            "ownerId"
        ],
        userFields: [
            "user",
            "userId"
        ],
        inactive: "suspended"
    }
};
const deletable = (product)=>product in SPECS;
// Each product connects with its own URI (the same one its backend uses); the database is the one named in that URI.
const URI_ENV = {
    hrms: "NESTHR_MONGO_URI",
    leads: "NESTLEADS_MONGO_URI",
    gym: "NESTGYM_MONGO_URI",
    play: "NESTPLAY_MONGO_URI"
};
const productDb = async (product, _oid)=>{
    const uri = process.env[URI_ENV[product]];
    if (!uri) throw new Error(`Not configured: add ${URI_ENV[product]} to the dashboard .env`);
    const clients = global._acctDelClients ??= {};
    try {
        return (await (clients[product] ??= new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["MongoClient"](uri, {
            serverSelectionTimeoutMS: 8000
        }).connect())).db();
    } catch (e) {
        delete clients[product]; // don't cache a failed connect, or it stays broken after the network is fixed
        throw e;
    }
};
const oidOf = (id)=>{
    if (!/^[a-f0-9]{24}$/.test(id)) throw new Error("Invalid account id");
    return new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](id);
};
const anyOf = (fields, ids)=>fields.map((f)=>({
            [f]: {
                $in: ids
            }
        }));
// Every collection row that belongs to this tenant: by its tenant field, or by one of its employees/logins.
async function scope(db, product, oid) {
    const spec = SPECS[product];
    const ids = [
        oid,
        String(oid)
    ];
    const employees = spec.employees ? (await db.collection(spec.employees.col).find({
        $or: anyOf(spec.tenantFields, ids)
    }, {
        projection: {
            _id: 1
        }
    }).toArray()).map((d)=>d._id) : [];
    const users = await db.collection(spec.users).find({
        $or: anyOf(spec.tenantFields, ids)
    }, {
        projection: {
            _id: 1,
            status: 1
        }
    }).toArray();
    const userIds = users.map((u)=>u._id);
    const or = anyOf(spec.tenantFields, ids);
    if (employees.length && spec.employees) or.push(...anyOf(spec.employees.fields, employees));
    if (userIds.length) or.push(...anyOf(spec.userFields, userIds));
    const cols = (await db.listCollections({}, {
        nameOnly: true
    }).toArray()).map((x)=>x.name).filter((n)=>!n.startsWith("system.") && n !== spec.company);
    return {
        filter: {
            $or: or
        },
        cols,
        users,
        employees: employees.length
    };
}
async function preview(product, id) {
    const oid = oidOf(id);
    const db = await productDb(product, oid);
    const company = await db.collection(SPECS[product].company).findOne({
        _id: oid
    }, {
        projection: {
            name: 1,
            email: 1,
            status: 1
        }
    });
    if (!company) throw new Error("Account not found");
    const s = await scope(db, product, oid);
    const counts = [];
    for (const c of s.cols){
        const n = await db.collection(c).countDocuments(s.filter);
        if (n) counts.push({
            collection: c,
            count: n
        });
    }
    return {
        name: company.name,
        email: company.email,
        logins: s.users.length,
        employees: s.employees,
        counts
    };
}
const audit = async (entry, by)=>(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$instrumentation$5d$__$28$ecmascript$29$__["getDb"])()).collection("account_delete_audit").insertOne({
        at: new Date(),
        by,
        ...entry
    });
async function hardDelete(product, id, confirmName, by) {
    const oid = oidOf(id);
    const db = await productDb(product, oid);
    const spec = SPECS[product];
    const company = await db.collection(spec.company).findOne({
        _id: oid
    }, {
        projection: {
            name: 1,
            email: 1
        }
    });
    if (!company) throw new Error("Account not found");
    if (confirmName.trim() !== String(company.name).trim()) throw new Error("Confirmation name does not match");
    const s = await scope(db, product, oid);
    const deleted = {};
    for (const c of s.cols){
        const r = await db.collection(c).deleteMany(s.filter);
        if (r.deletedCount) deleted[c] = r.deletedCount;
    }
    await db.collection(spec.company).deleteOne({
        _id: oid
    });
    await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$instrumentation$5d$__$28$ecmascript$29$__["getDb"])()).collection("account_deletions").updateMany({
        product,
        accountId: id,
        state: "scheduled"
    }, {
        $set: {
            state: "purged",
            purgedAt: new Date()
        }
    });
    await audit({
        op: "hard-delete",
        product,
        accountId: id,
        name: company.name,
        email: company.email,
        deleted
    }, by);
    return {
        deleted
    };
}
async function softDelete(product, id, confirmName, by) {
    const oid = oidOf(id);
    const db = await productDb(product, oid);
    const spec = SPECS[product];
    const company = await db.collection(spec.company).findOne({
        _id: oid
    });
    if (!company) throw new Error("Account not found");
    if (confirmName.trim() !== String(company.name).trim()) throw new Error("Confirmation name does not match");
    const rec = (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$instrumentation$5d$__$28$ecmascript$29$__["getDb"])()).collection("account_deletions");
    if (await rec.findOne({
        product,
        accountId: id,
        state: "scheduled"
    })) throw new Error("Already scheduled for deletion");
    const ids = [
        oid,
        String(oid)
    ];
    const userQ = {
        $or: anyOf(spec.tenantFields, ids)
    };
    const users = await db.collection(spec.users).find(userQ, {
        projection: {
            _id: 1,
            status: 1
        }
    }).toArray();
    const activeUserIds = users.filter((u)=>u.status !== "inactive").map((u)=>String(u._id));
    const purgeAt = new Date(Date.now() + 30 * 864e5);
    await rec.insertOne({
        product,
        accountId: id,
        name: company.name,
        email: company.email,
        state: "scheduled",
        requestedAt: new Date(),
        purgeAt,
        by,
        prev: {
            companyStatus: company.status,
            activeUserIds
        }
    });
    await db.collection(spec.users).updateMany(userQ, {
        $set: {
            status: "inactive"
        }
    });
    await db.collection(spec.company).updateOne({
        _id: oid
    }, {
        $set: {
            status: spec.inactive
        }
    });
    await audit({
        op: "soft-delete",
        product,
        accountId: id,
        name: company.name,
        purgeAt
    }, by);
    return {
        purgeAt
    };
}
async function restore(product, id, by) {
    const oid = oidOf(id);
    const rec = (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$instrumentation$5d$__$28$ecmascript$29$__["getDb"])()).collection("account_deletions");
    const r = await rec.findOne({
        product,
        accountId: id,
        state: "scheduled"
    });
    if (!r) throw new Error("No scheduled deletion for this account");
    const db = await productDb(product, oid);
    const spec = SPECS[product];
    const prev = r.prev;
    if (prev.activeUserIds.length) await db.collection(spec.users).updateMany({
        _id: {
            $in: prev.activeUserIds.map((x)=>new __TURBOPACK__imported__module__$5b$externals$5d2f$mongodb__$5b$external$5d$__$28$mongodb$2c$__cjs$29$__["ObjectId"](x))
        }
    }, {
        $set: {
            status: "active"
        }
    });
    await db.collection(spec.company).updateOne({
        _id: oid
    }, {
        $set: {
            status: prev.companyStatus ?? "active"
        }
    });
    await rec.updateOne({
        _id: r._id
    }, {
        $set: {
            state: "restored",
            restoredAt: new Date()
        }
    });
    await audit({
        op: "restore",
        product,
        accountId: id,
        name: r.name
    }, by);
}
async function listScheduled(product) {
    const q = {
        state: "scheduled"
    };
    if (product) q.product = product;
    return (await (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$instrumentation$5d$__$28$ecmascript$29$__["getDb"])()).collection("account_deletions").find(q).sort({
        purgeAt: 1
    }).toArray()).map((d)=>({
            product: d.product,
            id: d.accountId,
            name: d.name,
            email: d.email,
            requestedAt: d.requestedAt,
            purgeAt: d.purgeAt,
            by: d.by
        }));
}
async function purgeDue() {
    const rec = (await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$mongodb$2e$ts__$5b$instrumentation$5d$__$28$ecmascript$29$__["getDb"])()).collection("account_deletions");
    const due = await rec.find({
        state: "scheduled",
        purgeAt: {
            $lte: new Date()
        }
    }).toArray();
    for (const d of due){
        try {
            await hardDelete(d.product, d.accountId, String(d.name), "auto-purge (30 days)");
        } catch (e) {
            await rec.updateOne({
                _id: d._id
            }, {
                $set: {
                    lastError: e.message,
                    lastErrorAt: new Date()
                }
            });
        }
    }
    return due.length;
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__986a3f95._.js.map