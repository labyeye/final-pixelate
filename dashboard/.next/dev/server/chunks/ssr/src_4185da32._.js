module.exports = [
"[project]/src/lib/quotation-total.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/src/app/(crm)/quotations/[id]/view/page.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>QuotationViewPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$styled$2d$jsx$2f$style$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/styled-jsx/style.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$skeletons$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/ui/skeletons.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/quotation-total.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2d$fetch$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/api-fetch.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/ui/button.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$printer$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Printer$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/printer.js [app-ssr] (ecmascript) <export default as Printer>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$square$2d$pen$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Edit$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/square-pen.js [app-ssr] (ecmascript) <export default as Edit>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$target$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Target$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/target.js [app-ssr] (ecmascript) <export default as Target>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$eye$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Eye$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/eye.js [app-ssr] (ecmascript) <export default as Eye>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$rocket$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Rocket$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/rocket.js [app-ssr] (ecmascript) <export default as Rocket>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$square$2d$check$2d$big$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__CheckSquare$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/square-check-big.js [app-ssr] (ecmascript) <export default as CheckSquare>");
"use client";
;
;
;
;
;
;
;
;
;
// ─── Page Header (appears on every inner page) ────────────────────────────────
function PageHeader({ clientName, generatedAt }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        style: {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "64px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 48px",
            background: "#fff",
            zIndex: 10
        },
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                src: "/assets/images/Logo_Color_Name_Large.png",
                alt: "Pixelate Nest",
                style: {
                    height: "65px",
                    objectFit: "cover",
                    marginTop: "36px"
                }
            }, void 0, false, {
                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                lineNumber: 36,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                style: {
                    textAlign: "right",
                    lineHeight: 1.3,
                    marginTop: "36px"
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            fontSize: "15px",
                            fontWeight: "700",
                            color: "#111"
                        },
                        children: clientName
                    }, void 0, false, {
                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                        lineNumber: 42,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            fontSize: "15px",
                            color: "#000",
                            marginTop: "2px"
                        },
                        children: generatedAt
                    }, void 0, false, {
                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                        lineNumber: 45,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                lineNumber: 41,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
        lineNumber: 21,
        columnNumber: 5
    }, this);
}
// ─── Page Number ──────────────────────────────────────────────────────────────
function PageNumber({ num, total }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        style: {
            position: "absolute",
            bottom: "16px",
            right: "48px",
            fontSize: "10px",
            fontWeight: "600",
            color: "#bbb",
            letterSpacing: "0.05em"
        },
        children: [
            "Page: ",
            num,
            "/",
            total
        ]
    }, void 0, true, {
        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
        lineNumber: 56,
        columnNumber: 5
    }, this);
}
// ─── Section heading ──────────────────────────────────────────────────────────
function SectionHeading({ children }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        style: {
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: "16px",
            borderLeft: "4px solid #044bab",
            paddingLeft: "12px",
            marginTop: "40px"
        },
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
            style: {
                fontSize: "15px",
                fontWeight: "900",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "#111"
            },
            children: children
        }, void 0, false, {
            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
            lineNumber: 86,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
        lineNumber: 75,
        columnNumber: 5
    }, this);
}
function QuotationViewPage() {
    const params = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useParams"])();
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const id = params.id;
    const [quotation, setQuotation] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [settings, setSettings] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [client, setClient] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(true);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!id) return;
        (async ()=>{
            try {
                const [qRes, sRes] = await Promise.all([
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2d$fetch$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/quotations/${id}`),
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2d$fetch$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])("/api/settings")
                ]);
                if (!qRes.ok) throw new Error("Failed to fetch quotation");
                const qData = await qRes.json();
                setQuotation(qData);
                if (sRes.ok) setSettings(await sRes.json());
                if (qData.clientId) {
                    const cRes = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2d$fetch$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/clients/${qData.clientId}`);
                    if (cRes.ok) setClient(await cRes.json());
                }
            } catch (error) {
                console.error("Error loading quotation:", error);
            } finally{
                setLoading(false);
            }
        })();
    }, [
        id
    ]);
    if (loading) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$skeletons$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["PageSkeleton"], {}, void 0, false, {
            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
            lineNumber: 137,
            columnNumber: 7
        }, this);
    }
    if (!quotation) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "flex items-center justify-center min-h-screen",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "text-lg font-black text-red-600 uppercase",
                children: "Quotation not found"
            }, void 0, false, {
                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                lineNumber: 144,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
            lineNumber: 143,
            columnNumber: 7
        }, this);
    }
    const clientName = client?.businessName || client?.name || "Valued Client";
    const generatedAt = new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
    const formattedDate = new Date(quotation.date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
    const grandTotal = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["quotationTotal"])(quotation);
    // Build TOC entries and total page count
    // P1=Cover, P2=TOC, P3=About, P4=Client Info
    let totalPages = 4;
    if (quotation.scope && quotation.scope.length > 0) totalPages++; // P5
    totalPages++; // P5/6: Deliverables+Services
    totalPages++; // P6/7: Timeline
    if (quotation.modules && quotation.modules.length > 0) totalPages++; // P7/8
    totalPages++; // PLast: Terms+Signature
    const tocEntries = [];
    let pg = 3; // starts after cover(1) and toc(2)
    tocEntries.push({
        title: "About Us",
        page: pg++
    });
    tocEntries.push({
        title: "Client Information",
        page: pg++
    });
    if (quotation.scope && quotation.scope.length > 0) tocEntries.push({
        title: "Scope of Work",
        page: pg++
    });
    tocEntries.push({
        title: "Deliverables & Services",
        page: pg++
    });
    tocEntries.push({
        title: "Project Timeline",
        page: pg++
    });
    if (quotation.modules && quotation.modules.length > 0) tocEntries.push({
        title: "Modules & Features",
        page: pg++
    });
    tocEntries.push({
        title: "Terms, Notes & Signature",
        page: pg++
    });
    let pageCounter = 0;
    const nextPage = ()=>++pageCounter;
    const pageStyle = {
        position: "relative",
        boxSizing: "border-box",
        padding: "80px 48px 52px"
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "jsx-26c22e284166fc7c" + " " + "print:hidden fixed top-4 right-4 z-50 flex gap-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                        onClick: ()=>{
                            const editId = quotation._id || quotation.id || id;
                            router.push(`/quotations/create?edit=${editId}`);
                        },
                        size: "lg",
                        variant: "outline",
                        className: "shadow-lg border-2 border-black font-black",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$square$2d$pen$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Edit$3e$__["Edit"], {
                                className: "mr-2 h-4 w-4"
                            }, void 0, false, {
                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 208,
                                columnNumber: 11
                            }, this),
                            " Edit"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                        lineNumber: 198,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                        onClick: ()=>window.print(),
                        size: "lg",
                        className: "shadow-lg bg-[#111] text-white hover:bg-[#333] border-2 border-black font-black",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$printer$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Printer$3e$__["Printer"], {
                                className: "mr-2 h-4 w-4"
                            }, void 0, false, {
                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 215,
                                columnNumber: 11
                            }, this),
                            " Print / Download PDF"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                        lineNumber: 210,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                lineNumber: 197,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "jsx-26c22e284166fc7c" + " " + "print-area min-h-screen bg-white",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "jsx-26c22e284166fc7c" + " " + "max-w-[210mm] mx-auto",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            style: {
                                position: "relative",
                                height: "100vh",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "flex-start",
                                background: "#fff",
                                padding: "160px 64px 0",
                                boxSizing: "border-box"
                            },
                            className: "jsx-26c22e284166fc7c" + " " + "print-page",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    style: {
                                        position: "absolute",
                                        top: "36px",
                                        left: "48px"
                                    },
                                    className: "jsx-26c22e284166fc7c",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                        src: "/assets/images/Logo_Color_Name_Large.png",
                                        alt: "Pixelate Nest",
                                        style: {
                                            height: "65px",
                                            objectFit: "contain"
                                        },
                                        className: "jsx-26c22e284166fc7c"
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 238,
                                        columnNumber: 15
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                    lineNumber: 237,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    style: {
                                        textAlign: "center",
                                        maxWidth: "500px"
                                    },
                                    className: "jsx-26c22e284166fc7c",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            style: {
                                                fontSize: "50px",
                                                fontWeight: "500",
                                                marginTop: "30px",
                                                marginBottom: "8px",
                                                letterSpacing: "0.03em"
                                            },
                                            className: "jsx-26c22e284166fc7c",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        color: "#2563EB"
                                                    },
                                                    className: "jsx-26c22e284166fc7c",
                                                    children: "P"
                                                }, void 0, false, {
                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 257,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        color: "#111"
                                                    },
                                                    className: "jsx-26c22e284166fc7c",
                                                    children: "ixelate "
                                                }, void 0, false, {
                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 258,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        color: "#F36F21"
                                                    },
                                                    className: "jsx-26c22e284166fc7c",
                                                    children: "N"
                                                }, void 0, false, {
                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 259,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        color: "#111"
                                                    },
                                                    className: "jsx-26c22e284166fc7c",
                                                    children: "est"
                                                }, void 0, false, {
                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 260,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                            lineNumber: 248,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                            style: {
                                                fontSize: "67px",
                                                fontWeight: "600",
                                                color: "#111",
                                                lineHeight: 1.0,
                                                letterSpacing: "-0.03em",
                                                margin: "0 0 40px 0"
                                            },
                                            className: "jsx-26c22e284166fc7c",
                                            children: quotation.title || "Quotation"
                                        }, void 0, false, {
                                            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                            lineNumber: 264,
                                            columnNumber: 15
                                        }, this),
                                        quotation.subtitle && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            style: {
                                                fontSize: "15px",
                                                color: "#888",
                                                marginBottom: "32px",
                                                fontWeight: "400"
                                            },
                                            className: "jsx-26c22e284166fc7c",
                                            children: quotation.subtitle
                                        }, void 0, false, {
                                            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                            lineNumber: 278,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            style: {
                                                fontSize: "28px",
                                                color: "#000",
                                                fontWeight: "500",
                                                marginTop: "180px",
                                                letterSpacing: "0.08em",
                                                marginBottom: "8px"
                                            },
                                            className: "jsx-26c22e284166fc7c",
                                            children: "Prepared For"
                                        }, void 0, false, {
                                            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                            lineNumber: 291,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            style: {
                                                fontSize: "45px",
                                                fontWeight: "600",
                                                color: "#111",
                                                letterSpacing: "-0.01em",
                                                margin: 0
                                            },
                                            className: "jsx-26c22e284166fc7c",
                                            children: clientName
                                        }, void 0, false, {
                                            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                            lineNumber: 304,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                    lineNumber: 246,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    style: {
                                        position: "absolute",
                                        bottom: "44px",
                                        left: 0,
                                        right: 0,
                                        textAlign: "center"
                                    },
                                    className: "jsx-26c22e284166fc7c",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        style: {
                                            fontSize: "20px",
                                            color: "#000",
                                            fontWeight: "500",
                                            letterSpacing: "0.06em"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: formattedDate
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 327,
                                        columnNumber: 15
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                    lineNumber: 318,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                            lineNumber: 222,
                            columnNumber: 11
                        }, this),
                        (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh"
                                },
                                className: "jsx-26c22e284166fc7c" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 348,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            marginBottom: "40px"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    fontSize: "11px",
                                                    fontWeight: "700",
                                                    color: "#044bab",
                                                    letterSpacing: "0.15em",
                                                    textTransform: "uppercase",
                                                    marginBottom: "10px",
                                                    marginTop: "20px"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: "Contents"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 352,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                                style: {
                                                    fontSize: "36px",
                                                    fontWeight: "900",
                                                    color: "#111",
                                                    letterSpacing: "-0.02em",
                                                    margin: 0
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: "Table of Contents"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 365,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 351,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "0"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: tocEntries.map((entry, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    display: "flex",
                                                    alignItems: "center",
                                                    padding: "14px 14px",
                                                    border: "1px solid #000"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            width: "32px",
                                                            height: "32px",
                                                            background: "#fff",
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                            fontSize: "11px",
                                                            fontWeight: "900",
                                                            color: "#000",
                                                            flexShrink: 0,
                                                            marginRight: "16px"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: String(idx + 1).padStart(2, "0")
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 393,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        style: {
                                                            flex: 1,
                                                            fontSize: "14px",
                                                            fontWeight: "700",
                                                            color: "#111"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: entry.title
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 411,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            flex: 1,
                                                            borderBottom: "2px dotted #000",
                                                            margin: "0 12px",
                                                            height: "1px"
                                                        },
                                                        className: "jsx-26c22e284166fc7c"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 422,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        style: {
                                                            fontSize: "13px",
                                                            fontWeight: "900",
                                                            color: "#111",
                                                            minWidth: "20px",
                                                            textAlign: "right"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: entry.page
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 431,
                                                        columnNumber: 23
                                                    }, this)
                                                ]
                                            }, idx, true, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 383,
                                                columnNumber: 21
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 379,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 446,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 344,
                                columnNumber: 15
                            }, this);
                        })(),
                        (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    background: "#fff",
                                    color: "#000",
                                    minHeight: "100vh"
                                },
                                className: "jsx-26c22e284166fc7c" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 464,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        style: {
                                            fontSize: "28px",
                                            fontWeight: "900",
                                            color: "#fff",
                                            textTransform: "uppercase",
                                            letterSpacing: "-0.01em",
                                            marginBottom: "4px"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: settings?.name || "Pixelate Nest"
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 465,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        style: {
                                            fontSize: "36px",
                                            fontWeight: "900",
                                            color: "#111",
                                            letterSpacing: "-0.02em",
                                            marginBottom: "30px",
                                            margin: 0
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            "About Pixelate Nest",
                                            " "
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 478,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "jsx-26c22e284166fc7c",
                                        children: "In 2026, Pixelate Nest was founded with a clear mission: to help ambitious brands navigate the digital world with confidence. We started by combining our passions for cinematic storytelling and cutting-edge web technology, creating a single, integrated agency where creative ideas can truly take flight. Today, we partner with clients to build everything from high-performance websites to compelling video campaigns. At every step, you get access to a dedicated team with the strategic insights and technical expertise needed to turn your vision into a powerful digital asset."
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 490,
                                        columnNumber: 17
                                    }, this),
                                    settings?.aboutUs && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            marginBottom: "28px"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    borderLeft: "3px solid #F36F21",
                                                    paddingLeft: "12px",
                                                    marginBottom: "10px"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        fontSize: "11px",
                                                        fontWeight: "700",
                                                        textTransform: "uppercase",
                                                        letterSpacing: "0.1em",
                                                        color: "#aaa"
                                                    },
                                                    className: "jsx-26c22e284166fc7c",
                                                    children: "About Us"
                                                }, void 0, false, {
                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 512,
                                                    columnNumber: 23
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 505,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                style: {
                                                    fontSize: "13px",
                                                    color: "#ccc",
                                                    lineHeight: "1.7"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: settings.aboutUs
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 524,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 504,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            display: "grid",
                                            gridTemplateColumns: "1fr 1fr 1fr",
                                            gap: "12px",
                                            marginBottom: "28px",
                                            marginTop: "20px"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            {
                                                label: "Mission",
                                                Icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$target$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Target$3e$__["Target"],
                                                text: settings?.mission || "To deliver exceptional digital solutions that exceed client expectations."
                                            },
                                            {
                                                label: "Vision",
                                                Icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$eye$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Eye$3e$__["Eye"],
                                                text: settings?.vision || "To be the leading creative digital agency transforming businesses globally."
                                            },
                                            {
                                                label: "Goal",
                                                Icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$rocket$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Rocket$3e$__["Rocket"],
                                                text: settings?.goal || "To empower 1000+ businesses with cutting-edge digital solutions."
                                            }
                                        ].map(({ label, Icon, text })=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    background: "#fff",
                                                    border: "1px solid #2a2a2a",
                                                    padding: "16px"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            display: "flex",
                                                            alignItems: "center",
                                                            gap: "8px",
                                                            marginBottom: "8px"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Icon, {
                                                                size: 14,
                                                                color: "#044bab",
                                                                className: "jsx-26c22e284166fc7c"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 584,
                                                                columnNumber: 25
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                style: {
                                                                    fontSize: "11px",
                                                                    fontWeight: "700",
                                                                    textTransform: "uppercase",
                                                                    letterSpacing: "0.1em",
                                                                    color: "#000"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: label
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 585,
                                                                columnNumber: 25
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 576,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                        style: {
                                                            fontSize: "12px",
                                                            color: "#000",
                                                            lineHeight: "1.6"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: text
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 597,
                                                        columnNumber: 23
                                                    }, this)
                                                ]
                                            }, label, true, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 568,
                                                columnNumber: 21
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 536,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            border: "1px solid #2a2a2a",
                                            padding: "20px"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    borderLeft: "3px solid #044bab",
                                                    paddingLeft: "12px",
                                                    marginBottom: "14px"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        fontSize: "11px",
                                                        fontWeight: "700",
                                                        textTransform: "uppercase",
                                                        letterSpacing: "0.1em",
                                                        color: "#000"
                                                    },
                                                    className: "jsx-26c22e284166fc7c",
                                                    children: "Contact"
                                                }, void 0, false, {
                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 618,
                                                    columnNumber: 21
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 611,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    display: "grid",
                                                    gridTemplateColumns: "1fr 1fr",
                                                    gap: "16px",
                                                    fontSize: "13px"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: [
                                                    {
                                                        label: "Email",
                                                        value: settings?.email || "info@pixelatenest.com"
                                                    },
                                                    {
                                                        label: "Phone",
                                                        value: settings?.phone || "+91 XXXXXXXXXX"
                                                    },
                                                    {
                                                        label: "Address",
                                                        value: settings?.address || "Kala Bhawan, Muzaffarpur, Bihar"
                                                    },
                                                    {
                                                        label: "Website",
                                                        value: settings?.website || "www.pixelatenest.com"
                                                    }
                                                ].map(({ label, value })=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    fontSize: "13px",
                                                                    fontWeight: "700",
                                                                    textTransform: "uppercase",
                                                                    letterSpacing: "0.1em",
                                                                    color: "#000",
                                                                    marginBottom: "3px"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: label
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 659,
                                                                columnNumber: 25
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    color: "#000",
                                                                    fontWeight: "400",
                                                                    fontSize: "13px"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: value
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 671,
                                                                columnNumber: 25
                                                            }, this)
                                                        ]
                                                    }, label, true, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 658,
                                                        columnNumber: 23
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 630,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 610,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 684,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 455,
                                columnNumber: 15
                            }, this);
                        })(),
                        (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh"
                                },
                                className: "jsx-26c22e284166fc7c" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 697,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        style: {
                                            marginBottom: "28px"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Client Information"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 700,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    border: "1px solid #e5e7eb",
                                                    padding: "24px",
                                                    background: "#fafafa"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    style: {
                                                        display: "grid",
                                                        gridTemplateColumns: "1fr 1fr 1fr",
                                                        gap: "20px"
                                                    },
                                                    className: "jsx-26c22e284166fc7c",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: "jsx-26c22e284166fc7c",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontSize: "10px",
                                                                        fontWeight: "700",
                                                                        textTransform: "uppercase",
                                                                        letterSpacing: "0.1em",
                                                                        color: "#000",
                                                                        marginBottom: "4px"
                                                                    },
                                                                    className: "jsx-26c22e284166fc7c",
                                                                    children: "Client Name"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 716,
                                                                    columnNumber: 25
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontSize: "15px",
                                                                        fontWeight: "900",
                                                                        color: "#111"
                                                                    },
                                                                    className: "jsx-26c22e284166fc7c",
                                                                    children: client?.name || "N/A"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 728,
                                                                    columnNumber: 25
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                            lineNumber: 715,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: "jsx-26c22e284166fc7c",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontSize: "10px",
                                                                        fontWeight: "700",
                                                                        textTransform: "uppercase",
                                                                        letterSpacing: "0.1em",
                                                                        color: "#000",
                                                                        marginBottom: "4px"
                                                                    },
                                                                    className: "jsx-26c22e284166fc7c",
                                                                    children: "Email"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 739,
                                                                    columnNumber: 25
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontWeight: "600",
                                                                        color: "#333",
                                                                        fontSize: "13px"
                                                                    },
                                                                    className: "jsx-26c22e284166fc7c",
                                                                    children: client?.email || "N/A"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 751,
                                                                    columnNumber: 25
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                            lineNumber: 738,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: "jsx-26c22e284166fc7c",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontSize: "10px",
                                                                        fontWeight: "700",
                                                                        textTransform: "uppercase",
                                                                        letterSpacing: "0.1em",
                                                                        color: "#000",
                                                                        marginBottom: "4px"
                                                                    },
                                                                    className: "jsx-26c22e284166fc7c",
                                                                    children: "Phone"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 762,
                                                                    columnNumber: 25
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontWeight: "600",
                                                                        color: "#333",
                                                                        fontSize: "13px"
                                                                    },
                                                                    className: "jsx-26c22e284166fc7c",
                                                                    children: client?.phone || "N/A"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 774,
                                                                    columnNumber: 25
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                            lineNumber: 761,
                                                            columnNumber: 23
                                                        }, this),
                                                        client?.address && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            style: {
                                                                gridColumn: "span 3"
                                                            },
                                                            className: "jsx-26c22e284166fc7c",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontSize: "10px",
                                                                        fontWeight: "700",
                                                                        textTransform: "uppercase",
                                                                        letterSpacing: "0.1em",
                                                                        color: "#000",
                                                                        marginBottom: "4px"
                                                                    },
                                                                    className: "jsx-26c22e284166fc7c",
                                                                    children: "Address"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 786,
                                                                    columnNumber: 27
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontWeight: "600",
                                                                        color: "#000",
                                                                        fontSize: "13px"
                                                                    },
                                                                    className: "jsx-26c22e284166fc7c",
                                                                    children: client.address
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 798,
                                                                    columnNumber: 27
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                            lineNumber: 785,
                                                            columnNumber: 25
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 708,
                                                    columnNumber: 21
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 701,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 699,
                                        columnNumber: 17
                                    }, this),
                                    quotation.objective && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        style: {
                                            marginBottom: "24px"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Project Objective"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 815,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                style: {
                                                    fontSize: "14px",
                                                    color: "#444",
                                                    lineHeight: "1.8",
                                                    whiteSpace: "pre-wrap"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: quotation.objective
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 816,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 814,
                                        columnNumber: 19
                                    }, this),
                                    quotation.purpose && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        style: {
                                            marginBottom: "24px"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Purpose"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 830,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                style: {
                                                    fontSize: "14px",
                                                    color: "#444",
                                                    lineHeight: "1.8",
                                                    whiteSpace: "pre-wrap"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: quotation.purpose
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 831,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 829,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 843,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 693,
                                columnNumber: 15
                            }, this);
                        })(),
                        quotation.scope && quotation.scope.length > 0 && (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh"
                                },
                                className: "jsx-26c22e284166fc7c" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 858,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Scope of Work"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 863,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    border: "1px solid #e5e7eb"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: quotation.scope.map((item, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            display: "flex",
                                                            alignItems: "flex-start",
                                                            gap: "14px",
                                                            padding: "13px 16px",
                                                            borderBottom: idx < quotation.scope.length - 1 ? "1px solid #f0f0f0" : "none",
                                                            background: idx % 2 === 0 ? "#fff" : "#fafafa"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                style: {
                                                                    fontSize: "11px",
                                                                    fontWeight: "900",
                                                                    color: "#F36F21",
                                                                    minWidth: "24px",
                                                                    marginTop: "1px"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: [
                                                                    String(idx + 1).padStart(2, "0"),
                                                                    "."
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 880,
                                                                columnNumber: 27
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                style: {
                                                                    fontSize: "13px",
                                                                    color: "#333",
                                                                    lineHeight: "1.7"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: item
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 891,
                                                                columnNumber: 27
                                                            }, this)
                                                        ]
                                                    }, idx, true, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 866,
                                                        columnNumber: 25
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 864,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 862,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 904,
                                        columnNumber: 19
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 854,
                                columnNumber: 17
                            }, this);
                        })(),
                        (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh"
                                },
                                className: "jsx-26c22e284166fc7c" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 917,
                                        columnNumber: 17
                                    }, this),
                                    quotation.deliverables && quotation.deliverables.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        style: {
                                            marginBottom: "32px"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Deliverables"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 922,
                                                columnNumber: 23
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    border: "1px solid #e5e7eb"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: quotation.deliverables.map((item, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            display: "flex",
                                                            alignItems: "flex-start",
                                                            gap: "12px",
                                                            padding: "11px 16px",
                                                            borderBottom: idx < quotation.deliverables.length - 1 ? "1px solid #f0f0f0" : "none",
                                                            background: idx % 2 === 0 ? "#fff" : "#fafafa"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$square$2d$check$2d$big$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__CheckSquare$3e$__["CheckSquare"], {
                                                                size: 14,
                                                                color: "#F36F21",
                                                                style: {
                                                                    marginTop: "2px",
                                                                    flexShrink: 0
                                                                }
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 939,
                                                                columnNumber: 29
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                style: {
                                                                    fontSize: "13px",
                                                                    color: "#333",
                                                                    lineHeight: "1.6"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: item
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 944,
                                                                columnNumber: 29
                                                            }, this)
                                                        ]
                                                    }, idx, true, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 925,
                                                        columnNumber: 27
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 923,
                                                columnNumber: 23
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 921,
                                        columnNumber: 21
                                    }, this),
                                    quotation.services && quotation.services.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Services"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 961,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                                style: {
                                                    fontSize: "13px",
                                                    margin: 0,
                                                    padding: 0,
                                                    listStyle: "none"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: quotation.services.map((item, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                        style: {
                                                            padding: "9px 14px",
                                                            borderBottom: "1px solid #ddd",
                                                            fontWeight: 600,
                                                            color: "#111"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: item.serviceName
                                                    }, idx, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 964,
                                                        columnNumber: 21
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 962,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 960,
                                        columnNumber: 15
                                    }, this),
                                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["priceRows"])(quotation).length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Pricing"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 971,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("table", {
                                                style: {
                                                    width: "100%",
                                                    borderCollapse: "collapse",
                                                    fontSize: "13px"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tbody", {
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["priceRows"])(quotation).map((row, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                                                                style: {
                                                                    borderBottom: "1px solid #ddd"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                        style: {
                                                                            padding: "11px 14px",
                                                                            fontWeight: 600,
                                                                            color: "#111"
                                                                        },
                                                                        className: "jsx-26c22e284166fc7c",
                                                                        children: row.name
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 976,
                                                                        columnNumber: 25
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                        style: {
                                                                            padding: "11px 14px",
                                                                            textAlign: "right",
                                                                            fontWeight: 700,
                                                                            color: "#111"
                                                                        },
                                                                        className: "jsx-26c22e284166fc7c",
                                                                        children: [
                                                                            "Rs.",
                                                                            row.amount.toLocaleString("en-IN")
                                                                        ]
                                                                    }, void 0, true, {
                                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 977,
                                                                        columnNumber: 25
                                                                    }, this)
                                                                ]
                                                            }, idx, true, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 975,
                                                                columnNumber: 23
                                                            }, this))
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 973,
                                                        columnNumber: 19
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tfoot", {
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                                                            style: {
                                                                borderTop: "2px solid #111"
                                                            },
                                                            className: "jsx-26c22e284166fc7c",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                    style: {
                                                                        padding: "13px 14px",
                                                                        fontWeight: 900,
                                                                        textTransform: "uppercase"
                                                                    },
                                                                    className: "jsx-26c22e284166fc7c",
                                                                    children: "Grand Total"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 983,
                                                                    columnNumber: 23
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                    style: {
                                                                        padding: "13px 14px",
                                                                        textAlign: "right",
                                                                        fontWeight: 900,
                                                                        fontSize: "18px"
                                                                    },
                                                                    className: "jsx-26c22e284166fc7c",
                                                                    children: [
                                                                        "Rs.",
                                                                        grandTotal.toLocaleString("en-IN")
                                                                    ]
                                                                }, void 0, true, {
                                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 984,
                                                                    columnNumber: 23
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                            lineNumber: 982,
                                                            columnNumber: 21
                                                        }, this)
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 981,
                                                        columnNumber: 19
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 972,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 970,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 990,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 913,
                                columnNumber: 15
                            }, this);
                        })(),
                        (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh"
                                },
                                className: "jsx-26c22e284166fc7c" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1003,
                                        columnNumber: 17
                                    }, this),
                                    quotation.timeline && quotation.timeline.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Project Timeline"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1006,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("table", {
                                                style: {
                                                    width: "100%",
                                                    borderCollapse: "collapse",
                                                    fontSize: "13px"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("thead", {
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                                                            style: {
                                                                background: "#044bab",
                                                                color: "#fff"
                                                            },
                                                            className: "jsx-26c22e284166fc7c",
                                                            children: [
                                                                "Phase",
                                                                "Description",
                                                                "Duration"
                                                            ].map((h, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                                                    style: {
                                                                        padding: "11px 14px",
                                                                        textAlign: i === 2 ? "right" : "left",
                                                                        fontSize: "10px",
                                                                        fontWeight: "700",
                                                                        textTransform: "uppercase",
                                                                        letterSpacing: "0.08em"
                                                                    },
                                                                    className: "jsx-26c22e284166fc7c",
                                                                    children: h
                                                                }, h, false, {
                                                                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 1017,
                                                                    columnNumber: 29
                                                                }, this))
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                            lineNumber: 1015,
                                                            columnNumber: 25
                                                        }, this)
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1014,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tbody", {
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: quotation.timeline.map((item, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                                                                style: {
                                                                    background: idx % 2 === 0 ? "#fff" : "#fafafa",
                                                                    border: "1px solid #000"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                        style: {
                                                                            padding: "11px 14px",
                                                                            fontWeight: "700",
                                                                            color: "#111"
                                                                        },
                                                                        className: "jsx-26c22e284166fc7c",
                                                                        children: item.phase
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1042,
                                                                        columnNumber: 29
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                        style: {
                                                                            padding: "11px 14px",
                                                                            color: "#555"
                                                                        },
                                                                        className: "jsx-26c22e284166fc7c",
                                                                        children: item.description
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1051,
                                                                        columnNumber: 29
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                        style: {
                                                                            padding: "11px 14px",
                                                                            textAlign: "right",
                                                                            fontWeight: "700",
                                                                            color: "#111"
                                                                        },
                                                                        className: "jsx-26c22e284166fc7c",
                                                                        children: item.duration
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1054,
                                                                        columnNumber: 29
                                                                    }, this)
                                                                ]
                                                            }, idx, true, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1035,
                                                                columnNumber: 27
                                                            }, this))
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1033,
                                                        columnNumber: 23
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1007,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1005,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1070,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 999,
                                columnNumber: 15
                            }, this);
                        })(),
                        quotation.modules && quotation.modules.length > 0 && (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh"
                                },
                                className: "jsx-26c22e284166fc7c" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1085,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Modules & Features"
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1090,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    display: "grid",
                                                    gridTemplateColumns: "1fr 1fr",
                                                    gap: "12px"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: quotation.modules.map((mod, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            border: "1px solid #000",
                                                            padding: "16px",
                                                            background: "#fafafa"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    display: "flex",
                                                                    justifyContent: "space-between",
                                                                    alignItems: "flex-start",
                                                                    marginBottom: "8px"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        style: {
                                                                            fontWeight: "800",
                                                                            fontSize: "13px",
                                                                            color: "#111"
                                                                        },
                                                                        className: "jsx-26c22e284166fc7c",
                                                                        children: mod.moduleName
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1115,
                                                                        columnNumber: 29
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        style: {
                                                                            fontSize: "9px",
                                                                            fontWeight: "700",
                                                                            padding: "3px 8px",
                                                                            background: mod.status === "Completed" ? "#111" : mod.status === "Ongoing" ? "#F36F21" : "#e5e7eb",
                                                                            color: mod.status === "Completed" || mod.status === "Ongoing" ? "#fff" : "#000",
                                                                            textTransform: "uppercase",
                                                                            letterSpacing: "0.06em"
                                                                        },
                                                                        className: "jsx-26c22e284166fc7c",
                                                                        children: mod.status
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1124,
                                                                        columnNumber: 29
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1107,
                                                                columnNumber: 27
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                                style: {
                                                                    fontSize: "12px",
                                                                    color: "#666",
                                                                    lineHeight: "1.5"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: mod.description
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1147,
                                                                columnNumber: 27
                                                            }, this)
                                                        ]
                                                    }, idx, true, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1099,
                                                        columnNumber: 25
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1091,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1089,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1160,
                                        columnNumber: 19
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 1081,
                                columnNumber: 17
                            }, this);
                        })(),
                        (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh",
                                    display: "flex",
                                    flexDirection: "column"
                                },
                                className: "jsx-26c22e284166fc7c" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1178,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            flex: 1
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["extraInfo"])(quotation).length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                                style: {
                                                    marginBottom: "24px"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                        children: "Additional Information"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1183,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            border: "1px solid #e5e7eb",
                                                            padding: "20px",
                                                            background: "#fafafa"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["extraInfo"])(quotation).map((b)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    marginBottom: "14px"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                        style: {
                                                                            fontSize: "10px",
                                                                            fontWeight: "700",
                                                                            textTransform: "uppercase",
                                                                            letterSpacing: "0.1em",
                                                                            color: "#aaa",
                                                                            marginBottom: "5px"
                                                                        },
                                                                        className: "jsx-26c22e284166fc7c",
                                                                        children: b.label
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1193,
                                                                        columnNumber: 29
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                                        style: {
                                                                            fontSize: "13px",
                                                                            color: "#444",
                                                                            lineHeight: "1.7",
                                                                            whiteSpace: "pre-wrap"
                                                                        },
                                                                        className: "jsx-26c22e284166fc7c",
                                                                        children: b.text
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1205,
                                                                        columnNumber: 29
                                                                    }, this)
                                                                ]
                                                            }, b.label, true, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1192,
                                                                columnNumber: 27
                                                            }, this))
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1184,
                                                        columnNumber: 23
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1182,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                                style: {
                                                    marginBottom: "24px"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                        children: "Terms & Conditions"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1222,
                                                        columnNumber: 21
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            border: "1px solid #e5e7eb",
                                                            padding: "20px",
                                                            background: "#fafafa"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: (settings?.terms && settings.terms.length > 0 ? settings.terms : [
                                                            "Payment terms: 50% advance, 50% on completion",
                                                            "Project timeline is subject to timely feedback and approvals",
                                                            "Revisions beyond agreed scope will be charged separately",
                                                            "All deliverables remain property of Pixelate Nest until full payment",
                                                            "Client must provide necessary content and assets on time"
                                                        ]).concat(quotation.customTerms || []).map((term, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    display: "flex",
                                                                    gap: "12px",
                                                                    marginBottom: "10px",
                                                                    fontSize: "13px",
                                                                    color: "#444"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        style: {
                                                                            fontWeight: "900",
                                                                            color: "#F36F21",
                                                                            minWidth: "20px",
                                                                            fontSize: "12px"
                                                                        },
                                                                        className: "jsx-26c22e284166fc7c",
                                                                        children: [
                                                                            idx + 1,
                                                                            "."
                                                                        ]
                                                                    }, void 0, true, {
                                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1250,
                                                                        columnNumber: 27
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        style: {
                                                                            lineHeight: "1.6"
                                                                        },
                                                                        className: "jsx-26c22e284166fc7c",
                                                                        children: term
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1260,
                                                                        columnNumber: 27
                                                                    }, this)
                                                                ]
                                                            }, idx, true, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1240,
                                                                columnNumber: 25
                                                            }, this))
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1223,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1221,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1180,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            borderTop: "1px solid #e5e7eb",
                                            paddingTop: "24px",
                                            display: "grid",
                                            gridTemplateColumns: "1fr 1fr",
                                            gap: "40px",
                                            marginBottom: "24px"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "jsx-26c22e284166fc7c",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                                        src: "/assets/images/sign.png",
                                                        alt: "Authorized Signature",
                                                        style: {
                                                            height: "60px",
                                                            objectFit: "contain",
                                                            marginBottom: "8px",
                                                            display: "block"
                                                        },
                                                        className: "jsx-26c22e284166fc7c"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1279,
                                                        columnNumber: 21
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            borderTop: "1.5px solid #111",
                                                            paddingTop: "8px"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    fontSize: "11px",
                                                                    fontWeight: "700",
                                                                    textTransform: "uppercase",
                                                                    letterSpacing: "0.08em",
                                                                    color: "#111"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: "Authorized Signatory"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1295,
                                                                columnNumber: 23
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    fontSize: "11px",
                                                                    color: "#888",
                                                                    marginTop: "2px"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: settings?.name || "Kalahanu Tech Studios LLP"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1306,
                                                                columnNumber: 23
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1289,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1278,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "jsx-26c22e284166fc7c",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            height: "60px",
                                                            marginBottom: "8px"
                                                        },
                                                        className: "jsx-26c22e284166fc7c"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1318,
                                                        columnNumber: 21
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            borderTop: "1.5px solid #111",
                                                            paddingTop: "8px"
                                                        },
                                                        className: "jsx-26c22e284166fc7c",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    fontSize: "11px",
                                                                    fontWeight: "700",
                                                                    textTransform: "uppercase",
                                                                    letterSpacing: "0.08em",
                                                                    color: "#111"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: "Client Signature"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1325,
                                                                columnNumber: 23
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    fontSize: "11px",
                                                                    color: "#888",
                                                                    marginTop: "2px"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: clientName
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1336,
                                                                columnNumber: 23
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    fontSize: "10px",
                                                                    color: "#bbb",
                                                                    marginTop: "4px"
                                                                },
                                                                className: "jsx-26c22e284166fc7c",
                                                                children: "Date: __________________"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1345,
                                                                columnNumber: 23
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1319,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1317,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1268,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            borderTop: "1px solid #f0f0f0",
                                            paddingTop: "12px",
                                            textAlign: "center"
                                        },
                                        className: "jsx-26c22e284166fc7c",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    fontSize: "11px",
                                                    color: "#888",
                                                    fontWeight: "500"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: settings?.footerText || `© 2026 ${settings?.name || "Kalahanu Tech Studios LLP"}. All Rights Reserved.`
                                            }, void 0, false, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1366,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    fontSize: "10px",
                                                    color: "#bbb",
                                                    marginTop: "4px"
                                                },
                                                className: "jsx-26c22e284166fc7c",
                                                children: [
                                                    settings?.phone || "+91 84069 12345",
                                                    "  | ",
                                                    " ",
                                                    settings?.email || "support@pixelatenest.com",
                                                    " ",
                                                    " |  ",
                                                    settings?.website || "www.pixelatenest.com"
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1376,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1359,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1389,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 1169,
                                columnNumber: 15
                            }, this);
                        })()
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                    lineNumber: 220,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/app/(crm)/quotations/[id]/view/page.tsx",
                lineNumber: 219,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$styled$2d$jsx$2f$style$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                id: "26c22e284166fc7c",
                children: "@media print{*{print-color-adjust:exact!important;-webkit-print-color-adjust:exact!important}body{margin:0!important;padding:0!important}header,nav,aside,[class*=sidebar],[class*=navbar]{display:none!important}.print-area{max-width:none;margin:0;padding:0}.print-page{page-break-before:always;page-break-inside:avoid}@page{size:A4;margin:0}}"
            }, void 0, false, void 0, this)
        ]
    }, void 0, true);
}
}),
];

//# sourceMappingURL=src_4185da32._.js.map