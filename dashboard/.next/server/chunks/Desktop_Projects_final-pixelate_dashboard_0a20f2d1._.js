module.exports=[26866,e=>{"use strict";var t=e.i(254799),a=e.i(976339),r=e.i(381769),n=e.i(167406),o=e.i(830565);let i="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";function s(){let e="",a="";for(let a of t.default.randomBytes(20))e+=a.toString(2).padStart(8,"0");for(let t=0;t<160;t+=5)a+=i[parseInt(e.slice(t,t+5),2)];return a}function l(e,a){let r=String(a).replace(/\s/g,"");if(!/^\d{6}$/.test(r))return!1;let n=Math.floor(Date.now()/3e4);return[-1,0,1].some(a=>{var o;let s,l,d;return o=n+a,(s=Buffer.alloc(8)).writeBigUInt64BE(BigInt(o)),d=15&(l=t.default.createHmac("sha1",(e=>{let t="";for(let a of e)t+=i.indexOf(a).toString(2).padStart(5,"0");let a=[];for(let e=0;e+8<=t.length;e+=8)a.push(parseInt(t.slice(e,e+8),2));return Buffer.from(a)})(e)).update(s).digest())[19],String(((127&l[d])<<24|l[d+1]<<16|l[d+2]<<8|l[d+3])%1e6).padStart(6,"0")===r})}let d=()=>{let e=process.env.JWT_SECRET?.trim();if(!e)throw Error("JWT_SECRET is not configured");return t.default.createHash("sha256").update("totp:"+e).digest()};function p(e){let a=t.default.randomBytes(12),r=t.default.createCipheriv("aes-256-gcm",d(),a),n=Buffer.concat([r.update(e,"utf8"),r.final()]);return Buffer.concat([a,r.getAuthTag(),n]).toString("base64url")}function c(e){let a=Buffer.from(e,"base64url"),r=t.default.createDecipheriv("aes-256-gcm",d(),a.subarray(0,12));return r.setAuthTag(a.subarray(12,28)),Buffer.concat([r.update(a.subarray(28)),r.final()]).toString("utf8")}let u=e=>t.default.createHash("sha256").update(e).digest("hex"),f=e=>String(e).toLowerCase().replace(/[^a-f0-9]/g,"");function g(){let e=Array.from({length:8},()=>t.default.randomBytes(4).toString("hex"));return{plain:e.map(e=>`${e.slice(0,4)}-${e.slice(4)}`),hashes:e.map(u)}}async function m(){return(await (0,n.getDb)()).collection("users")}async function h(e){let t=[String(e)];return r.ObjectId.isValid(String(e))&&t.push(new r.ObjectId(String(e))),(await m()).findOne({_id:{$in:t}})}async function x(e,t,r){let{EMAIL:n,APP_PASSWORD:o}=process.env;if(!n||!o)throw Error("EMAIL/APP_PASSWORD not set");await a.default.createTransport({service:"gmail",auth:{user:n,pass:o}}).sendMail({from:`Pixelate Nest <${n}>`,to:e,subject:"Your Pixelate Nest unlock code",html:`<p>Hi ${String(t||"there").replace(/[<>&]/g,"")},</p><p>Your code to unlock your CRM account is <b style="font-size:20px;letter-spacing:3px">${r}</b>. It is valid for 10 minutes.</p><p>If you did not try to sign in, ignore this email and consider changing your password.</p>`})}function y(e){return"string"!=typeof e||e.length<8?"Use at least 8 characters":/[a-z]/.test(e)&&/[A-Z]/.test(e)?/\d/.test(e)?null:"Add at least one number":"Use both upper and lower case letters"}async function v(e,t,a,r={}){try{await (await (0,n.getDb)()).collection("erp_events").insertOne({type:e,email:t,details:{message:a,...r},createdAt:new Date})}catch{}}let b=e=>({ip:(e.headers.get("x-forwarded-for")||"").split(",")[0].trim()||e.headers.get("x-real-ip")||"",ua:(e.headers.get("user-agent")||"").slice(0,200)}),w=()=>global._revokedSids??=new Set;async function R(e,t={}){let a=(await (0,n.getDb)()).collection("auth_sessions"),r={userId:String(e),revoked:{$ne:!0},exp:{$gt:new Date}};t.sid&&(r.sid=t.sid),t.exceptSid&&(r.sid={$ne:t.exceptSid});let o=await a.find(r,{projection:{sid:1}}).toArray();return o.forEach(e=>w().add(e.sid)),await a.updateMany(r,{$set:{revoked:!0,revokedAt:new Date}}),o.length}async function T(e,a,r){let i=t.default.randomUUID(),{ip:s,ua:l}=b(a),d=await (0,n.getDb)();return await d.collection("auth_sessions").insertOne({sid:i,userId:String(e._id),email:e.email,ip:s,ua:l,method:r,createdAt:new Date,exp:new Date(Date.now()+7*864e5)}),await d.collection("users").updateOne({_id:e._id},{$set:{loginFailed:0},$unset:{loginLockUntil:"",unlockOtp:"",loginOtp:""}}),await v("login",e.email,"passkey"===r?"User logged in (passkey)":"2fa"===r?"User logged in (2FA)":"trusted-device"===r?"User logged in (trusted device)":"otp"===r?"User logged in (WhatsApp OTP)":"User logged in",{ip:s,ua:l,userId:e._id,adminName:e.name}),{token:(0,o.signToken)({id:e._id,email:e.email,role:e.role,clientId:e.clientId,sid:i}),user:{id:e._id,email:e.email,name:e.name,role:e.role,allowedPages:e.allowedPages,clientId:e.clientId}}}!async function(){if(!global._revokedLoaded){global._revokedLoaded=!0;try{(await (await (0,n.getDb)()).collection("auth_sessions").find({revoked:!0,exp:{$gt:new Date}},{projection:{sid:1}}).toArray()).forEach(e=>w().add(e.sid))}catch{global._revokedLoaded=!1}}}(),e.s(["LOCK_MS",0,9e5,"MAX_FAILS",0,3,"audit",()=>v,"clientInfo",0,b,"findUserById",()=>h,"hashBackup",0,e=>u(f(e)),"hashOtp",0,e=>u("otp:"+e),"isRevoked",0,e=>!!e&&w().has(e),"issueLogin",()=>T,"newBackupCodes",()=>g,"newOtp",0,()=>String(t.default.randomInt(0,1e6)).padStart(6,"0"),"newSecret",()=>s,"normCode",0,f,"otpauthUrl",0,(e,t)=>`otpauth://totp/${encodeURIComponent("Pixelate Nest CRM:"+t)}?secret=${e}&issuer=${encodeURIComponent("Pixelate Nest CRM")}`,"passwordProblem",()=>y,"revokeSessions",()=>R,"seal",()=>p,"sendOtpMail",()=>x,"unseal",()=>c,"usersCol",()=>m,"verifyTotp",()=>l])},285142,e=>{"use strict";let t=[["GET POST PATCH PUT DELETE",/^\/api\/auth(\/|$)/],["GET PATCH POST",/^\/api\/me$/],["POST",/^\/api\/upload\/avatar$/],["GET",/^\/api\/(projects|invoices|quotations|clients|tasks|my\/dashboard|settings\/client-sidebar)$/],["POST",/^\/api\/erp-events$/],["GET POST",/^\/api\/support-tickets$/],["GET POST",/^\/api\/payment-proofs$/],["POST",/^\/api\/projects\/[^/]+\/review$/],["GET",/^\/api\/deliverables$/],["GET",/^\/api\/payment-proofs\/[^/]+$/],["GET PATCH DELETE",/^\/api\/support-tickets\/[^/]+$/]];var a=e.i(881837),r=e.i(830565),n=e.i(26866);function o(e){var o;let i,s=(e.headers.get("authorization")||"").replace("Bearer ",""),l=s?(0,r.verifyToken)(s):null;return!l||(0,n.isRevoked)(l.sid)?{decoded:null,error:a.NextResponse.json({error:"unauthorized"},{status:401})}:"client"!==String(l.role).toLowerCase()||(o=e.method,i=new URL(e.url).pathname.replace(/\/+$/,""),t.some(([e,t])=>e.split(" ").includes(o)&&t.test(i)))?{decoded:l,error:null}:{decoded:null,error:a.NextResponse.json({error:"forbidden"},{status:403})}}function i(e,t){let r=o(e);if(r.error)return r;let n=r.decoded;return n?.role&&t.includes(String(n.role).toLowerCase())?r:{decoded:null,error:a.NextResponse.json({error:"forbidden"},{status:403})}}e.s(["requireAuth",()=>o,"requireRole",()=>i],285142)},825307,e=>{"use strict";function t(e){let t=(e?.lineItems||[]).map(e=>({name:String(e?.name||"").trim()||"Project cost",amount:Number(e?.total)||0})).filter(e=>e.amount>0);return t.length?t:(e?.services||[]).map(e=>({name:String(e?.serviceName||"Service"),amount:(Number(e?.price)||0)*(Number(e?.qty)||1)})).filter(e=>e.amount>0)}e.s(["priceRows",()=>t,"quotationTotal",0,e=>t(e).reduce((e,t)=>e+t.amount,0)])},915419,e=>{"use strict";var t=e.i(65533),a=e.i(19565),r=e.i(466149),n=e.i(178769),o=e.i(460399),i=e.i(136917),s=e.i(849233),l=e.i(415290),d=e.i(591746),p=e.i(663198),c=e.i(881276),u=e.i(742046),f=e.i(805797),g=e.i(803339),m=e.i(784857),h=e.i(463947),x=e.i(193695);e.i(261654);var y=e.i(669556),v=e.i(825307),b=e.i(881837),w=e.i(976339),R=e.i(285142);async function T(e){let t=(0,R.requireAuth)(e);if(t.error)return t.error;let a=process.env.EMAIL,r=process.env.APP_PASSWORD,n=process.env.WEBSITE_URL||"https://pixelatenest.com";if(!a||!r)return b.NextResponse.json({error:"Email credentials not configured"},{status:503});try{let t=await e.json(),{to:o,clientName:i,quotation:s,agencyName:l,agencyPhone:d,agencyEmail:p,agencyWebsite:c}=t;if(!o)return b.NextResponse.json({error:"Recipient email is required"},{status:400});let u=(0,v.quotationTotal)(s),f=s.date?new Date(s.date).toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}):new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}),g=(s.services||[]).map(e=>`<tr><td style="padding:10px 14px;border:1px solid #ddd;font-weight:600;color:#111;">${e.serviceName}</td></tr>`).join(""),m=(0,v.priceRows)(s).map(e=>`<tr><td style="padding:10px 14px;border:1px solid #ddd;color:#111;">${e.name}</td><td style="padding:10px 14px;border:1px solid #ddd;text-align:right;font-weight:700;color:#111;">Rs.${e.amount.toLocaleString("en-IN")}</td></tr>`).join(""),h=(s.timeline||[]).map(e=>`
        <tr>
          <td style="padding:10px 14px;border:1px solid #ddd;font-weight:600;color:#111;">${e.phase}</td>
          <td style="padding:10px 14px;border:1px solid #ddd;text-align:right;color:#555;">${e.duration}</td>
        </tr>`).join(""),x=`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f4f4f4;">

  <!-- Header -->
  <div style="background:#111;padding:24px 40px;display:flex;align-items:center;justify-content:space-between;">
    <img src="${n}/assets/images/Logo_White_Name_Large.png" alt="${l||"Pixelate Nest"}" style="height:48px;object-fit:contain;">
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

    ${h?`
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
        <tbody>${h}</tbody>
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
      <a href="mailto:${p||a}" style="display:inline-block;background:#111;color:#fff;padding:14px 32px;font-weight:900;font-size:12px;text-transform:uppercase;letter-spacing:0.1em;text-decoration:none;">Contact Us</a>
    </div>

  </div>

  <!-- Footer -->
  <div style="background:#111;padding:20px 40px;text-align:center;">
    <p style="margin:0 0 6px;color:#aaa;font-size:11px;font-weight:700;">${l||"Pixelate Nest"} &nbsp;|&nbsp; ${d||"+91 84069 12345"} &nbsp;|&nbsp; ${p||"support@pixelatenest.com"}</p>
    <p style="margin:0;color:#666;font-size:10px;">${c||"www.pixelatenest.com"}</p>
  </div>

