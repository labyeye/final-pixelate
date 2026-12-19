module.exports=[285142,e=>{"use strict";let t=[["GET POST PATCH PUT DELETE",/^\/api\/auth(\/|$)/],["GET PATCH POST",/^\/api\/me$/],["POST",/^\/api\/upload\/avatar$/],["GET",/^\/api\/(projects|invoices|quotations|clients|tasks|my\/dashboard|settings\/client-sidebar)$/],["POST",/^\/api\/erp-events$/],["GET POST",/^\/api\/support-tickets$/],["GET POST",/^\/api\/payment-proofs$/],["POST",/^\/api\/projects\/[^/]+\/review$/],["GET",/^\/api\/deliverables$/],["GET",/^\/api\/payment-proofs\/[^/]+$/],["GET PATCH DELETE",/^\/api\/support-tickets\/[^/]+$/]];var o=e.i(881837),r=e.i(830565),a=e.i(26866);function n(e){var n;let i,s=(e.headers.get("authorization")||"").replace("Bearer ",""),l=s?(0,r.verifyToken)(s):null;return!l||(0,a.isRevoked)(l.sid)?{decoded:null,error:o.NextResponse.json({error:"unauthorized"},{status:401})}:"client"!==String(l.role).toLowerCase()||(n=e.method,i=new URL(e.url).pathname.replace(/\/+$/,""),t.some(([e,t])=>e.split(" ").includes(n)&&t.test(i)))?{decoded:l,error:null}:{decoded:null,error:o.NextResponse.json({error:"forbidden"},{status:403})}}function i(e,t){let r=n(e);if(r.error)return r;let a=r.decoded;return a?.role&&t.includes(String(a.role).toLowerCase())?r:{decoded:null,error:o.NextResponse.json({error:"forbidden"},{status:403})}}e.s(["requireAuth",()=>n,"requireRole",()=>i],285142)},825307,e=>{"use strict";function t(e){let t=(e?.lineItems||[]).map(e=>({name:String(e?.name||"").trim()||"Project cost",amount:Number(e?.total)||0})).filter(e=>e.amount>0);return t.length?t:(e?.services||[]).map(e=>({name:String(e?.serviceName||"Service"),amount:(Number(e?.price)||0)*(Number(e?.qty)||1)})).filter(e=>e.amount>0)}e.s(["priceRows",()=>t,"quotationTotal",0,e=>t(e).reduce((e,t)=>e+t.amount,0)])},915419,e=>{"use strict";var t=e.i(65533),o=e.i(19565),r=e.i(466149),a=e.i(178769),n=e.i(460399),i=e.i(136917),s=e.i(849233),l=e.i(415290),d=e.i(591746),p=e.i(663198),c=e.i(881276),u=e.i(742046),f=e.i(805797),g=e.i(803339),m=e.i(784857),x=e.i(463947),h=e.i(193695);e.i(261654);var y=e.i(669556),v=e.i(825307),b=e.i(881837),w=e.i(976339),R=e.i(285142);async function T(e){let t=(0,R.requireAuth)(e);if(t.error)return t.error;let o=process.env.EMAIL,r=process.env.APP_PASSWORD,a=process.env.WEBSITE_URL||"https://pixelatenest.com";if(!o||!r)return b.NextResponse.json({error:"Email credentials not configured"},{status:503});try{let t=await e.json(),{to:n,clientName:i,quotation:s,agencyName:l,agencyPhone:d,agencyEmail:p,agencyWebsite:c}=t;if(!n)return b.NextResponse.json({error:"Recipient email is required"},{status:400});let u=(0,v.quotationTotal)(s),f=s.date?new Date(s.date).toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}):new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}),g=(s.services||[]).map(e=>`<tr><td style="padding:10px 14px;border:1px solid #ddd;font-weight:600;color:#111;">${e.serviceName}</td></tr>`).join(""),m=(0,v.priceRows)(s).map(e=>`<tr><td style="padding:10px 14px;border:1px solid #ddd;color:#111;">${e.name}</td><td style="padding:10px 14px;border:1px solid #ddd;text-align:right;font-weight:700;color:#111;">Rs.${e.amount.toLocaleString("en-IN")}</td></tr>`).join(""),x=(s.timeline||[]).map(e=>`
        <tr>
          <td style="padding:10px 14px;border:1px solid #ddd;font-weight:600;color:#111;">${e.phase}</td>
          <td style="padding:10px 14px;border:1px solid #ddd;text-align:right;color:#555;">${e.duration}</td>
        </tr>`).join(""),h=`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f4f4f4;">

  <!-- Header -->
  <div style="background:#111;padding:24px 40px;display:flex;align-items:center;justify-content:space-between;">
    <img src="${a}/assets/images/Logo_White_Name_Large.png" alt="${l||"Pixelate Nest"}" style="height:48px;object-fit:contain;">
    <span style="color:#aaa;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;">Quotation</span>
  </div>

  <!-- Body -->
  <div style="max-width:640px;margin:0 auto;padding:32px 20px;">

    <!-- Quote ID + title block -->
    <div style="background:#fff;border:2px solid #111;margin-bottom:24px;">
      <div style="background:#111;padding:16px 24px;display:flex;justify-content:space-between;align-items:center;">
        <span style="color:#fff;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:0.12em;">${s.quoteId||"QUOTATION"}</span>
        <span style="color:#aaa;font-size:11px;font-weight:700;">${f}</span>
      </div>
      <div style="padding:24px;">
        <h1 style="margin:0 0 8px;font-size:26px;font-weight:900;color:#111;text-transform:uppercase;letter-spacing:-0.01em;">${s.title||"Project Quotation"}</h1>
        <p style="margin:0;font-size:14px;color:#555;">Prepared for <strong>${i}</strong></p>
      </div>
    </div>

    <!-- Greeting -->
    <div style="background:#fff;border:2px solid #111;padding:20px 24px;margin-bottom:24px;">
      <p style="margin:0 0 12px;font-size:15px;color:#111;">Dear <strong>${i}</strong>,</p>
      <p style="margin:0;font-size:14px;color:#555;line-height:1.7;">
        Thank you for considering <strong>${l||"Pixelate Nest"}</strong>. Please find below the details of our quotation for your project. We would be happy to discuss any aspect of this proposal at your convenience.
      </p>
    </div>

    ${g?`
    <!-- Services -->
    <div style="margin-bottom:24px;">
      <div style="background:#111;padding:12px 16px;"><span style="color:#fff;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;">Services</span></div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;background:#fff;"><tbody>${g}</tbody></table>
    </div>`:""}

    ${m?`
    <!-- Pricing -->
    <div style="margin-bottom:24px;">
      <table style="width:100%;border-collapse:collapse;font-size:13px;background:#fff;">
        <tbody>${m}</tbody>
        <tfoot><tr style="background:#111;"><td style="padding:14px;color:#fff;font-weight:900;text-transform:uppercase;">Grand Total</td><td style="padding:14px;text-align:right;color:#fff;font-weight:900;font-size:18px;">Rs.${u.toLocaleString("en-IN")}</td></tr></tfoot>
      </table>
    </div>`:""}

    ${x?`
    <!-- Timeline -->
    <div style="margin-bottom:24px;">
      <div style="background:#111;padding:12px 16px;">
        <span style="color:#fff;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;">Project Timeline</span>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="background:#f0f0f0;">
            <th style="padding:10px 14px;border:1px solid #ddd;text-align:left;font-weight:900;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;">Phase</th>
            <th style="padding:10px 14px;border:1px solid #ddd;text-align:right;font-weight:900;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;">Duration</th>
          </tr>
        </thead>
        <tbody>${x}</tbody>
      </table>
    </div>
    `:""}

    ${s.paymentTerms?`
    <!-- Payment Terms -->
    <div style="background:#fff;border:2px solid #111;padding:20px 24px;margin-bottom:24px;">
      <div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#555;margin-bottom:8px;">Payment Terms</div>
      <p style="margin:0;font-size:13px;color:#333;line-height:1.7;">${s.paymentTerms}</p>
    </div>
    `:""}

    ${s.notes?`
    <!-- Notes -->
    <div style="background:#fff;border:2px solid #111;padding:20px 24px;margin-bottom:24px;">
      <div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#555;margin-bottom:8px;">Notes</div>
      <p style="margin:0;font-size:13px;color:#333;line-height:1.7;">${s.notes}</p>
    </div>
    `:""}

    <!-- CTA -->
    <div style="text-align:center;margin-bottom:32px;">
      <p style="font-size:14px;color:#555;margin-bottom:16px;">Have questions? We are here to help.</p>
      <a href="mailto:${p||o}" style="display:inline-block;background:#111;color:#fff;padding:14px 32px;font-weight:900;font-size:12px;text-transform:uppercase;letter-spacing:0.1em;text-decoration:none;">Contact Us</a>
    </div>

  </div>

  <!-- Footer -->
  <div style="background:#111;padding:20px 40px;text-align:center;">
    <p style="margin:0 0 6px;color:#aaa;font-size:11px;font-weight:700;">${l||"Pixelate Nest"} &nbsp;|&nbsp; ${d||"+91 84069 12345"} &nbsp;|&nbsp; ${p||"support@pixelatenest.com"}</p>
    <p style="margin:0;color:#666;font-size:10px;">${c||"www.pixelatenest.com"}</p>
  </div>

</body>
</html>`,y=w.default.createTransport({service:"gmail",auth:{user:o,pass:r}}),R={from:`${l||"Pixelate Nest"} <${o}>`,to:n,subject:`Quotation ${s.quoteId||""} — ${s.title||"Project Proposal"} | ${l||"Pixelate Nest"}`,html:h};if(t.pdfBase64){let e=(s.title||"Quotation").replace(/[^a-zA-Z0-9-_]/g,"-");R.attachments=[{filename:t.pdfFilename||`${s.quoteId||"Quotation"}-${e}.pdf`,content:t.pdfBase64,encoding:"base64",contentType:"application/pdf"}]}return await y.sendMail(R),b.NextResponse.json({success:!0})}catch(e){return console.error("send-quotation-email error:",e),b.NextResponse.json({error:e.message||"Failed to send email"},{status:500})}}e.s(["POST",()=>T],789635);var E=e.i(789635);let $=new t.AppRouteRouteModule({definition:{kind:o.RouteKind.APP_ROUTE,page:"/api/send-quotation-email/route",pathname:"/api/send-quotation-email",filename:"route",bundlePath:""},distDir:".next",relativeProjectDir:"",resolvedPagePath:"[project]/Desktop/Projects/final-pixelate/dashboard/src/app/api/send-quotation-email/route.ts",nextConfigOutput:"",userland:E}),{workAsyncStorage:P,workUnitAsyncStorage:N,serverHooks:C}=$;function S(){return(0,r.patchFetch)({workAsyncStorage:P,workUnitAsyncStorage:N})}async function A(e,t,r){$.isDev&&(0,a.addRequestMeta)(e,"devRequestTimingInternalsEnd",process.hrtime.bigint());let v="/api/send-quotation-email/route";v=v.replace(/\/index$/,"")||"/";let b=await $.prepare(e,t,{srcPage:v,multiZoneDraftMode:!1});if(!b)return t.statusCode=400,t.end("Bad Request"),null==r.waitUntil||r.waitUntil.call(r,Promise.resolve()),null;let{buildId:w,params:R,nextConfig:T,parsedUrl:E,isDraftMode:P,prerenderManifest:N,routerServerContext:C,isOnDemandRevalidate:S,revalidateOnlyGenerated:A,resolvedPathname:k,clientReferenceManifest:O,serverActionsManifest:q}=b,j=(0,l.normalizeAppPath)(v),z=!!(N.dynamicRoutes[j]||N.routes[k]),I=async()=>((null==C?void 0:C.render404)?await C.render404(e,t,E,!1):t.end("This page could not be found"),null);if(z&&!P){let e=!!N.routes[k],t=N.dynamicRoutes[j];if(t&&!1===t.fallback&&!e){if(T.experimental.adapterPath)return await I();throw new h.NoFallbackError}}let _=null;!z||$.isDev||P||(_="/index"===(_=k)?"/":_);let D=!0===$.isDev||!z,H=z&&!D;q&&O&&(0,i.setReferenceManifestsSingleton)({page:v,clientReferenceManifest:O,serverActionsManifest:q,serverModuleMap:(0,s.createServerModuleMap)({serverActionsManifest:q})});let U=e.method||"GET",L=(0,n.getTracer)(),M=L.getActiveScopeSpan(),G={params:R,prerenderManifest:N,renderOpts:{experimental:{authInterrupts:!!T.experimental.authInterrupts},cacheComponents:!!T.cacheComponents,supportsDynamicResponse:D,incrementalCache:(0,a.getRequestMeta)(e,"incrementalCache"),cacheLifeProfiles:T.cacheLife,waitUntil:r.waitUntil,onClose:e=>{t.on("close",e)},onAfterTaskError:void 0,onInstrumentationRequestError:(t,o,r)=>$.onRequestError(e,t,r,C)},sharedContext:{buildId:w}},F=new d.NodeNextRequest(e),B=new d.NodeNextResponse(t),K=p.NextRequestAdapter.fromNodeNextRequest(F,(0,p.signalFromNodeResponse)(t));try{let i=async e=>$.handle(K,G).finally(()=>{if(!e)return;e.setAttributes({"http.status_code":t.statusCode,"next.rsc":!1});let o=L.getRootSpanAttributes();if(!o)return;if(o.get("next.span_type")!==c.BaseServerSpan.handleRequest)return void console.warn(`Unexpected root span type '${o.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let r=o.get("next.route");if(r){let t=`${U} ${r}`;e.setAttributes({"next.route":r,"http.route":r,"next.span_name":t}),e.updateName(t)}else e.updateName(`${U} ${v}`)}),s=!!(0,a.getRequestMeta)(e,"minimalMode"),l=async a=>{var n,l;let d=async({previousCacheEntry:o})=>{try{if(!s&&S&&A&&!o)return t.statusCode=404,t.setHeader("x-nextjs-cache","REVALIDATED"),t.end("This page could not be found"),null;let n=await i(a);e.fetchMetrics=G.renderOpts.fetchMetrics;let l=G.renderOpts.pendingWaitUntil;l&&r.waitUntil&&(r.waitUntil(l),l=void 0);let d=G.renderOpts.collectedTags;if(!z)return await (0,f.sendResponse)(F,B,n,G.renderOpts.pendingWaitUntil),null;{let e=await n.blob(),t=(0,g.toNodeOutgoingHttpHeaders)(n.headers);d&&(t[x.NEXT_CACHE_TAGS_HEADER]=d),!t["content-type"]&&e.type&&(t["content-type"]=e.type);let o=void 0!==G.renderOpts.collectedRevalidate&&!(G.renderOpts.collectedRevalidate>=x.INFINITE_CACHE)&&G.renderOpts.collectedRevalidate,r=void 0===G.renderOpts.collectedExpire||G.renderOpts.collectedExpire>=x.INFINITE_CACHE?void 0:G.renderOpts.collectedExpire;return{value:{kind:y.CachedRouteKind.APP_ROUTE,status:n.status,body:Buffer.from(await e.arrayBuffer()),headers:t},cacheControl:{revalidate:o,expire:r}}}}catch(t){throw(null==o?void 0:o.isStale)&&await $.onRequestError(e,t,{routerKind:"App Router",routePath:v,routeType:"route",revalidateReason:(0,u.getRevalidateReason)({isStaticGeneration:H,isOnDemandRevalidate:S})},C),t}},p=await $.handleResponse({req:e,nextConfig:T,cacheKey:_,routeKind:o.RouteKind.APP_ROUTE,isFallback:!1,prerenderManifest:N,isRoutePPREnabled:!1,isOnDemandRevalidate:S,revalidateOnlyGenerated:A,responseGenerator:d,waitUntil:r.waitUntil,isMinimalMode:s});if(!z)return null;if((null==p||null==(n=p.value)?void 0:n.kind)!==y.CachedRouteKind.APP_ROUTE)throw Object.defineProperty(Error(`Invariant: app-route received invalid cache entry ${null==p||null==(l=p.value)?void 0:l.kind}`),"__NEXT_ERROR_CODE",{value:"E701",enumerable:!1,configurable:!0});s||t.setHeader("x-nextjs-cache",S?"REVALIDATED":p.isMiss?"MISS":p.isStale?"STALE":"HIT"),P&&t.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let c=(0,g.fromNodeOutgoingHttpHeaders)(p.value.headers);return s&&z||c.delete(x.NEXT_CACHE_TAGS_HEADER),!p.cacheControl||t.getHeader("Cache-Control")||c.get("Cache-Control")||c.set("Cache-Control",(0,m.getCacheControlHeader)(p.cacheControl)),await (0,f.sendResponse)(F,B,new Response(p.value.body,{headers:c,status:p.value.status||200})),null};M?await l(M):await L.withPropagatedContext(e.headers,()=>L.trace(c.BaseServerSpan.handleRequest,{spanName:`${U} ${v}`,kind:n.SpanKind.SERVER,attributes:{"http.method":U,"http.target":e.url}},l))}catch(t){if(t instanceof h.NoFallbackError||await $.onRequestError(e,t,{routerKind:"App Router",routePath:j,routeType:"route",revalidateReason:(0,u.getRevalidateReason)({isStaticGeneration:H,isOnDemandRevalidate:S})}),z)throw t;return await (0,f.sendResponse)(F,B,new Response(null,{status:500})),null}}e.s(["handler",()=>A,"patchFetch",()=>S,"routeModule",()=>$,"serverHooks",()=>C,"workAsyncStorage",()=>P,"workUnitAsyncStorage",()=>N],915419)}];

//# sourceMappingURL=Desktop_Projects_final-pixelate_dashboard_eb47119b._.js.map