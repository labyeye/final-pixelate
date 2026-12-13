module.exports=[673507,e=>{"use strict";let t=[["GET POST PATCH PUT DELETE",/^\/api\/auth(\/|$)/],["GET PATCH POST",/^\/api\/me$/],["POST",/^\/api\/upload\/avatar$/],["GET",/^\/api\/(projects|invoices|quotations|clients|tasks|my\/dashboard|settings\/client-sidebar)$/],["POST",/^\/api\/erp-events$/],["GET POST",/^\/api\/support-tickets$/],["GET POST",/^\/api\/payment-proofs$/],["POST",/^\/api\/projects\/[^/]+\/review$/],["GET",/^\/api\/deliverables$/],["GET",/^\/api\/payment-proofs\/[^/]+$/],["GET PATCH DELETE",/^\/api\/support-tickets\/[^/]+$/]];var r=e.i(89171),o=e.i(79832),n=e.i(879389);function a(e){var a;let i,s=(e.headers.get("authorization")||"").replace("Bearer ",""),d=s?(0,o.verifyToken)(s):null;return!d||(0,n.isRevoked)(d.sid)?{decoded:null,error:r.NextResponse.json({error:"unauthorized"},{status:401})}:"client"!==String(d.role).toLowerCase()||(a=e.method,i=new URL(e.url).pathname.replace(/\/+$/,""),t.some(([e,t])=>e.split(" ").includes(a)&&t.test(i)))?{decoded:d,error:null}:{decoded:null,error:r.NextResponse.json({error:"forbidden"},{status:403})}}function i(e,t){let o=a(e);if(o.error)return o;let n=o.decoded;return n?.role&&t.includes(String(n.role).toLowerCase())?o:{decoded:null,error:r.NextResponse.json({error:"forbidden"},{status:403})}}e.s(["requireAuth",()=>a,"requireRole",()=>i],673507)},95643,e=>{"use strict";var t=e.i(747909),r=e.i(174017),o=e.i(996250),n=e.i(759756),a=e.i(561916),i=e.i(114444),s=e.i(837092),d=e.i(869741),l=e.i(316795),p=e.i(487718),c=e.i(995169),u=e.i(47587),g=e.i(666012),x=e.i(570101),f=e.i(626937),m=e.i(10372),h=e.i(193695);e.i(52474);var y=e.i(600220),v=e.i(89171),b=e.i(129508),w=e.i(673507);async function R(e){let t=(0,w.requireAuth)(e);if(t.error)return t.error;let r=process.env.EMAIL,o=process.env.APP_PASSWORD,n=process.env.WEBSITE_URL||"https://pixelatenest.com";if(!r||!o)return v.NextResponse.json({error:"Email credentials not configured"},{status:503});try{let t=await e.json(),{to:a,clientName:i,quotation:s,agencyName:d,agencyPhone:l,agencyEmail:p,agencyWebsite:c}=t;if(!a)return v.NextResponse.json({error:"Recipient email is required"},{status:400});let u=(s.services||[]).reduce((e,t)=>e+t.price*t.qty,0),g=s.date?new Date(s.date).toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}):new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}),x=(s.services||[]).map(e=>`
        <tr>
          <td style="padding:10px 14px;border:1px solid #ddd;font-weight:600;color:#111;">${e.serviceName}</td>
          <td style="padding:10px 14px;border:1px solid #ddd;text-align:center;color:#555;">${e.qty}</td>
          <td style="padding:10px 14px;border:1px solid #ddd;text-align:right;color:#555;">Rs.${e.price.toLocaleString("en-IN")}</td>
          <td style="padding:10px 14px;border:1px solid #ddd;text-align:right;font-weight:700;color:#111;">Rs.${(e.price*e.qty).toLocaleString("en-IN")}</td>
        </tr>`).join(""),f=(s.timeline||[]).map(e=>`
        <tr>
          <td style="padding:10px 14px;border:1px solid #ddd;font-weight:600;color:#111;">${e.phase}</td>
          <td style="padding:10px 14px;border:1px solid #ddd;text-align:right;color:#555;">${e.duration}</td>
        </tr>`).join(""),m=`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f4f4f4;">

  <!-- Header -->
  <div style="background:#111;padding:24px 40px;display:flex;align-items:center;justify-content:space-between;">
    <img src="${n}/assets/images/Logo_White_Name_Large.png" alt="${d||"Pixelate Nest"}" style="height:48px;object-fit:contain;">
    <span style="color:#aaa;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;">Quotation</span>
  </div>

  <!-- Body -->
  <div style="max-width:640px;margin:0 auto;padding:32px 20px;">

    <!-- Quote ID + title block -->
    <div style="background:#fff;border:2px solid #111;margin-bottom:24px;">
      <div style="background:#111;padding:16px 24px;display:flex;justify-content:space-between;align-items:center;">
        <span style="color:#fff;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:0.12em;">${s.quoteId||"QUOTATION"}</span>
        <span style="color:#aaa;font-size:11px;font-weight:700;">${g}</span>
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
        Thank you for considering <strong>${d||"Pixelate Nest"}</strong>. Please find below the details of our quotation for your project. We would be happy to discuss any aspect of this proposal at your convenience.
      </p>
    </div>

    ${x?`
    <!-- Services -->
    <div style="margin-bottom:24px;">
      <div style="background:#111;padding:12px 16px;border:2px solid #111 border-bottom:none;">
        <span style="color:#fff;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;">Services Breakdown</span>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="background:#f0f0f0;">
            <th style="padding:10px 14px;border:1px solid #ddd;text-align:left;font-weight:900;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;">Service</th>
            <th style="padding:10px 14px;border:1px solid #ddd;text-align:center;font-weight:900;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;">Qty</th>
            <th style="padding:10px 14px;border:1px solid #ddd;text-align:right;font-weight:900;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;">Price</th>
            <th style="padding:10px 14px;border:1px solid #ddd;text-align:right;font-weight:900;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;">Total</th>
          </tr>
        </thead>
        <tbody>${x}</tbody>
        <tfoot>
          <tr style="background:#111;">
            <td colspan="3" style="padding:14px;border:1px solid #333;text-align:right;color:#fff;font-weight:900;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;">Grand Total</td>
            <td style="padding:14px;border:1px solid #333;text-align:right;color:#fff;font-weight:900;font-size:18px;">Rs.${u.toLocaleString("en-IN")}</td>
          </tr>
        </tfoot>
      </table>
    </div>
    `:`
    <div style="background:#fff;border:2px solid #111;padding:20px 24px;margin-bottom:24px;text-align:center;">
      <div style="font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#555;margin-bottom:8px;">Total Amount</div>
      <div style="font-size:32px;font-weight:900;color:#111;">Rs.${u.toLocaleString("en-IN")}</div>
    </div>
    `}

    ${f?`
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
        <tbody>${f}</tbody>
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
      <a href="mailto:${p||r}" style="display:inline-block;background:#111;color:#fff;padding:14px 32px;font-weight:900;font-size:12px;text-transform:uppercase;letter-spacing:0.1em;text-decoration:none;">Contact Us</a>
    </div>

  </div>

  <!-- Footer -->
  <div style="background:#111;padding:20px 40px;text-align:center;">
    <p style="margin:0 0 6px;color:#aaa;font-size:11px;font-weight:700;">${d||"Pixelate Nest"} &nbsp;|&nbsp; ${l||"+91 84069 12345"} &nbsp;|&nbsp; ${p||"support@pixelatenest.com"}</p>
    <p style="margin:0;color:#666;font-size:10px;">${c||"www.pixelatenest.com"}</p>
  </div>

