// Fails when an API method has no login check and is not on the public list below.
// Run: node scripts/check-api-auth.js
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "../src/app/api");
// Open on purpose. Add a line here only when anyone on the internet may call it.
const PUBLIC = new Set([
  // shown on the website
  "GET about-team", "GET announcement", "GET blogs", "GET blogs/[id]", "GET brand-logos", "GET careers", "GET careers/[id]",
  "GET photo-galleries", "GET photo-galleries/[id]", "GET photos", "GET reels", "GET reels/[id]", "GET work-gallery", "GET work-gallery/[id]",
  "GET work-gallery/[id]/thumb", "GET media/[collection]/[id]/[...path]", "GET public/about-team", "GET public/media/[collection]", "GET public/team-images/[id]",
  // forms and tracking on the website
  "POST applications", "POST enquiries", "POST telemetry",
  // signing in
  "POST auth/login", "POST auth/otp", "POST auth/unlock", "GET auth/forgot", "POST auth/forgot", "GET auth/meta/connect", "GET google/callback",
  // links sent to clients, opened without a login
  "GET brand-guides/file/[id]", "GET payment-links/[token]",
  // only answer "method not allowed" or a short note
  "GET generate-payment-receipt", "GET send-brand-guide-whatsapp", "GET send-invoice-whatsapp", "GET upload-whatsapp-media", "GET whatsapp/bulk-send",
]);
// guard, load, me and requireAuthRole are helpers in their own files that call requireAuth or requireRole
const AUTH = /require(Auth|Role|AuthRole)\(|\b(guard|load|me)\(request|verifyToken\(|SECRET|secret|hashCode\(|hub\.verify_token|VERIFY_TOKEN/;

const files = fs.readdirSync(root, { recursive: true }).map(String).filter((f) => path.basename(f) === "route.ts");
const open = [];
for (const file of files) {
  const text = fs.readFileSync(path.join(root, file), "utf8");
  const starts = [...text.matchAll(/^export (?:async function|const|function) (GET|POST|PUT|PATCH|DELETE)\b/gm)];
  starts.forEach((m, i) => {
    const body = text.slice(m.index, starts[i + 1]?.index);
    const key = `${m[1]} ${path.dirname(file).split(path.sep).join("/")}`;
    if (!AUTH.test(body) && !PUBLIC.has(key)) open.push(key);
  });
}
console.log(open.length ? `No login check:\n${open.join("\n")}` : `OK: ${files.length} API files checked`);
process.exitCode = open.length ? 1 : 0;
