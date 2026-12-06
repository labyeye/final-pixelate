module.exports=[285142,e=>{"use strict";var t=e.i(881837),r=e.i(830565),o=e.i(26866);function n(e){let n=(e.headers.get("authorization")||"").replace("Bearer ",""),a=n?(0,r.verifyToken)(n):null;return!a||(0,o.isRevoked)(a.sid)?{decoded:null,error:t.NextResponse.json({error:"unauthorized"},{status:401})}:{decoded:a,error:null}}function a(e,r){let o=n(e);if(o.error)return o;let a=o.decoded;return a?.role&&r.includes(String(a.role).toLowerCase())?o:{decoded:null,error:t.NextResponse.json({error:"forbidden"},{status:403})}}e.s(["requireAuth",()=>n,"requireRole",()=>a])},915419,e=>{"use strict";var t=e.i(65533),r=e.i(19565),o=e.i(466149),n=e.i(178769),a=e.i(460399),i=e.i(136917),s=e.i(849233),d=e.i(415290),l=e.i(591746),p=e.i(663198),c=e.i(881276),u=e.i(742046),g=e.i(805797),x=e.i(803339),f=e.i(784857),h=e.i(463947),m=e.i(193695);e.i(261654);var y=e.i(669556),v=e.i(881837),b=e.i(976339),w=e.i(285142);async function R(e){let t=(0,w.requireAuth)(e);if(t.error)return t.error;let r=process.env.EMAIL,o=process.env.APP_PASSWORD,n=process.env.WEBSITE_URL||"https://pixelatenest.com";if(!r||!o)return v.NextResponse.json({error:"Email credentials not configured"},{status:503});try{let t=await e.json(),{to:a,clientName:i,quotation:s,agencyName:d,agencyPhone:l,agencyEmail:p,agencyWebsite:c}=t;if(!a)return v.NextResponse.json({error:"Recipient email is required"},{status:400});let u=(s.services||[]).reduce((e,t)=>e+t.price*t.qty,0),g=s.date?new Date(s.date).toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}):new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}),x=(s.services||[]).map(e=>`
        <tr>
          <td style="padding:10px 14px;border:1px solid #ddd;font-weight:600;color:#111;">${e.serviceName}</td>
          <td style="padding:10px 14px;border:1px solid #ddd;text-align:center;color:#555;">${e.qty}</td>
          <td style="padding:10px 14px;border:1px solid #ddd;text-align:right;color:#555;">Rs.${e.price.toLocaleString("en-IN")}</td>
          <td style="padding:10px 14px;border:1px solid #ddd;text-align:right;font-weight:700;color:#111;">Rs.${(e.price*e.qty).toLocaleString("en-IN")}</td>
        </tr>`).join(""),f=(s.timeline||[]).map(e=>`
        <tr>
          <td style="padding:10px 14px;border:1px solid #ddd;font-weight:600;color:#111;">${e.phase}</td>
          <td style="padding:10px 14px;border:1px solid #ddd;text-align:right;color:#555;">${e.duration}</td>
        </tr>`).join(""),h=`<!DOCTYPE html>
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
</html>`,m=b.default.createTransport({service:"gmail",auth:{user:r,pass:o}}),y={from:`${d||"Pixelate Nest"} <${r}>`,to:a,subject:`Quotation ${s.quoteId||""} — ${s.title||"Project Proposal"} | ${d||"Pixelate Nest"}`,html:h};if(t.pdfBase64){let e=(s.title||"Quotation").replace(/[^a-zA-Z0-9-_]/g,"-");y.attachments=[{filename:t.pdfFilename||`${s.quoteId||"Quotation"}-${e}.pdf`,content:t.pdfBase64,encoding:"base64",contentType:"application/pdf"}]}return await m.sendMail(y),v.NextResponse.json({success:!0})}catch(e){return console.error("send-quotation-email error:",e),v.NextResponse.json({error:e.message||"Failed to send email"},{status:500})}}e.s(["POST",()=>R],789635);var E=e.i(789635);let N=new t.AppRouteRouteModule({definition:{kind:r.RouteKind.APP_ROUTE,page:"/api/send-quotation-email/route",pathname:"/api/send-quotation-email",filename:"route",bundlePath:""},distDir:".next",relativeProjectDir:"",resolvedPagePath:"[project]/Desktop/Projects/final-pixelate/dashboard/src/app/api/send-quotation-email/route.ts",nextConfigOutput:"",userland:E}),{workAsyncStorage:$,workUnitAsyncStorage:P,serverHooks:T}=N;function A(){return(0,o.patchFetch)({workAsyncStorage:$,workUnitAsyncStorage:P})}async function C(e,t,o){N.isDev&&(0,n.addRequestMeta)(e,"devRequestTimingInternalsEnd",process.hrtime.bigint());let v="/api/send-quotation-email/route";v=v.replace(/\/index$/,"")||"/";let b=await N.prepare(e,t,{srcPage:v,multiZoneDraftMode:!1});if(!b)return t.statusCode=400,t.end("Bad Request"),null==o.waitUntil||o.waitUntil.call(o,Promise.resolve()),null;let{buildId:w,params:R,nextConfig:E,parsedUrl:$,isDraftMode:P,prerenderManifest:T,routerServerContext:A,isOnDemandRevalidate:C,revalidateOnlyGenerated:k,resolvedPathname:S,clientReferenceManifest:z,serverActionsManifest:q}=b,I=(0,d.normalizeAppPath)(v),O=!!(T.dynamicRoutes[I]||T.routes[S]),_=async()=>((null==A?void 0:A.render404)?await A.render404(e,t,$,!1):t.end("This page could not be found"),null);if(O&&!P){let e=!!T.routes[S],t=T.dynamicRoutes[I];if(t&&!1===t.fallback&&!e){if(E.experimental.adapterPath)return await _();throw new m.NoFallbackError}}let j=null;!O||N.isDev||P||(j="/index"===(j=S)?"/":j);let D=!0===N.isDev||!O,H=O&&!D;q&&z&&(0,i.setReferenceManifestsSingleton)({page:v,clientReferenceManifest:z,serverActionsManifest:q,serverModuleMap:(0,s.createServerModuleMap)({serverActionsManifest:q})});let U=e.method||"GET",M=(0,a.getTracer)(),L=M.getActiveScopeSpan(),B={params:R,prerenderManifest:T,renderOpts:{experimental:{authInterrupts:!!E.experimental.authInterrupts},cacheComponents:!!E.cacheComponents,supportsDynamicResponse:D,incrementalCache:(0,n.getRequestMeta)(e,"incrementalCache"),cacheLifeProfiles:E.cacheLife,waitUntil:o.waitUntil,onClose:e=>{t.on("close",e)},onAfterTaskError:void 0,onInstrumentationRequestError:(t,r,o)=>N.onRequestError(e,t,o,A)},sharedContext:{buildId:w}},F=new l.NodeNextRequest(e),K=new l.NodeNextResponse(t),Q=p.NextRequestAdapter.fromNodeNextRequest(F,(0,p.signalFromNodeResponse)(t));try{let i=async e=>N.handle(Q,B).finally(()=>{if(!e)return;e.setAttributes({"http.status_code":t.statusCode,"next.rsc":!1});let r=M.getRootSpanAttributes();if(!r)return;if(r.get("next.span_type")!==c.BaseServerSpan.handleRequest)return void console.warn(`Unexpected root span type '${r.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let o=r.get("next.route");if(o){let t=`${U} ${o}`;e.setAttributes({"next.route":o,"http.route":o,"next.span_name":t}),e.updateName(t)}else e.updateName(`${U} ${v}`)}),s=!!(0,n.getRequestMeta)(e,"minimalMode"),d=async n=>{var a,d;let l=async({previousCacheEntry:r})=>{try{if(!s&&C&&k&&!r)return t.statusCode=404,t.setHeader("x-nextjs-cache","REVALIDATED"),t.end("This page could not be found"),null;let a=await i(n);e.fetchMetrics=B.renderOpts.fetchMetrics;let d=B.renderOpts.pendingWaitUntil;d&&o.waitUntil&&(o.waitUntil(d),d=void 0);let l=B.renderOpts.collectedTags;if(!O)return await (0,g.sendResponse)(F,K,a,B.renderOpts.pendingWaitUntil),null;{let e=await a.blob(),t=(0,x.toNodeOutgoingHttpHeaders)(a.headers);l&&(t[h.NEXT_CACHE_TAGS_HEADER]=l),!t["content-type"]&&e.type&&(t["content-type"]=e.type);let r=void 0!==B.renderOpts.collectedRevalidate&&!(B.renderOpts.collectedRevalidate>=h.INFINITE_CACHE)&&B.renderOpts.collectedRevalidate,o=void 0===B.renderOpts.collectedExpire||B.renderOpts.collectedExpire>=h.INFINITE_CACHE?void 0:B.renderOpts.collectedExpire;return{value:{kind:y.CachedRouteKind.APP_ROUTE,status:a.status,body:Buffer.from(await e.arrayBuffer()),headers:t},cacheControl:{revalidate:r,expire:o}}}}catch(t){throw(null==r?void 0:r.isStale)&&await N.onRequestError(e,t,{routerKind:"App Router",routePath:v,routeType:"route",revalidateReason:(0,u.getRevalidateReason)({isStaticGeneration:H,isOnDemandRevalidate:C})},A),t}},p=await N.handleResponse({req:e,nextConfig:E,cacheKey:j,routeKind:r.RouteKind.APP_ROUTE,isFallback:!1,prerenderManifest:T,isRoutePPREnabled:!1,isOnDemandRevalidate:C,revalidateOnlyGenerated:k,responseGenerator:l,waitUntil:o.waitUntil,isMinimalMode:s});if(!O)return null;if((null==p||null==(a=p.value)?void 0:a.kind)!==y.CachedRouteKind.APP_ROUTE)throw Object.defineProperty(Error(`Invariant: app-route received invalid cache entry ${null==p||null==(d=p.value)?void 0:d.kind}`),"__NEXT_ERROR_CODE",{value:"E701",enumerable:!1,configurable:!0});s||t.setHeader("x-nextjs-cache",C?"REVALIDATED":p.isMiss?"MISS":p.isStale?"STALE":"HIT"),P&&t.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let c=(0,x.fromNodeOutgoingHttpHeaders)(p.value.headers);return s&&O||c.delete(h.NEXT_CACHE_TAGS_HEADER),!p.cacheControl||t.getHeader("Cache-Control")||c.get("Cache-Control")||c.set("Cache-Control",(0,f.getCacheControlHeader)(p.cacheControl)),await (0,g.sendResponse)(F,K,new Response(p.value.body,{headers:c,status:p.value.status||200})),null};L?await d(L):await M.withPropagatedContext(e.headers,()=>M.trace(c.BaseServerSpan.handleRequest,{spanName:`${U} ${v}`,kind:a.SpanKind.SERVER,attributes:{"http.method":U,"http.target":e.url}},d))}catch(t){if(t instanceof m.NoFallbackError||await N.onRequestError(e,t,{routerKind:"App Router",routePath:I,routeType:"route",revalidateReason:(0,u.getRevalidateReason)({isStaticGeneration:H,isOnDemandRevalidate:C})}),O)throw t;return await (0,g.sendResponse)(F,K,new Response(null,{status:500})),null}}e.s(["handler",()=>C,"patchFetch",()=>A,"routeModule",()=>N,"serverHooks",()=>T,"workAsyncStorage",()=>$,"workUnitAsyncStorage",()=>P],915419)}];

//# sourceMappingURL=Desktop_Projects_final-pixelate_dashboard_89fe24f1._.js.map