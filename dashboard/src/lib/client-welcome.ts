import { randomInt } from "crypto";
import * as svc from "@/lib/services";
import { sendWelcome } from "@/lib/welcome";
import { sendWelcomeLetter } from "@/lib/welcome-letter";

// When a quotation is approved: make sure the client has a portal login, then send the SAME welcome package the
// product accounts get (lib/welcome.ts): envelope email + Certificate of Welcome PDF + sealed card page + WhatsApp.
// Existing login + no reset -> card says "use your existing password" (their password is never touched).
const AL = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const genPassword = () => Array.from({ length: 10 }, () => AL[randomInt(AL.length)]).join("");

export async function sendClientWelcome(quote: any, opts: { reset?: boolean } = {}): Promise<string> {
  const client: any = quote?.clientId ? await svc.findById("clients", String(quote.clientId)) : null;
  if (!client) return "skipped: quotation has no client";
  const to = String(client.loginEmail || client.email || "").trim();
  if (!/^\S+@\S+\.\S+$/.test(to)) return "skipped: client has no email";
  const cid = String(client._id ?? client.id);

  let password = "(use your existing password)";
  const existing: any = client.userId ? await svc.findById("users", String(client.userId)) : null;
  if (!existing) {
    if (await svc.getUserByEmail(to)) return "skipped: this email already belongs to another login";
    password = genPassword();
    const u = await svc.createUser({ name: client.name, email: to, password, role: "client", clientId: cid });
    await svc.updateById("clients", cid, { userId: String(u._id), loginEmail: to });
  } else if (opts.reset) {
    password = genPassword();
    await svc.updateById("users", String(existing._id), { password });
  }

  const base = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
  const r = await sendWelcome({
    productId: "portal",
    product: "Client Portal",
    name: client.name || "there",
    company: client.businessName || undefined,
    email: existing?.email || to,
    phone: String(client.phone || client.whatsapp || ""),
    password,
    web: `${base}/login`,
  });
  // first welcome only; a "resend login" must not send the letter again
  let letter = "";
  if (!opts.reset) {
    const l: any = await sendWelcomeLetter(quote, ["email", "whatsapp"]).catch((e) => ({ error: e.message }));
    letter = `, letter (mail: ${l.email || l.error}; wa: ${l.whatsapp || l.error})`;
  }
  return `email ${r.email}, whatsapp ${r.whatsapp}${letter}`;
}

/** Runs when a client is added: portal login (the typed one, else generated) + envelope welcome mail. */
export async function welcomeNewClient(client: any, loginEmail?: string, loginPassword?: string): Promise<{ userId?: string; loginEmail?: string; welcome: string }> {
  const to = String(loginEmail || client.email || "").trim();
  if (!/^\S+@\S+\.\S+$/.test(to)) return { welcome: "No welcome mail: the client has no email." };
  if (await svc.getUserByEmail(to)) return { welcome: `No login or welcome mail: ${to} already has a login.` };
  const base = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
  // without the site address the mail's links are dead, and a generated password would be lost
  if (!base && !loginPassword) return { welcome: "No login or welcome mail: NEXT_PUBLIC_APP_URL is not set." };

  const cid = String(client._id ?? client.id);
  const password = loginPassword || genPassword();
  const user = await svc.createUser({ name: client.name, email: to, password, role: "client", clientId: cid });
  const userId = String(user._id);
  await svc.updateById("clients", cid, { userId, loginEmail: to });
  if (!base) return { userId, loginEmail: to, welcome: "Login created, but no mail: NEXT_PUBLIC_APP_URL is not set." };

  // the client and login are already saved, so a mail problem must not fail the request
  const result = await sendWelcome({
    productId: "portal",
    product: "Client Portal",
    name: client.contactPerson || client.name || "there",
    company: client.businessName || client.gstCompanyName || undefined,
    email: to,
    phone: String(client.phone || ""),
    password,
    web: `${base}/login`,
    mailOnly: true,
  }).then((r) => r.email, (e: Error) => `failed: ${e.message}`);
  return { userId, loginEmail: to, welcome: result === "sent" ? `Welcome mail sent to ${to}.` : `Welcome mail ${result}` };
}