</body>
</html>`,h=b.default.createTransport({service:"gmail",auth:{user:r,pass:o}}),y={from:`${d||"Pixelate Nest"} <${r}>`,to:a,subject:`Quotation ${s.quoteId||""} — ${s.title||"Project Proposal"} | ${d||"Pixelate Nest"}`,html:m};if(t.pdfBase64){let e=(s.title||"Quotation").replace(/[^a-zA-Z0-9-_]/g,"-");y.attachments=[{filename:t.pdfFilename||`${s.quoteId||"Quotation"}-${e}.pdf`,content:t.pdfBase64,encoding:"base64",contentType:"application/pdf"}]}return await h.sendMail(y),v.NextResponse.json({success:!0})}catch(e){return console.error("send-quotation-email error:",e),v.NextResponse.json({error:e.message||"Failed to send email"},{status:500})}}e.s(["POST",()=>R],211983);var T=e.i(211983);let E=new t.AppRouteRouteModule({definition:{kind:r.RouteKind.APP_ROUTE,page:"/api/send-quotation-email/route",pathname:"/api/send-quotation-email",filename:"route",bundlePath:""},distDir:".next",relativeProjectDir:"",resolvedPagePath:"[project]/src/app/api/send-quotation-email/route.ts",nextConfigOutput:"",userland:T}),{workAsyncStorage:$,workUnitAsyncStorage:P,serverHooks:N}=E;function C(){return(0,o.patchFetch)({workAsyncStorage:$,workUnitAsyncStorage:P})}async function A(e,t,o){E.isDev&&(0,n.addRequestMeta)(e,"devRequestTimingInternalsEnd",process.hrtime.bigint());let v="/api/send-quotation-email/route";v=v.replace(/\/index$/,"")||"/";let b=await E.prepare(e,t,{srcPage:v,multiZoneDraftMode:!1});if(!b)return t.statusCode=400,t.end("Bad Request"),null==o.waitUntil||o.waitUntil.call(o,Promise.resolve()),null;let{buildId:w,params:R,nextConfig:T,parsedUrl:$,isDraftMode:P,prerenderManifest:N,routerServerContext:C,isOnDemandRevalidate:A,revalidateOnlyGenerated:S,resolvedPathname:k,clientReferenceManifest:z,serverActionsManifest:O}=b,q=(0,d.normalizeAppPath)(v),I=!!(N.dynamicRoutes[q]||N.routes[k]),j=async()=>((null==C?void 0:C.render404)?await C.render404(e,t,$,!1):t.end("This page could not be found"),null);if(I&&!P){let e=!!N.routes[k],t=N.dynamicRoutes[q];if(t&&!1===t.fallback&&!e){if(T.experimental.adapterPath)return await j();throw new h.NoFallbackError}}let _=null;!I||E.isDev||P||(_="/index"===(_=k)?"/":_);let D=!0===E.isDev||!I,H=I&&!D;O&&z&&(0,i.setReferenceManifestsSingleton)({page:v,clientReferenceManifest:z,serverActionsManifest:O,serverModuleMap:(0,s.createServerModuleMap)({serverActionsManifest:O})});let U=e.method||"GET",L=(0,a.getTracer)(),M=L.getActiveScopeSpan(),G={params:R,prerenderManifest:N,renderOpts:{experimental:{authInterrupts:!!T.experimental.authInterrupts},cacheComponents:!!T.cacheComponents,supportsDynamicResponse:D,incrementalCache:(0,n.getRequestMeta)(e,"incrementalCache"),cacheLifeProfiles:T.cacheLife,waitUntil:o.waitUntil,onClose:e=>{t.on("close",e)},onAfterTaskError:void 0,onInstrumentationRequestError:(t,r,o)=>E.onRequestError(e,t,o,C)},sharedContext:{buildId:w}},B=new l.NodeNextRequest(e),F=new l.NodeNextResponse(t),K=p.NextRequestAdapter.fromNodeNextRequest(B,(0,p.signalFromNodeResponse)(t));try{let i=async e=>E.handle(K,G).finally(()=>{if(!e)return;e.setAttributes({"http.status_code":t.statusCode,"next.rsc":!1});let r=L.getRootSpanAttributes();if(!r)return;if(r.get("next.span_type")!==c.BaseServerSpan.handleRequest)return void console.warn(`Unexpected root span type '${r.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let o=r.get("next.route");if(o){let t=`${U} ${o}`;e.setAttributes({"next.route":o,"http.route":o,"next.span_name":t}),e.updateName(t)}else e.updateName(`${U} ${v}`)}),s=!!(0,n.getRequestMeta)(e,"minimalMode"),d=async n=>{var a,d;let l=async({previousCacheEntry:r})=>{try{if(!s&&A&&S&&!r)return t.statusCode=404,t.setHeader("x-nextjs-cache","REVALIDATED"),t.end("This page could not be found"),null;let a=await i(n);e.fetchMetrics=G.renderOpts.fetchMetrics;let d=G.renderOpts.pendingWaitUntil;d&&o.waitUntil&&(o.waitUntil(d),d=void 0);let l=G.renderOpts.collectedTags;if(!I)return await (0,g.sendResponse)(B,F,a,G.renderOpts.pendingWaitUntil),null;{let e=await a.blob(),t=(0,x.toNodeOutgoingHttpHeaders)(a.headers);l&&(t[m.NEXT_CACHE_TAGS_HEADER]=l),!t["content-type"]&&e.type&&(t["content-type"]=e.type);let r=void 0!==G.renderOpts.collectedRevalidate&&!(G.renderOpts.collectedRevalidate>=m.INFINITE_CACHE)&&G.renderOpts.collectedRevalidate,o=void 0===G.renderOpts.collectedExpire||G.renderOpts.collectedExpire>=m.INFINITE_CACHE?void 0:G.renderOpts.collectedExpire;return{value:{kind:y.CachedRouteKind.APP_ROUTE,status:a.status,body:Buffer.from(await e.arrayBuffer()),headers:t},cacheControl:{revalidate:r,expire:o}}}}catch(t){throw(null==r?void 0:r.isStale)&&await E.onRequestError(e,t,{routerKind:"App Router",routePath:v,routeType:"route",revalidateReason:(0,u.getRevalidateReason)({isStaticGeneration:H,isOnDemandRevalidate:A})},C),t}},p=await E.handleResponse({req:e,nextConfig:T,cacheKey:_,routeKind:r.RouteKind.APP_ROUTE,isFallback:!1,prerenderManifest:N,isRoutePPREnabled:!1,isOnDemandRevalidate:A,revalidateOnlyGenerated:S,responseGenerator:l,waitUntil:o.waitUntil,isMinimalMode:s});if(!I)return null;if((null==p||null==(a=p.value)?void 0:a.kind)!==y.CachedRouteKind.APP_ROUTE)throw Object.defineProperty(Error(`Invariant: app-route received invalid cache entry ${null==p||null==(d=p.value)?void 0:d.kind}`),"__NEXT_ERROR_CODE",{value:"E701",enumerable:!1,configurable:!0});s||t.setHeader("x-nextjs-cache",A?"REVALIDATED":p.isMiss?"MISS":p.isStale?"STALE":"HIT"),P&&t.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let c=(0,x.fromNodeOutgoingHttpHeaders)(p.value.headers);return s&&I||c.delete(m.NEXT_CACHE_TAGS_HEADER),!p.cacheControl||t.getHeader("Cache-Control")||c.get("Cache-Control")||c.set("Cache-Control",(0,f.getCacheControlHeader)(p.cacheControl)),await (0,g.sendResponse)(B,F,new Response(p.value.body,{headers:c,status:p.value.status||200})),null};M?await d(M):await L.withPropagatedContext(e.headers,()=>L.trace(c.BaseServerSpan.handleRequest,{spanName:`${U} ${v}`,kind:a.SpanKind.SERVER,attributes:{"http.method":U,"http.target":e.url}},d))}catch(t){if(t instanceof h.NoFallbackError||await E.onRequestError(e,t,{routerKind:"App Router",routePath:q,routeType:"route",revalidateReason:(0,u.getRevalidateReason)({isStaticGeneration:H,isOnDemandRevalidate:A})}),I)throw t;return await (0,g.sendResponse)(B,F,new Response(null,{status:500})),null}}e.s(["handler",()=>A,"patchFetch",()=>C,"routeModule",()=>E,"serverHooks",()=>N,"workAsyncStorage",()=>$,"workUnitAsyncStorage",()=>P],95643)}];

//# sourceMappingURL=_aa57414c._.js.map