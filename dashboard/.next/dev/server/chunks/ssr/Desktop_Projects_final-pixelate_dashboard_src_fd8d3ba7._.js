module.exports = [
"[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/quotation-total.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/**
 * Priced rows of a quotation. Prices live in the Pricing Breakdown (lineItems);
 * older quotations priced their services instead, so those are the fallback.
 */ __turbopack_context__.s([
    "priceRows",
    ()=>priceRows,
    "quotationTotal",
    ()=>quotationTotal
]);
function priceRows(q) {
    const lines = (q?.lineItems || []).map((l)=>({
            name: String(l?.name || "").trim() || "Project cost",
            amount: Number(l?.total) || 0
        })).filter((r)=>r.amount > 0);
    if (lines.length) return lines;
    return (q?.services || []).map((s)=>({
            name: String(s?.serviceName || "Service"),
            amount: (Number(s?.price) || 0) * (Number(s?.qty) || 1)
        })).filter((r)=>r.amount > 0);
}
const quotationTotal = (q)=>priceRows(q).reduce((sum, r)=>sum + r.amount, 0);
}),
"[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>QuotationViewPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$styled$2d$jsx$2f$style$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/styled-jsx/style.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/quotation-total.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$api$2d$fetch$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/lib/api-fetch.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/next/navigation.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/src/components/ui/button.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$printer$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Printer$3e$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/lucide-react/dist/esm/icons/printer.js [app-ssr] (ecmascript) <export default as Printer>");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$square$2d$pen$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Edit$3e$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/lucide-react/dist/esm/icons/square-pen.js [app-ssr] (ecmascript) <export default as Edit>");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$target$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Target$3e$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/lucide-react/dist/esm/icons/target.js [app-ssr] (ecmascript) <export default as Target>");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$eye$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Eye$3e$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/lucide-react/dist/esm/icons/eye.js [app-ssr] (ecmascript) <export default as Eye>");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$rocket$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Rocket$3e$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/lucide-react/dist/esm/icons/rocket.js [app-ssr] (ecmascript) <export default as Rocket>");
var __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$square$2d$check$2d$big$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__CheckSquare$3e$__ = __turbopack_context__.i("[project]/Desktop/Projects/final-pixelate/dashboard/node_modules/lucide-react/dist/esm/icons/square-check-big.js [app-ssr] (ecmascript) <export default as CheckSquare>");
"use client";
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
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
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
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                src: "/assets/images/Logo_Color_Name_Large.png",
                alt: "Pixelate Nest",
                style: {
                    height: "65px",
                    objectFit: "cover",
                    marginTop: "36px"
                }
            }, void 0, false, {
                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                lineNumber: 35,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                style: {
                    textAlign: "right",
                    lineHeight: 1.3,
                    marginTop: "36px"
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            fontSize: "15px",
                            fontWeight: "700",
                            color: "#111"
                        },
                        children: clientName
                    }, void 0, false, {
                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                        lineNumber: 41,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            fontSize: "15px",
                            color: "#000",
                            marginTop: "2px"
                        },
                        children: generatedAt
                    }, void 0, false, {
                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                        lineNumber: 44,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                lineNumber: 40,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
        lineNumber: 20,
        columnNumber: 5
    }, this);
}
// ─── Page Number ──────────────────────────────────────────────────────────────
function PageNumber({ num, total }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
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
        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
        lineNumber: 55,
        columnNumber: 5
    }, this);
}
// ─── Section heading ──────────────────────────────────────────────────────────
function SectionHeading({ children }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        style: {
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: "16px",
            borderLeft: "4px solid #044bab",
            paddingLeft: "12px",
            marginTop: "40px"
        },
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
            style: {
                fontSize: "15px",
                fontWeight: "900",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "#111"
            },
            children: children
        }, void 0, false, {
            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
            lineNumber: 85,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
        lineNumber: 74,
        columnNumber: 5
    }, this);
}
function QuotationViewPage() {
    const params = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useParams"])();
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const id = params.id;
    const [quotation, setQuotation] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [settings, setSettings] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [client, setClient] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(true);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!id) return;
        (async ()=>{
            try {
                const [qRes, sRes] = await Promise.all([
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$api$2d$fetch$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/quotations/${id}`),
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$api$2d$fetch$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])("/api/settings")
                ]);
                if (!qRes.ok) throw new Error("Failed to fetch quotation");
                const qData = await qRes.json();
                setQuotation(qData);
                if (sRes.ok) setSettings(await sRes.json());
                if (qData.clientId) {
                    const cRes = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$api$2d$fetch$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/clients/${qData.clientId}`);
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
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "flex items-center justify-center min-h-screen",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "text-lg font-black tracking-widest uppercase",
                children: "Loading quotation..."
            }, void 0, false, {
                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                lineNumber: 137,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
            lineNumber: 136,
            columnNumber: 7
        }, this);
    }
    if (!quotation) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "flex items-center justify-center min-h-screen",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "text-lg font-black text-red-600 uppercase",
                children: "Quotation not found"
            }, void 0, false, {
                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                lineNumber: 147,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
            lineNumber: 146,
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
    const grandTotal = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["quotationTotal"])(quotation);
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
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "jsx-cd5f1628dfc1fc40" + " " + "print:hidden fixed top-4 right-4 z-50 flex gap-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                        onClick: ()=>{
                            const editId = quotation._id || quotation.id || id;
                            router.push(`/quotations/create?edit=${editId}`);
                        },
                        size: "lg",
                        variant: "outline",
                        className: "shadow-lg border-2 border-black font-black",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$square$2d$pen$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Edit$3e$__["Edit"], {
                                className: "mr-2 h-4 w-4"
                            }, void 0, false, {
                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 211,
                                columnNumber: 11
                            }, this),
                            " Edit"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                        lineNumber: 201,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                        onClick: ()=>window.print(),
                        size: "lg",
                        className: "shadow-lg bg-[#111] text-white hover:bg-[#333] border-2 border-black font-black",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$printer$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Printer$3e$__["Printer"], {
                                className: "mr-2 h-4 w-4"
                            }, void 0, false, {
                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 218,
                                columnNumber: 11
                            }, this),
                            " Print / Download PDF"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                        lineNumber: 213,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                lineNumber: 200,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "jsx-cd5f1628dfc1fc40" + " " + "print-area min-h-screen bg-white",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "jsx-cd5f1628dfc1fc40" + " " + "max-w-[210mm] mx-auto",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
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
                            className: "jsx-cd5f1628dfc1fc40" + " " + "print-page",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    style: {
                                        position: "absolute",
                                        top: "36px",
                                        left: "48px"
                                    },
                                    className: "jsx-cd5f1628dfc1fc40",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                        src: "/assets/images/Logo_Color_Name_Large.png",
                                        alt: "Pixelate Nest",
                                        style: {
                                            height: "65px",
                                            objectFit: "contain"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40"
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 241,
                                        columnNumber: 15
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                    lineNumber: 240,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    style: {
                                        textAlign: "center",
                                        maxWidth: "500px"
                                    },
                                    className: "jsx-cd5f1628dfc1fc40",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            style: {
                                                fontSize: "50px",
                                                fontWeight: "500",
                                                marginTop: "30px",
                                                marginBottom: "8px",
                                                letterSpacing: "0.03em"
                                            },
                                            className: "jsx-cd5f1628dfc1fc40",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        color: "#2563EB"
                                                    },
                                                    className: "jsx-cd5f1628dfc1fc40",
                                                    children: "P"
                                                }, void 0, false, {
                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 260,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        color: "#111"
                                                    },
                                                    className: "jsx-cd5f1628dfc1fc40",
                                                    children: "ixelate "
                                                }, void 0, false, {
                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 261,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        color: "#F36F21"
                                                    },
                                                    className: "jsx-cd5f1628dfc1fc40",
                                                    children: "N"
                                                }, void 0, false, {
                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 262,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        color: "#111"
                                                    },
                                                    className: "jsx-cd5f1628dfc1fc40",
                                                    children: "est"
                                                }, void 0, false, {
                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 263,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                            lineNumber: 251,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                            style: {
                                                fontSize: "67px",
                                                fontWeight: "600",
                                                color: "#111",
                                                lineHeight: 1.0,
                                                letterSpacing: "-0.03em",
                                                margin: "0 0 40px 0"
                                            },
                                            className: "jsx-cd5f1628dfc1fc40",
                                            children: quotation.title || "Quotation"
                                        }, void 0, false, {
                                            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                            lineNumber: 267,
                                            columnNumber: 15
                                        }, this),
                                        quotation.subtitle && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            style: {
                                                fontSize: "15px",
                                                color: "#888",
                                                marginBottom: "32px",
                                                fontWeight: "400"
                                            },
                                            className: "jsx-cd5f1628dfc1fc40",
                                            children: quotation.subtitle
                                        }, void 0, false, {
                                            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                            lineNumber: 281,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            style: {
                                                fontSize: "28px",
                                                color: "#000",
                                                fontWeight: "500",
                                                marginTop: "180px",
                                                letterSpacing: "0.08em",
                                                marginBottom: "8px"
                                            },
                                            className: "jsx-cd5f1628dfc1fc40",
                                            children: "Prepared For"
                                        }, void 0, false, {
                                            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                            lineNumber: 294,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            style: {
                                                fontSize: "45px",
                                                fontWeight: "600",
                                                color: "#111",
                                                letterSpacing: "-0.01em",
                                                margin: 0
                                            },
                                            className: "jsx-cd5f1628dfc1fc40",
                                            children: clientName
                                        }, void 0, false, {
                                            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                            lineNumber: 307,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                    lineNumber: 249,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    style: {
                                        position: "absolute",
                                        bottom: "44px",
                                        left: 0,
                                        right: 0,
                                        textAlign: "center"
                                    },
                                    className: "jsx-cd5f1628dfc1fc40",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        style: {
                                            fontSize: "20px",
                                            color: "#000",
                                            fontWeight: "500",
                                            letterSpacing: "0.06em"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: formattedDate
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 330,
                                        columnNumber: 15
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                    lineNumber: 321,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                            lineNumber: 225,
                            columnNumber: 11
                        }, this),
                        (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh"
                                },
                                className: "jsx-cd5f1628dfc1fc40" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 351,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            marginBottom: "40px"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    fontSize: "11px",
                                                    fontWeight: "700",
                                                    color: "#044bab",
                                                    letterSpacing: "0.15em",
                                                    textTransform: "uppercase",
                                                    marginBottom: "10px",
                                                    marginTop: "20px"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: "Contents"
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 355,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                                style: {
                                                    fontSize: "36px",
                                                    fontWeight: "900",
                                                    color: "#111",
                                                    letterSpacing: "-0.02em",
                                                    margin: 0
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: "Table of Contents"
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 368,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 354,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "0"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: tocEntries.map((entry, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    display: "flex",
                                                    alignItems: "center",
                                                    padding: "14px 14px",
                                                    border: "1px solid #000"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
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
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: String(idx + 1).padStart(2, "0")
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 396,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        style: {
                                                            flex: 1,
                                                            fontSize: "14px",
                                                            fontWeight: "700",
                                                            color: "#111"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: entry.title
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 414,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            flex: 1,
                                                            borderBottom: "2px dotted #000",
                                                            margin: "0 12px",
                                                            height: "1px"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40"
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 425,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        style: {
                                                            fontSize: "13px",
                                                            fontWeight: "900",
                                                            color: "#111",
                                                            minWidth: "20px",
                                                            textAlign: "right"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: entry.page
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 434,
                                                        columnNumber: 23
                                                    }, this)
                                                ]
                                            }, idx, true, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 386,
                                                columnNumber: 21
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 382,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 449,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 347,
                                columnNumber: 15
                            }, this);
                        })(),
                        (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    background: "#fff",
                                    color: "#000",
                                    minHeight: "100vh"
                                },
                                className: "jsx-cd5f1628dfc1fc40" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 467,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        style: {
                                            fontSize: "28px",
                                            fontWeight: "900",
                                            color: "#fff",
                                            textTransform: "uppercase",
                                            letterSpacing: "-0.01em",
                                            marginBottom: "4px"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: settings?.name || "Pixelate Nest"
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 468,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        style: {
                                            fontSize: "36px",
                                            fontWeight: "900",
                                            color: "#111",
                                            letterSpacing: "-0.02em",
                                            marginBottom: "30px",
                                            margin: 0
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            "About Pixelate Nest",
                                            " "
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 481,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: "In 2026, Pixelate Nest was founded with a clear mission: to help ambitious brands navigate the digital world with confidence. We started by combining our passions for cinematic storytelling and cutting-edge web technology, creating a single, integrated agency where creative ideas can truly take flight. Today, we partner with clients to build everything from high-performance websites to compelling video campaigns. At every step, you get access to a dedicated team with the strategic insights and technical expertise needed to turn your vision into a powerful digital asset."
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 493,
                                        columnNumber: 17
                                    }, this),
                                    settings?.aboutUs && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            marginBottom: "28px"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    borderLeft: "3px solid #F36F21",
                                                    paddingLeft: "12px",
                                                    marginBottom: "10px"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        fontSize: "11px",
                                                        fontWeight: "700",
                                                        textTransform: "uppercase",
                                                        letterSpacing: "0.1em",
                                                        color: "#aaa"
                                                    },
                                                    className: "jsx-cd5f1628dfc1fc40",
                                                    children: "About Us"
                                                }, void 0, false, {
                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 515,
                                                    columnNumber: 23
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 508,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                style: {
                                                    fontSize: "13px",
                                                    color: "#ccc",
                                                    lineHeight: "1.7"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: settings.aboutUs
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 527,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 507,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            display: "grid",
                                            gridTemplateColumns: "1fr 1fr 1fr",
                                            gap: "12px",
                                            marginBottom: "28px",
                                            marginTop: "20px"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            {
                                                label: "Mission",
                                                Icon: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$target$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Target$3e$__["Target"],
                                                text: settings?.mission || "To deliver exceptional digital solutions that exceed client expectations."
                                            },
                                            {
                                                label: "Vision",
                                                Icon: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$eye$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Eye$3e$__["Eye"],
                                                text: settings?.vision || "To be the leading creative digital agency transforming businesses globally."
                                            },
                                            {
                                                label: "Goal",
                                                Icon: __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$rocket$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Rocket$3e$__["Rocket"],
                                                text: settings?.goal || "To empower 1000+ businesses with cutting-edge digital solutions."
                                            }
                                        ].map(({ label, Icon, text })=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    background: "#fff",
                                                    border: "1px solid #2a2a2a",
                                                    padding: "16px"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            display: "flex",
                                                            alignItems: "center",
                                                            gap: "8px",
                                                            marginBottom: "8px"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Icon, {
                                                                size: 14,
                                                                color: "#044bab",
                                                                className: "jsx-cd5f1628dfc1fc40"
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 587,
                                                                columnNumber: 25
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                style: {
                                                                    fontSize: "11px",
                                                                    fontWeight: "700",
                                                                    textTransform: "uppercase",
                                                                    letterSpacing: "0.1em",
                                                                    color: "#000"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: label
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 588,
                                                                columnNumber: 25
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 579,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                        style: {
                                                            fontSize: "12px",
                                                            color: "#000",
                                                            lineHeight: "1.6"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: text
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 600,
                                                        columnNumber: 23
                                                    }, this)
                                                ]
                                            }, label, true, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 571,
                                                columnNumber: 21
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 539,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            border: "1px solid #2a2a2a",
                                            padding: "20px"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    borderLeft: "3px solid #044bab",
                                                    paddingLeft: "12px",
                                                    marginBottom: "14px"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    style: {
                                                        fontSize: "11px",
                                                        fontWeight: "700",
                                                        textTransform: "uppercase",
                                                        letterSpacing: "0.1em",
                                                        color: "#000"
                                                    },
                                                    className: "jsx-cd5f1628dfc1fc40",
                                                    children: "Contact"
                                                }, void 0, false, {
                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 621,
                                                    columnNumber: 21
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 614,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    display: "grid",
                                                    gridTemplateColumns: "1fr 1fr",
                                                    gap: "16px",
                                                    fontSize: "13px"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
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
                                                ].map(({ label, value })=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    fontSize: "13px",
                                                                    fontWeight: "700",
                                                                    textTransform: "uppercase",
                                                                    letterSpacing: "0.1em",
                                                                    color: "#000",
                                                                    marginBottom: "3px"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: label
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 662,
                                                                columnNumber: 25
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    color: "#000",
                                                                    fontWeight: "400",
                                                                    fontSize: "13px"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: value
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 674,
                                                                columnNumber: 25
                                                            }, this)
                                                        ]
                                                    }, label, true, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 661,
                                                        columnNumber: 23
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 633,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 613,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 687,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 458,
                                columnNumber: 15
                            }, this);
                        })(),
                        (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh"
                                },
                                className: "jsx-cd5f1628dfc1fc40" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 700,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        style: {
                                            marginBottom: "28px"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Client Information"
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 703,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    border: "1px solid #e5e7eb",
                                                    padding: "24px",
                                                    background: "#fafafa"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    style: {
                                                        display: "grid",
                                                        gridTemplateColumns: "1fr 1fr 1fr",
                                                        gap: "20px"
                                                    },
                                                    className: "jsx-cd5f1628dfc1fc40",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: "jsx-cd5f1628dfc1fc40",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontSize: "10px",
                                                                        fontWeight: "700",
                                                                        textTransform: "uppercase",
                                                                        letterSpacing: "0.1em",
                                                                        color: "#000",
                                                                        marginBottom: "4px"
                                                                    },
                                                                    className: "jsx-cd5f1628dfc1fc40",
                                                                    children: "Client Name"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 719,
                                                                    columnNumber: 25
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontSize: "15px",
                                                                        fontWeight: "900",
                                                                        color: "#111"
                                                                    },
                                                                    className: "jsx-cd5f1628dfc1fc40",
                                                                    children: client?.name || "N/A"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 731,
                                                                    columnNumber: 25
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                            lineNumber: 718,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: "jsx-cd5f1628dfc1fc40",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontSize: "10px",
                                                                        fontWeight: "700",
                                                                        textTransform: "uppercase",
                                                                        letterSpacing: "0.1em",
                                                                        color: "#000",
                                                                        marginBottom: "4px"
                                                                    },
                                                                    className: "jsx-cd5f1628dfc1fc40",
                                                                    children: "Email"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 742,
                                                                    columnNumber: 25
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontWeight: "600",
                                                                        color: "#333",
                                                                        fontSize: "13px"
                                                                    },
                                                                    className: "jsx-cd5f1628dfc1fc40",
                                                                    children: client?.email || "N/A"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 754,
                                                                    columnNumber: 25
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                            lineNumber: 741,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: "jsx-cd5f1628dfc1fc40",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontSize: "10px",
                                                                        fontWeight: "700",
                                                                        textTransform: "uppercase",
                                                                        letterSpacing: "0.1em",
                                                                        color: "#000",
                                                                        marginBottom: "4px"
                                                                    },
                                                                    className: "jsx-cd5f1628dfc1fc40",
                                                                    children: "Phone"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 765,
                                                                    columnNumber: 25
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontWeight: "600",
                                                                        color: "#333",
                                                                        fontSize: "13px"
                                                                    },
                                                                    className: "jsx-cd5f1628dfc1fc40",
                                                                    children: client?.phone || "N/A"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 777,
                                                                    columnNumber: 25
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                            lineNumber: 764,
                                                            columnNumber: 23
                                                        }, this),
                                                        client?.address && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            style: {
                                                                gridColumn: "span 3"
                                                            },
                                                            className: "jsx-cd5f1628dfc1fc40",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontSize: "10px",
                                                                        fontWeight: "700",
                                                                        textTransform: "uppercase",
                                                                        letterSpacing: "0.1em",
                                                                        color: "#000",
                                                                        marginBottom: "4px"
                                                                    },
                                                                    className: "jsx-cd5f1628dfc1fc40",
                                                                    children: "Address"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 789,
                                                                    columnNumber: 27
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    style: {
                                                                        fontWeight: "600",
                                                                        color: "#000",
                                                                        fontSize: "13px"
                                                                    },
                                                                    className: "jsx-cd5f1628dfc1fc40",
                                                                    children: client.address
                                                                }, void 0, false, {
                                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 801,
                                                                    columnNumber: 27
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                            lineNumber: 788,
                                                            columnNumber: 25
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                    lineNumber: 711,
                                                    columnNumber: 21
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 704,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 702,
                                        columnNumber: 17
                                    }, this),
                                    quotation.objective && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        style: {
                                            marginBottom: "24px"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Project Objective"
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 818,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                style: {
                                                    fontSize: "14px",
                                                    color: "#444",
                                                    lineHeight: "1.8",
                                                    whiteSpace: "pre-wrap"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: quotation.objective
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 819,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 817,
                                        columnNumber: 19
                                    }, this),
                                    quotation.purpose && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        style: {
                                            marginBottom: "24px"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Purpose"
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 833,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                style: {
                                                    fontSize: "14px",
                                                    color: "#444",
                                                    lineHeight: "1.8",
                                                    whiteSpace: "pre-wrap"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: quotation.purpose
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 834,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 832,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 846,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 696,
                                columnNumber: 15
                            }, this);
                        })(),
                        quotation.scope && quotation.scope.length > 0 && (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh"
                                },
                                className: "jsx-cd5f1628dfc1fc40" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 861,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Scope of Work"
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 866,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    border: "1px solid #e5e7eb"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: quotation.scope.map((item, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            display: "flex",
                                                            alignItems: "flex-start",
                                                            gap: "14px",
                                                            padding: "13px 16px",
                                                            borderBottom: idx < quotation.scope.length - 1 ? "1px solid #f0f0f0" : "none",
                                                            background: idx % 2 === 0 ? "#fff" : "#fafafa"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                style: {
                                                                    fontSize: "11px",
                                                                    fontWeight: "900",
                                                                    color: "#F36F21",
                                                                    minWidth: "24px",
                                                                    marginTop: "1px"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: [
                                                                    String(idx + 1).padStart(2, "0"),
                                                                    "."
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 883,
                                                                columnNumber: 27
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                style: {
                                                                    fontSize: "13px",
                                                                    color: "#333",
                                                                    lineHeight: "1.7"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: item
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 894,
                                                                columnNumber: 27
                                                            }, this)
                                                        ]
                                                    }, idx, true, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 869,
                                                        columnNumber: 25
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 867,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 865,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 907,
                                        columnNumber: 19
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 857,
                                columnNumber: 17
                            }, this);
                        })(),
                        (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh"
                                },
                                className: "jsx-cd5f1628dfc1fc40" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 920,
                                        columnNumber: 17
                                    }, this),
                                    quotation.deliverables && quotation.deliverables.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        style: {
                                            marginBottom: "32px"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Deliverables"
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 925,
                                                columnNumber: 23
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    border: "1px solid #e5e7eb"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: quotation.deliverables.map((item, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            display: "flex",
                                                            alignItems: "flex-start",
                                                            gap: "12px",
                                                            padding: "11px 16px",
                                                            borderBottom: idx < quotation.deliverables.length - 1 ? "1px solid #f0f0f0" : "none",
                                                            background: idx % 2 === 0 ? "#fff" : "#fafafa"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$square$2d$check$2d$big$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__CheckSquare$3e$__["CheckSquare"], {
                                                                size: 14,
                                                                color: "#F36F21",
                                                                style: {
                                                                    marginTop: "2px",
                                                                    flexShrink: 0
                                                                }
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 942,
                                                                columnNumber: 29
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                style: {
                                                                    fontSize: "13px",
                                                                    color: "#333",
                                                                    lineHeight: "1.6"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: item
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 947,
                                                                columnNumber: 29
                                                            }, this)
                                                        ]
                                                    }, idx, true, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 928,
                                                        columnNumber: 27
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 926,
                                                columnNumber: 23
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 924,
                                        columnNumber: 21
                                    }, this),
                                    quotation.services && quotation.services.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Services"
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 964,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                                style: {
                                                    fontSize: "13px",
                                                    margin: 0,
                                                    padding: 0,
                                                    listStyle: "none"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: quotation.services.map((item, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                        style: {
                                                            padding: "9px 14px",
                                                            borderBottom: "1px solid #ddd",
                                                            fontWeight: 600,
                                                            color: "#111"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: item.serviceName
                                                    }, idx, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 967,
                                                        columnNumber: 21
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 965,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 963,
                                        columnNumber: 15
                                    }, this),
                                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["priceRows"])(quotation).length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Pricing"
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 974,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("table", {
                                                style: {
                                                    width: "100%",
                                                    borderCollapse: "collapse",
                                                    fontSize: "13px"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tbody", {
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$src$2f$lib$2f$quotation$2d$total$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["priceRows"])(quotation).map((row, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                                                                style: {
                                                                    borderBottom: "1px solid #ddd"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                        style: {
                                                                            padding: "11px 14px",
                                                                            fontWeight: 600,
                                                                            color: "#111"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: row.name
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 979,
                                                                        columnNumber: 25
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                        style: {
                                                                            padding: "11px 14px",
                                                                            textAlign: "right",
                                                                            fontWeight: 700,
                                                                            color: "#111"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: [
                                                                            "Rs.",
                                                                            row.amount.toLocaleString("en-IN")
                                                                        ]
                                                                    }, void 0, true, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 980,
                                                                        columnNumber: 25
                                                                    }, this)
                                                                ]
                                                            }, idx, true, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 978,
                                                                columnNumber: 23
                                                            }, this))
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 976,
                                                        columnNumber: 19
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tfoot", {
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                                                            style: {
                                                                borderTop: "2px solid #111"
                                                            },
                                                            className: "jsx-cd5f1628dfc1fc40",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                    style: {
                                                                        padding: "13px 14px",
                                                                        fontWeight: 900,
                                                                        textTransform: "uppercase"
                                                                    },
                                                                    className: "jsx-cd5f1628dfc1fc40",
                                                                    children: "Grand Total"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 986,
                                                                    columnNumber: 23
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                    style: {
                                                                        padding: "13px 14px",
                                                                        textAlign: "right",
                                                                        fontWeight: 900,
                                                                        fontSize: "18px"
                                                                    },
                                                                    className: "jsx-cd5f1628dfc1fc40",
                                                                    children: [
                                                                        "Rs.",
                                                                        grandTotal.toLocaleString("en-IN")
                                                                    ]
                                                                }, void 0, true, {
                                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 987,
                                                                    columnNumber: 23
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                            lineNumber: 985,
                                                            columnNumber: 21
                                                        }, this)
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 984,
                                                        columnNumber: 19
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 975,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 973,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 993,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 916,
                                columnNumber: 15
                            }, this);
                        })(),
                        (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh"
                                },
                                className: "jsx-cd5f1628dfc1fc40" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1006,
                                        columnNumber: 17
                                    }, this),
                                    quotation.timeline && quotation.timeline.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Project Timeline"
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1009,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("table", {
                                                style: {
                                                    width: "100%",
                                                    borderCollapse: "collapse",
                                                    fontSize: "13px"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("thead", {
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                                                            style: {
                                                                background: "#044bab",
                                                                color: "#fff"
                                                            },
                                                            className: "jsx-cd5f1628dfc1fc40",
                                                            children: [
                                                                "Phase",
                                                                "Description",
                                                                "Duration"
                                                            ].map((h, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("th", {
                                                                    style: {
                                                                        padding: "11px 14px",
                                                                        textAlign: i === 2 ? "right" : "left",
                                                                        fontSize: "10px",
                                                                        fontWeight: "700",
                                                                        textTransform: "uppercase",
                                                                        letterSpacing: "0.08em"
                                                                    },
                                                                    className: "jsx-cd5f1628dfc1fc40",
                                                                    children: h
                                                                }, h, false, {
                                                                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                    lineNumber: 1020,
                                                                    columnNumber: 29
                                                                }, this))
                                                        }, void 0, false, {
                                                            fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                            lineNumber: 1018,
                                                            columnNumber: 25
                                                        }, this)
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1017,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tbody", {
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: quotation.timeline.map((item, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("tr", {
                                                                style: {
                                                                    background: idx % 2 === 0 ? "#fff" : "#fafafa",
                                                                    border: "1px solid #000"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                        style: {
                                                                            padding: "11px 14px",
                                                                            fontWeight: "700",
                                                                            color: "#111"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: item.phase
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1045,
                                                                        columnNumber: 29
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                        style: {
                                                                            padding: "11px 14px",
                                                                            color: "#555"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: item.description
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1054,
                                                                        columnNumber: 29
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("td", {
                                                                        style: {
                                                                            padding: "11px 14px",
                                                                            textAlign: "right",
                                                                            fontWeight: "700",
                                                                            color: "#111"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: item.duration
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1057,
                                                                        columnNumber: 29
                                                                    }, this)
                                                                ]
                                                            }, idx, true, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1038,
                                                                columnNumber: 27
                                                            }, this))
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1036,
                                                        columnNumber: 23
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1010,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1008,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1073,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 1002,
                                columnNumber: 15
                            }, this);
                        })(),
                        quotation.modules && quotation.modules.length > 0 && (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh"
                                },
                                className: "jsx-cd5f1628dfc1fc40" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1088,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                children: "Modules & Features"
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1093,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    display: "grid",
                                                    gridTemplateColumns: "1fr 1fr",
                                                    gap: "12px"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: quotation.modules.map((mod, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            border: "1px solid #000",
                                                            padding: "16px",
                                                            background: "#fafafa"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    display: "flex",
                                                                    justifyContent: "space-between",
                                                                    alignItems: "flex-start",
                                                                    marginBottom: "8px"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        style: {
                                                                            fontWeight: "800",
                                                                            fontSize: "13px",
                                                                            color: "#111"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: mod.moduleName
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1118,
                                                                        columnNumber: 29
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        style: {
                                                                            fontSize: "9px",
                                                                            fontWeight: "700",
                                                                            padding: "3px 8px",
                                                                            background: mod.status === "Completed" ? "#111" : mod.status === "Ongoing" ? "#F36F21" : "#e5e7eb",
                                                                            color: mod.status === "Completed" || mod.status === "Ongoing" ? "#fff" : "#000",
                                                                            textTransform: "uppercase",
                                                                            letterSpacing: "0.06em"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: mod.status
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1127,
                                                                        columnNumber: 29
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1110,
                                                                columnNumber: 27
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                                style: {
                                                                    fontSize: "12px",
                                                                    color: "#666",
                                                                    lineHeight: "1.5"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: mod.description
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1150,
                                                                columnNumber: 27
                                                            }, this)
                                                        ]
                                                    }, idx, true, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1102,
                                                        columnNumber: 25
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1094,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1092,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1163,
                                        columnNumber: 19
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 1084,
                                columnNumber: 17
                            }, this);
                        })(),
                        (()=>{
                            const pn = nextPage();
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    ...pageStyle,
                                    minHeight: "100vh",
                                    display: "flex",
                                    flexDirection: "column"
                                },
                                className: "jsx-cd5f1628dfc1fc40" + " " + "print-page",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageHeader, {
                                        clientName: clientName,
                                        generatedAt: generatedAt
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1181,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            flex: 1
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            (quotation.notes || quotation.paymentTerms) && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                                style: {
                                                    marginBottom: "24px"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                        children: "Additional Information"
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1186,
                                                        columnNumber: 23
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            border: "1px solid #e5e7eb",
                                                            padding: "20px",
                                                            background: "#fafafa"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: [
                                                            quotation.paymentTerms && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    marginBottom: "14px"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                        style: {
                                                                            fontSize: "10px",
                                                                            fontWeight: "700",
                                                                            textTransform: "uppercase",
                                                                            letterSpacing: "0.1em",
                                                                            color: "#aaa",
                                                                            marginBottom: "5px"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: "Payment Terms"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1196,
                                                                        columnNumber: 29
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                                        style: {
                                                                            fontSize: "13px",
                                                                            color: "#444",
                                                                            lineHeight: "1.7",
                                                                            whiteSpace: "pre-wrap"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: quotation.paymentTerms
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1208,
                                                                        columnNumber: 29
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1195,
                                                                columnNumber: 27
                                                            }, this),
                                                            quotation.notes && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                        style: {
                                                                            fontSize: "10px",
                                                                            fontWeight: "700",
                                                                            textTransform: "uppercase",
                                                                            letterSpacing: "0.1em",
                                                                            color: "#aaa",
                                                                            marginBottom: "5px"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: "Notes"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1222,
                                                                        columnNumber: 29
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                                        style: {
                                                                            fontSize: "13px",
                                                                            color: "#444",
                                                                            lineHeight: "1.7",
                                                                            whiteSpace: "pre-wrap"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: quotation.notes
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1234,
                                                                        columnNumber: 29
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1221,
                                                                columnNumber: 27
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1187,
                                                        columnNumber: 23
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1185,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                                style: {
                                                    marginBottom: "24px"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SectionHeading, {
                                                        children: "Terms & Conditions"
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1251,
                                                        columnNumber: 21
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            border: "1px solid #e5e7eb",
                                                            padding: "20px",
                                                            background: "#fafafa"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: (settings?.terms && settings.terms.length > 0 ? settings.terms : [
                                                            "Payment terms: 50% advance, 50% on completion",
                                                            "Project timeline is subject to timely feedback and approvals",
                                                            "Revisions beyond agreed scope will be charged separately",
                                                            "All deliverables remain property of Pixelate Nest until full payment",
                                                            "Client must provide necessary content and assets on time"
                                                        ]).map((term, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    display: "flex",
                                                                    gap: "12px",
                                                                    marginBottom: "10px",
                                                                    fontSize: "13px",
                                                                    color: "#444"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        style: {
                                                                            fontWeight: "900",
                                                                            color: "#F36F21",
                                                                            minWidth: "20px",
                                                                            fontSize: "12px"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: [
                                                                            idx + 1,
                                                                            "."
                                                                        ]
                                                                    }, void 0, true, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1279,
                                                                        columnNumber: 27
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        style: {
                                                                            lineHeight: "1.6"
                                                                        },
                                                                        className: "jsx-cd5f1628dfc1fc40",
                                                                        children: term
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                        lineNumber: 1289,
                                                                        columnNumber: 27
                                                                    }, this)
                                                                ]
                                                            }, idx, true, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1269,
                                                                columnNumber: 25
                                                            }, this))
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1252,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1250,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1183,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            borderTop: "1px solid #e5e7eb",
                                            paddingTop: "24px",
                                            display: "grid",
                                            gridTemplateColumns: "1fr 1fr",
                                            gap: "40px",
                                            marginBottom: "24px"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                                        src: "/assets/images/sign.png",
                                                        alt: "Authorized Signature",
                                                        style: {
                                                            height: "60px",
                                                            objectFit: "contain",
                                                            marginBottom: "8px",
                                                            display: "block"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40"
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1308,
                                                        columnNumber: 21
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            borderTop: "1.5px solid #111",
                                                            paddingTop: "8px"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    fontSize: "11px",
                                                                    fontWeight: "700",
                                                                    textTransform: "uppercase",
                                                                    letterSpacing: "0.08em",
                                                                    color: "#111"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: "Authorized Signatory"
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1324,
                                                                columnNumber: 23
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    fontSize: "11px",
                                                                    color: "#888",
                                                                    marginTop: "2px"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: settings?.name || "Kalahanu Tech Studios LLP"
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1335,
                                                                columnNumber: 23
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1318,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1307,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            height: "60px",
                                                            marginBottom: "8px"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40"
                                                    }, void 0, false, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1347,
                                                        columnNumber: 21
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        style: {
                                                            borderTop: "1.5px solid #111",
                                                            paddingTop: "8px"
                                                        },
                                                        className: "jsx-cd5f1628dfc1fc40",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    fontSize: "11px",
                                                                    fontWeight: "700",
                                                                    textTransform: "uppercase",
                                                                    letterSpacing: "0.08em",
                                                                    color: "#111"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: "Client Signature"
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1354,
                                                                columnNumber: 23
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    fontSize: "11px",
                                                                    color: "#888",
                                                                    marginTop: "2px"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: clientName
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1365,
                                                                columnNumber: 23
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                style: {
                                                                    fontSize: "10px",
                                                                    color: "#bbb",
                                                                    marginTop: "4px"
                                                                },
                                                                className: "jsx-cd5f1628dfc1fc40",
                                                                children: "Date: __________________"
                                                            }, void 0, false, {
                                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                                lineNumber: 1374,
                                                                columnNumber: 23
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                        lineNumber: 1348,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1346,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1297,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        style: {
                                            borderTop: "1px solid #f0f0f0",
                                            paddingTop: "12px",
                                            textAlign: "center"
                                        },
                                        className: "jsx-cd5f1628dfc1fc40",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    fontSize: "11px",
                                                    color: "#888",
                                                    fontWeight: "500"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
                                                children: settings?.footerText || `© 2026 ${settings?.name || "Kalahanu Tech Studios LLP"}. All Rights Reserved.`
                                            }, void 0, false, {
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1395,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    fontSize: "10px",
                                                    color: "#bbb",
                                                    marginTop: "4px"
                                                },
                                                className: "jsx-cd5f1628dfc1fc40",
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
                                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                                lineNumber: 1405,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1388,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(PageNumber, {
                                        num: pn,
                                        total: totalPages
                                    }, void 0, false, {
                                        fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                        lineNumber: 1418,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                                lineNumber: 1172,
                                columnNumber: 15
                            }, this);
                        })()
                    ]
                }, void 0, true, {
                    fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                    lineNumber: 223,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/Desktop/Projects/final-pixelate/dashboard/src/app/(crm)/quotations/[id]/view/page.tsx",
                lineNumber: 222,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$Desktop$2f$Projects$2f$final$2d$pixelate$2f$dashboard$2f$node_modules$2f$styled$2d$jsx$2f$style$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                id: "cd5f1628dfc1fc40",
                children: "@media print{*{print-color-adjust:exact!important;-webkit-print-color-adjust:exact!important}body{margin:0!important;padding:0!important}header,nav,aside,[class*=sidebar],[class*=navbar]{display:none!important}.print-area{max-width:none;margin:0;padding:0}.print-page{page-break-before:always;page-break-inside:avoid}@page{size:A4;margin:0}}"
            }, void 0, false, void 0, this)
        ]
    }, void 0, true);
}
}),
];

//# sourceMappingURL=Desktop_Projects_final-pixelate_dashboard_src_fd8d3ba7._.js.map