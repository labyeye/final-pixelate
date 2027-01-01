module.exports=[993327,e=>{"use strict";var t=e.i(797971),n=e.i(481552),o=e.i(285948),a=e.i(422885),i=e.i(538835),r=e.i(25207),s=e.i(953445),l=e.i(800254),d=e.i(598206),p=e.i(595645),c=e.i(634586),u=e.i(217089),g=e.i(18297),f=e.i(908465),x=e.i(610567),m=e.i(984483),h=e.i(193695);e.i(207146);var y=e.i(926691),b=e.i(755524),v=e.i(717562),w=e.i(839589),R=e.i(108613),$=e.i(381769),E=e.i(884703),P=e.i(350437),N=e.i(236005);async function T(e){let t=(0,R.requireAuth)(e);if(t.error)return t.error;let n=process.env.EMAIL,o=process.env.APP_PASSWORD,a=process.env.WEBSITE_URL||"https://pixelatenest.com";if(!n||!o)return v.NextResponse.json({error:"Email credentials not configured"},{status:503});try{let i=await e.json(),{to:r,clientName:s,quotation:l,agencyName:d,agencyPhone:p,agencyEmail:c,agencyWebsite:u}=i;if(!r&&!i.preview)return v.NextResponse.json({error:"Recipient email is required"},{status:400});let g=(0,b.quotationTotal)(l),f="client"!==t.decoded.role&&$.ObjectId.isValid(String(i.quotationId||""))?await P.findById("quotations",String(i.quotationId)):null,x=!f||f.clientSignature||(0,N.cannotSign)(f)?"":await (0,N.signUrl)(String(f._id)).catch(()=>""),m=l.date?new Date(l.date).toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}):new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}),h=(l.services||[]).map(e=>`<tr><td style="padding:10px 14px;border:1px solid #ddd;font-weight:600;color:#111;">${e.serviceName}</td></tr>`).join(""),y=(0,b.priceRows)(l).map(e=>`<tr><td style="padding:10px 14px;border:1px solid #ddd;color:#111;">${e.name}</td><td style="padding:10px 14px;border:1px solid #ddd;text-align:right;font-weight:700;color:#111;">Rs.${e.amount.toLocaleString("en-IN")}</td></tr>`).join(""),R=(l.timeline||[]).map(e=>`
        <tr>
          <td style="padding:10px 14px;border:1px solid #ddd;font-weight:600;color:#111;">${e.phase}</td>
          <td style="padding:10px 14px;border:1px solid #ddd;text-align:right;color:#555;">${e.duration}</td>
        </tr>`).join(""),T=`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f4f4f4;">

  <!-- Header -->
  <div style="background:#111;padding:24px 40px;display:flex;align-items:center;justify-content:space-between;">
    <img src="${a}/assets/images/Logo_White_Name_Large.png" alt="${d||"Pixelate Nest"}" style="height:48px;object-fit:contain;">
    <span style="color:#aaa;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;">Quotation</span>
  </div>

  <!-- Body -->
  <div style="max-width:640px;margin:0 auto;padding:32px 20px;">

    <!-- Quote ID + title block -->
    <div style="background:#fff;border:2px solid #111;margin-bottom:24px;">
      <div style="background:#111;padding:16px 24px;display:flex;justify-content:space-between;align-items:center;">
        <span style="color:#fff;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:0.12em;">${l.quoteId||"QUOTATION"}</span>
        <span style="color:#aaa;font-size:11px;font-weight:700;">${m}</span>
      </div>
      <div style="padding:24px;">
        <h1 style="margin:0 0 8px;font-size:26px;font-weight:900;color:#111;text-transform:uppercase;letter-spacing:-0.01em;">${l.title||"Project Quotation"}</h1>
        <p style="margin:0;font-size:14px;color:#555;">Prepared for <strong>${s}</strong></p>
      </div>
    </div>

    <!-- Greeting -->
    <div style="background:#fff;border:2px solid #111;padding:20px 24px;margin-bottom:24px;">
      <p style="margin:0 0 12px;font-size:15px;color:#111;">Dear <strong>${s}</strong>,</p>
      <p style="margin:0;font-size:14px;color:#555;line-height:1.7;">
        Thank you for considering <strong>${d||"Pixelate Nest"}</strong>. Please find below the details of our quotation for your project. We would be happy to discuss any aspect of this proposal at your convenience.
      </p>
    </div>

    ${h?`
    <!-- Services -->
    <div style="margin-bottom:24px;">
      <div style="background:#111;padding:12px 16px;"><span style="color:#fff;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;">Services</span></div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;background:#fff;"><tbody>${h}</tbody></table>
    </div>`:""}

    ${y?`
    <!-- Pricing -->
    <div style="margin-bottom:24px;">
      <table style="width:100%;border-collapse:collapse;font-size:13px;background:#fff;">
        <tbody>${y}</tbody>
        <tfoot><tr style="background:#111;"><td style="padding:14px;color:#fff;font-weight:900;text-transform:uppercase;">Grand Total</td><td style="padding:14px;text-align:right;color:#fff;font-weight:900;font-size:18px;">Rs.${g.toLocaleString("en-IN")}</td></tr></tfoot>
      </table>
    </div>`:""}

    ${R?`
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
        <tbody>${R}</tbody>
      </table>
    </div>
    `:""}

    ${l.paymentTerms?`
    <!-- Payment Terms -->
    <div style="background:#fff;border:2px solid #111;padding:20px 24px;margin-bottom:24px;">
      <div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#555;margin-bottom:8px;">Payment Terms</div>
      <p style="margin:0;font-size:13px;color:#333;line-height:1.7;">${l.paymentTerms}</p>
    </div>
    `:""}

    ${l.notes?`
    <!-- Notes -->
    <div style="background:#fff;border:2px solid #111;padding:20px 24px;margin-bottom:24px;">
      <div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#555;margin-bottom:8px;">Notes</div>
      <p style="margin:0;font-size:13px;color:#333;line-height:1.7;">${l.notes}</p>
    </div>
    `:""}

    <!-- CTA -->
    <div style="text-align:center;margin-bottom:32px;">
      ${x?`<p style="font-size:14px;color:#555;margin-bottom:16px;">Happy with the quotation? You can accept and sign it online.</p>
      <p style="margin:0 0 28px;"><a href="${x}" style="display:inline-block;background:#044bab;color:#fff;padding:14px 32px;font-weight:900;font-size:14px;text-decoration:none;">Review and sign</a></p>`:""}
      <p style="font-size:14px;color:#555;margin-bottom:16px;">Have questions? We are here to help.</p>
      <a href="mailto:${c||n}" style="display:inline-block;background:#111;color:#fff;padding:14px 32px;font-weight:900;font-size:12px;text-transform:uppercase;letter-spacing:0.1em;text-decoration:none;">Contact Us</a>
    </div>

  </div>

  <!-- Footer -->
  <div style="background:#111;padding:20px 40px;text-align:center;">
    <p style="margin:0 0 6px;color:#aaa;font-size:11px;font-weight:700;">${d||"Pixelate Nest"} &nbsp;|&nbsp; ${p||"+91 84069 12345"} &nbsp;|&nbsp; ${c||"support@pixelatenest.com"}</p>
    <p style="margin:0;color:#666;font-size:10px;">${u||"www.pixelatenest.com"}</p>
  </div>

</body>
</html>`,A=`Quotation ${l.quoteId||""} — ${l.title||"Project Proposal"} | ${d||"Pixelate Nest"}`;if(i.preview)return v.NextResponse.json({subject:A,html:T});let C=w.default.createTransport({service:"gmail",auth:{user:n,pass:o}}),S={from:`${d||"Pixelate Nest"} <${n}>`,to:r,subject:A,html:T};if(i.pdfBase64){let e=(l.title||"Quotation").replace(/[^a-zA-Z0-9-_]/g,"-");S.attachments=[{filename:i.pdfFilename||i.fileName||`${l.quoteId||"Quotation"}-${e}.pdf`,content:i.pdfBase64,encoding:"base64",contentType:"application/pdf"}]}return await C.sendMail(S),$.ObjectId.isValid(String(i.quotationId||""))&&await (await (0,E.getDb)()).collection("quotations").updateOne({_id:new $.ObjectId(String(i.quotationId)),emailedAt:{$exists:!1}},{$set:{emailedAt:new Date}}).catch(e=>console.error("emailedAt not saved:",e)),v.NextResponse.json({success:!0})}catch(e){return console.error("send-quotation-email error:",e),v.NextResponse.json({error:e.message||"Failed to send email"},{status:500})}}e.s(["POST",()=>T],333019);var A=e.i(333019);let C=new t.AppRouteRouteModule({definition:{kind:n.RouteKind.APP_ROUTE,page:"/api/send-quotation-email/route",pathname:"/api/send-quotation-email",filename:"route",bundlePath:""},distDir:".next",relativeProjectDir:"",resolvedPagePath:"[project]/Desktop/Projects/Pixelate Nest/final-pixelate/dashboard/src/app/api/send-quotation-email/route.ts",nextConfigOutput:"",userland:A}),{workAsyncStorage:S,workUnitAsyncStorage:k,serverHooks:q}=C;function I(){return(0,o.patchFetch)({workAsyncStorage:S,workUnitAsyncStorage:k})}async function O(e,t,o){C.isDev&&(0,a.addRequestMeta)(e,"devRequestTimingInternalsEnd",process.hrtime.bigint());let b="/api/send-quotation-email/route";b=b.replace(/\/index$/,"")||"/";let v=await C.prepare(e,t,{srcPage:b,multiZoneDraftMode:!1});if(!v)return t.statusCode=400,t.end("Bad Request"),null==o.waitUntil||o.waitUntil.call(o,Promise.resolve()),null;let{buildId:w,params:R,nextConfig:$,parsedUrl:E,isDraftMode:P,prerenderManifest:N,routerServerContext:T,isOnDemandRevalidate:A,revalidateOnlyGenerated:S,resolvedPathname:k,clientReferenceManifest:q,serverActionsManifest:I}=v,O=(0,l.normalizeAppPath)(b),_=!!(N.dynamicRoutes[O]||N.routes[k]),j=async()=>((null==T?void 0:T.render404)?await T.render404(e,t,E,!1):t.end("This page could not be found"),null);if(_&&!P){let e=!!N.routes[k],t=N.dynamicRoutes[O];if(t&&!1===t.fallback&&!e){if($.experimental.adapterPath)return await j();throw new h.NoFallbackError}}let z=null;!_||C.isDev||P||(z="/index"===(z=k)?"/":z);let D=!0===C.isDev||!_,H=_&&!D;I&&q&&(0,r.setReferenceManifestsSingleton)({page:b,clientReferenceManifest:q,serverActionsManifest:I,serverModuleMap:(0,s.createServerModuleMap)({serverActionsManifest:I})});let U=e.method||"GET",M=(0,i.getTracer)(),L=M.getActiveScopeSpan(),F={params:R,prerenderManifest:N,renderOpts:{experimental:{authInterrupts:!!$.experimental.authInterrupts},cacheComponents:!!$.cacheComponents,supportsDynamicResponse:D,incrementalCache:(0,a.getRequestMeta)(e,"incrementalCache"),cacheLifeProfiles:$.cacheLife,waitUntil:o.waitUntil,onClose:e=>{t.on("close",e)},onAfterTaskError:void 0,onInstrumentationRequestError:(t,n,o)=>C.onRequestError(e,t,o,T)},sharedContext:{buildId:w}},B=new d.NodeNextRequest(e),K=new d.NodeNextResponse(t),Q=p.NextRequestAdapter.fromNodeNextRequest(B,(0,p.signalFromNodeResponse)(t));try{let r=async e=>C.handle(Q,F).finally(()=>{if(!e)return;e.setAttributes({"http.status_code":t.statusCode,"next.rsc":!1});let n=M.getRootSpanAttributes();if(!n)return;if(n.get("next.span_type")!==c.BaseServerSpan.handleRequest)return void console.warn(`Unexpected root span type '${n.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let o=n.get("next.route");if(o){let t=`${U} ${o}`;e.setAttributes({"next.route":o,"http.route":o,"next.span_name":t}),e.updateName(t)}else e.updateName(`${U} ${b}`)}),s=!!(0,a.getRequestMeta)(e,"minimalMode"),l=async a=>{var i,l;let d=async({previousCacheEntry:n})=>{try{if(!s&&A&&S&&!n)return t.statusCode=404,t.setHeader("x-nextjs-cache","REVALIDATED"),t.end("This page could not be found"),null;let i=await r(a);e.fetchMetrics=F.renderOpts.fetchMetrics;let l=F.renderOpts.pendingWaitUntil;l&&o.waitUntil&&(o.waitUntil(l),l=void 0);let d=F.renderOpts.collectedTags;if(!_)return await (0,g.sendResponse)(B,K,i,F.renderOpts.pendingWaitUntil),null;{let e=await i.blob(),t=(0,f.toNodeOutgoingHttpHeaders)(i.headers);d&&(t[m.NEXT_CACHE_TAGS_HEADER]=d),!t["content-type"]&&e.type&&(t["content-type"]=e.type);let n=void 0!==F.renderOpts.collectedRevalidate&&!(F.renderOpts.collectedRevalidate>=m.INFINITE_CACHE)&&F.renderOpts.collectedRevalidate,o=void 0===F.renderOpts.collectedExpire||F.renderOpts.collectedExpire>=m.INFINITE_CACHE?void 0:F.renderOpts.collectedExpire;return{value:{kind:y.CachedRouteKind.APP_ROUTE,status:i.status,body:Buffer.from(await e.arrayBuffer()),headers:t},cacheControl:{revalidate:n,expire:o}}}}catch(t){throw(null==n?void 0:n.isStale)&&await C.onRequestError(e,t,{routerKind:"App Router",routePath:b,routeType:"route",revalidateReason:(0,u.getRevalidateReason)({isStaticGeneration:H,isOnDemandRevalidate:A})},T),t}},p=await C.handleResponse({req:e,nextConfig:$,cacheKey:z,routeKind:n.RouteKind.APP_ROUTE,isFallback:!1,prerenderManifest:N,isRoutePPREnabled:!1,isOnDemandRevalidate:A,revalidateOnlyGenerated:S,responseGenerator:d,waitUntil:o.waitUntil,isMinimalMode:s});if(!_)return null;if((null==p||null==(i=p.value)?void 0:i.kind)!==y.CachedRouteKind.APP_ROUTE)throw Object.defineProperty(Error(`Invariant: app-route received invalid cache entry ${null==p||null==(l=p.value)?void 0:l.kind}`),"__NEXT_ERROR_CODE",{value:"E701",enumerable:!1,configurable:!0});s||t.setHeader("x-nextjs-cache",A?"REVALIDATED":p.isMiss?"MISS":p.isStale?"STALE":"HIT"),P&&t.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let c=(0,f.fromNodeOutgoingHttpHeaders)(p.value.headers);return s&&_||c.delete(m.NEXT_CACHE_TAGS_HEADER),!p.cacheControl||t.getHeader("Cache-Control")||c.get("Cache-Control")||c.set("Cache-Control",(0,x.getCacheControlHeader)(p.cacheControl)),await (0,g.sendResponse)(B,K,new Response(p.value.body,{headers:c,status:p.value.status||200})),null};L?await l(L):await M.withPropagatedContext(e.headers,()=>M.trace(c.BaseServerSpan.handleRequest,{spanName:`${U} ${b}`,kind:i.SpanKind.SERVER,attributes:{"http.method":U,"http.target":e.url}},l))}catch(t){if(t instanceof h.NoFallbackError||await C.onRequestError(e,t,{routerKind:"App Router",routePath:O,routeType:"route",revalidateReason:(0,u.getRevalidateReason)({isStaticGeneration:H,isOnDemandRevalidate:A})}),_)throw t;return await (0,g.sendResponse)(B,K,new Response(null,{status:500})),null}}e.s(["handler",()=>O,"patchFetch",()=>I,"routeModule",()=>C,"serverHooks",()=>q,"workAsyncStorage",()=>S,"workUnitAsyncStorage",()=>k],993327)}];

//# sourceMappingURL=db7fc_next_dist_esm_build_templates_app-route_b6c5efd7.js.map