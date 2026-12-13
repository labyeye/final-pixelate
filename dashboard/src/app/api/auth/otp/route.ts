import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { MAX_FAILS, LOCK_MS, usersCol, newOtp, hashOtp, verifyTotp, unseal, hashBackup, issueLogin, audit, clientInfo } from "@/lib/security";
import { createTrustedDevice, isTrustedDevice, TRUSTED_DEVICE_COOKIE, TRUSTED_DEVICE_TTL_MS } from "@/lib/trusted-device";
import { phoneKey, usersByPhone } from "@/lib/phone-login";

// POST { phone }                          -> WhatsApps a 6-digit code (same reply whether or not the number is registered)
// POST { phone, otp, code?, rememberDevice? } -> signs in; accounts with 2FA still need their authenticator code
const fail = (error: string, status: number, extra: any = {}) => NextResponse.json({ error, ...extra }, { status });
const lastSent = new Map<string, number>(); // ponytail: in-memory 60s throttle, fine for one pm2 process

async function sendOtp(to: string, otp: string) {
  const { META_ACCESS_TOKEN: token, WHATSAPP_PHONE_NUMBER_ID: id } = process.env;
  if (!token || !id) throw new Error("WhatsApp is not configured");
  const name = process.env.WHATSAPP_OTP_TEMPLATE_NAME || "user_otp";
  const synced: any = await (await getDb()).collection("whatsapp_templates").findOne({ name });
  const components: any[] = [{ type: "body", parameters: [{ type: "text", text: otp }] }];
  if (process.env.WHATSAPP_OTP_HAS_BUTTON !== "false") components.push({ type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: otp }] });
  const r = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v21.0"}/${id}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "template", template: { name, language: { code: process.env.WHATSAPP_OTP_TEMPLATE_LANG || synced?.language || "en" }, components } }),
  });
  if (!r.ok) throw new Error(((await r.json().catch(() => null)) as any)?.error?.message ?? `WhatsApp ${r.status}`);
  // deliberately not written to the message log: it would show live login codes to staff
}

export async function POST(request: Request) {
  try {
    const { phone, otp, code, rememberDevice } = await request.json();
    const key = phoneKey(phone);
    if (!key) return fail("Enter your 10-digit mobile number", 400);
    const users = await usersByPhone(key);
    // one number must mean one account
    const u: any = users.length === 1 ? users[0] : null;
    if (users.length > 1) console.warn(`[otp-login] ${users.length} accounts share a number ending ${key.slice(-4)}`);
    const col = await usersCol();
    const locked = u?.loginLockUntil && new Date(u.loginLockUntil) > new Date();

    if (!otp) {
      if (Date.now() - (lastSent.get(key) || 0) < 60_000) return fail("Wait a minute before asking for another code", 429);
      lastSent.set(key, Date.now());
      if (u && !locked) {
        const fresh = newOtp();
        await col.updateOne({ _id: u._id }, { $set: { loginOtp: { hash: hashOtp(fresh), exp: Date.now() + 5 * 60_000, tries: 0 } } });
        const digits = String(phone).replace(/\D/g, "");
        await sendOtp(digits.length === 10 ? "91" + digits : digits, fresh).catch((e) => console.error("[otp-login] send failed:", e.message));
      }
      return NextResponse.json({ ok: true });
    }

    const rec = u?.loginOtp;
    if (locked) return fail("Account is locked. Try again later.", 423);
    if (!rec || rec.exp < Date.now() || rec.tries >= MAX_FAILS) return fail("Code expired. Ask for a new one.", 400);

    const strike = async (what: string) => {
      const n = (u.loginFailed || 0) + 1;
      const lock = n >= MAX_FAILS;
      await col.updateOne({ _id: u._id }, { $set: lock ? { loginFailed: 0, loginLockUntil: new Date(Date.now() + LOCK_MS) } : { loginFailed: n }, $inc: { "loginOtp.tries": 1 } });
      await audit(lock ? "account_locked" : "login_failed", u.email, `Failed phone sign-in (${what})`, clientInfo(request));
      return lock ? fail(`Account locked for ${LOCK_MS / 60000} minutes after ${MAX_FAILS} wrong attempts.`, 423) : fail(what, 401);
    };

    if (rec.hash !== hashOtp(String(otp).trim())) return strike("Wrong code");

    let trustedCookie: string | undefined;
    if (u.totpEnabled && !(await isTrustedDevice(String(u._id), request))) {
      if (!code) return NextResponse.json({ twoFactorRequired: true });
      let ok = false;
      try { ok = verifyTotp(unseal(u.totpSecret), String(code)); } catch {}
      if (!ok && (u.backupCodes || []).includes(hashBackup(String(code)))) {
        await col.updateOne({ _id: u._id }, { $pull: { backupCodes: hashBackup(String(code)) } } as any);
        ok = true;
      }
      if (!ok) return strike("Wrong authenticator code");
      if (rememberDevice === true) trustedCookie = (await createTrustedDevice(String(u._id))).token;
    }

    await col.updateOne({ _id: u._id }, { $unset: { loginOtp: "" } });
    const response = NextResponse.json(await issueLogin(u, request, "otp"));
    if (trustedCookie) {
      response.cookies.set(TRUSTED_DEVICE_COOKIE, trustedCookie, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: Math.floor(TRUSTED_DEVICE_TTL_MS / 1000) });
    }
    return response;
  } catch (e: any) {
    console.error("[otp-login]", e);
    return fail("Could not sign in. Try again.", 500);
  }
}