</body>
</html>`,y=w.default.createTransport({service:"gmail",auth:{user:a,pass:r}}),R={from:`${l||"Pixelate Nest"} <${a}>`,to:o,subject:`Quotation ${s.quoteId||""} — ${s.title||"Project Proposal"} | ${l||"Pixelate Nest"}`,html:x};if(t.pdfBase64){let e=(s.title||"Quotation").replace(/[^a-zA-Z0-9-_]/g,"-");R.attachments=[{filename:t.pdfFilename||`${s.quoteId||"Quotation"}-${e}.pdf`,content:t.pdfBase64,encoding:"base64",contentType:"application/pdf"}]}return await y.sendMail(R),b.NextResponse.json({success:!0})}catch(e){return console.error("send-quotation-email error:",e),b.NextResponse.json({error:e.message||"Failed to send email"},{status:500})}}e.s(["POST",()=>T],789635);var S=e.i(789635);let $=new t.AppRouteRouteModule({definition:{kind:a.RouteKind.APP_ROUTE,page:"/api/send-quotation-email/route",pathname:"/api/send-quotation-email",filename:"route",bundlePath:""},distDir:".next",relativeProjectDir:"",resolvedPagePath:"[project]/Desktop/Projects/final-pixelate/dashboard/src/app/api/send-quotation-email/route.ts",nextConfigOutput:"",userland:S}),{workAsyncStorage:E,workUnitAsyncStorage:P,serverHooks:A}=$;function k(){return(0,r.patchFetch)({workAsyncStorage:E,workUnitAsyncStorage:P})}async function C(e,t,r){$.isDev&&(0,n.addRequestMeta)(e,"devRequestTimingInternalsEnd",process.hrtime.bigint());let v="/api/send-quotation-email/route";v=v.replace(/\/index$/,"")||"/";let b=await $.prepare(e,t,{srcPage:v,multiZoneDraftMode:!1});if(!b)return t.statusCode=400,t.end("Bad Request"),null==r.waitUntil||r.waitUntil.call(r,Promise.resolve()),null;let{buildId:w,params:R,nextConfig:T,parsedUrl:S,isDraftMode:E,prerenderManifest:P,routerServerContext:A,isOnDemandRevalidate:k,revalidateOnlyGenerated:C,resolvedPathname:N,clientReferenceManifest:I,serverActionsManifest:O}=b,_=(0,l.normalizeAppPath)(v),D=!!(P.dynamicRoutes[_]||P.routes[N]),U=async()=>((null==A?void 0:A.render404)?await A.render404(e,t,S,!1):t.end("This page could not be found"),null);if(D&&!E){let e=!!P.routes[N],t=P.dynamicRoutes[_];if(t&&!1===t.fallback&&!e){if(T.experimental.adapterPath)return await U();throw new x.NoFallbackError}}let j=null;!D||$.isDev||E||(j="/index"===(j=N)?"/":j);let q=!0===$.isDev||!D,z=D&&!q;O&&I&&(0,i.setReferenceManifestsSingleton)({page:v,clientReferenceManifest:I,serverActionsManifest:O,serverModuleMap:(0,s.createServerModuleMap)({serverActionsManifest:O})});let M=e.method||"GET",L=(0,o.getTracer)(),H=L.getActiveScopeSpan(),B={params:R,prerenderManifest:P,renderOpts:{experimental:{authInterrupts:!!T.experimental.authInterrupts},cacheComponents:!!T.cacheComponents,supportsDynamicResponse:q,incrementalCache:(0,n.getRequestMeta)(e,"incrementalCache"),cacheLifeProfiles:T.cacheLife,waitUntil:r.waitUntil,onClose:e=>{t.on("close",e)},onAfterTaskError:void 0,onInstrumentationRequestError:(t,a,r)=>$.onRequestError(e,t,r,A)},sharedContext:{buildId:w}},F=new d.NodeNextRequest(e),G=new d.NodeNextResponse(t),W=p.NextRequestAdapter.fromNodeNextRequest(F,(0,p.signalFromNodeResponse)(t));try{let i=async e=>$.handle(W,B).finally(()=>{if(!e)return;e.setAttributes({"http.status_code":t.statusCode,"next.rsc":!1});let a=L.getRootSpanAttributes();if(!a)return;if(a.get("next.span_type")!==c.BaseServerSpan.handleRequest)return void console.warn(`Unexpected root span type '${a.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let r=a.get("next.route");if(r){let t=`${M} ${r}`;e.setAttributes({"next.route":r,"http.route":r,"next.span_name":t}),e.updateName(t)}else e.updateName(`${M} ${v}`)}),s=!!(0,n.getRequestMeta)(e,"minimalMode"),l=async n=>{var o,l;let d=async({previousCacheEntry:a})=>{try{if(!s&&k&&C&&!a)return t.statusCode=404,t.setHeader("x-nextjs-cache","REVALIDATED"),t.end("This page could not be found"),null;let o=await i(n);e.fetchMetrics=B.renderOpts.fetchMetrics;let l=B.renderOpts.pendingWaitUntil;l&&r.waitUntil&&(r.waitUntil(l),l=void 0);let d=B.renderOpts.collectedTags;if(!D)return await (0,f.sendResponse)(F,G,o,B.renderOpts.pendingWaitUntil),null;{let e=await o.blob(),t=(0,g.toNodeOutgoingHttpHeaders)(o.headers);d&&(t[h.NEXT_CACHE_TAGS_HEADER]=d),!t["content-type"]&&e.type&&(t["content-type"]=e.type);let a=void 0!==B.renderOpts.collectedRevalidate&&!(B.renderOpts.collectedRevalidate>=h.INFINITE_CACHE)&&B.renderOpts.collectedRevalidate,r=void 0===B.renderOpts.collectedExpire||B.renderOpts.collectedExpire>=h.INFINITE_CACHE?void 0:B.renderOpts.collectedExpire;return{value:{kind:y.CachedRouteKind.APP_ROUTE,status:o.status,body:Buffer.from(await e.arrayBuffer()),headers:t},cacheControl:{revalidate:a,expire:r}}}}catch(t){throw(null==a?void 0:a.isStale)&&await $.onRequestError(e,t,{routerKind:"App Router",routePath:v,routeType:"route",revalidateReason:(0,u.getRevalidateReason)({isStaticGeneration:z,isOnDemandRevalidate:k})},A),t}},p=await $.handleResponse({req:e,nextConfig:T,cacheKey:j,routeKind:a.RouteKind.APP_ROUTE,isFallback:!1,prerenderManifest:P,isRoutePPREnabled:!1,isOnDemandRevalidate:k,revalidateOnlyGenerated:C,responseGenerator:d,waitUntil:r.waitUntil,isMinimalMode:s});if(!D)return null;if((null==p||null==(o=p.value)?void 0:o.kind)!==y.CachedRouteKind.APP_ROUTE)throw Object.defineProperty(Error(`Invariant: app-route received invalid cache entry ${null==p||null==(l=p.value)?void 0:l.kind}`),"__NEXT_ERROR_CODE",{value:"E701",enumerable:!1,configurable:!0});s||t.setHeader("x-nextjs-cache",k?"REVALIDATED":p.isMiss?"MISS":p.isStale?"STALE":"HIT"),E&&t.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let c=(0,g.fromNodeOutgoingHttpHeaders)(p.value.headers);return s&&D||c.delete(h.NEXT_CACHE_TAGS_HEADER),!p.cacheControl||t.getHeader("Cache-Control")||c.get("Cache-Control")||c.set("Cache-Control",(0,m.getCacheControlHeader)(p.cacheControl)),await (0,f.sendResponse)(F,G,new Response(p.value.body,{headers:c,status:p.value.status||200})),null};H?await l(H):await L.withPropagatedContext(e.headers,()=>L.trace(c.BaseServerSpan.handleRequest,{spanName:`${M} ${v}`,kind:o.SpanKind.SERVER,attributes:{"http.method":M,"http.target":e.url}},l))}catch(t){if(t instanceof x.NoFallbackError||await $.onRequestError(e,t,{routerKind:"App Router",routePath:_,routeType:"route",revalidateReason:(0,u.getRevalidateReason)({isStaticGeneration:z,isOnDemandRevalidate:k})}),D)throw t;return await (0,f.sendResponse)(F,G,new Response(null,{status:500})),null}}e.s(["handler",()=>C,"patchFetch",()=>k,"routeModule",()=>$,"serverHooks",()=>A,"workAsyncStorage",()=>E,"workUnitAsyncStorage",()=>P],915419)}];

//# sourceMappingURL=Desktop_Projects_final-pixelate_dashboard_0a20f2d1._.js.map