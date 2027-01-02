import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { verifyPasswordAsync, signToken } from "@/lib/auth";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
} from "@/lib/login-rate-limiter";
import { MAX_FAILS, LOCK_MS, usersCol, verifyTotp, unseal, hashBackup, issueLogin, ACCESS_CLOSED, audit, clientInfo } from "@/lib/security";
import { createTrustedDevice, isTrustedDevice, TRUSTED_DEVICE_COOKIE, TRUSTED_DEVICE_TTL_MS } from "@/lib/trusted-device";

const fail = (error: string, status: number, extra: any = {}) =>
  NextResponse.json({ error, ...extra }, { status });

export async function POST(request: Request) {
  try {
    const { email, password, code, rememberDevice } = await request.json();
    if (!email || !password) return fail("email+password required", 400);

    // in-memory backstop (also covers emails that do not exist)
    const { allowed, retryAfterSecs } = checkLoginRateLimit(email);
    if (!allowed) {
      const mins = Math.ceil((retryAfterSecs ?? 900) / 60);
      return NextResponse.json(
        { error: `Too many failed attempts. Try again in ${mins} minute${mins !== 1 ? "s" : ""}.` },
        { status: 429, headers: { "Retry-After": String(retryAfterSecs) } },
      );
    }

    const u: any = await svc.getUserByEmail(email);
    if (!u) return fail("invalid credentials", 401);

    // persistent lock (3 strikes); can be cleared early with the emailed OTP at /api/auth/unlock
    if (u.loginLockUntil && new Date(u.loginLockUntil) > new Date()) {
      const lockedUntil = new Date(u.loginLockUntil);
      const mins = Math.ceil((lockedUntil.getTime() - Date.now()) / 60000);
      return fail(`Account locked after ${MAX_FAILS} wrong attempts. Try again in ${mins} minute${mins !== 1 ? "s" : ""}, or unlock it with a code sent to your email.`, 423, { locked: true, lockedUntil: lockedUntil.toISOString() });
    }

    const col = await usersCol();
    const strike = async (what: string) => {
      const n = (u.loginFailed || 0) + 1;
      await audit(n >= MAX_FAILS ? "account_locked" : "login_failed", u.email, n >= MAX_FAILS ? `Locked after ${MAX_FAILS} wrong attempts` : `Failed sign-in (${what})`, clientInfo(request));
      if (n >= MAX_FAILS) {
        const lockedUntil = new Date(Date.now() + LOCK_MS);
        await col.updateOne({ _id: u._id }, { $set: { loginFailed: 0, loginLockUntil: lockedUntil } });
        return fail(`Account locked for ${LOCK_MS / 60000} minutes after ${MAX_FAILS} wrong attempts. You can unlock it with a code sent to your email.`, 423, { locked: true, lockedUntil: lockedUntil.toISOString() });
      }
      await col.updateOne({ _id: u._id }, { $set: { loginFailed: n } });
      return fail(what, 401, { attemptsLeft: MAX_FAILS - n });
    };

    if (!u.password || !(await verifyPasswordAsync(password, u.password)))
      return strike("invalid credentials");
    if (u.accessClosedAt) return fail(ACCESS_CLOSED, 403);

    let method: "password" | "2fa" | "trusted-device" = "password";
    let trustedDeviceCookie: string | undefined;
    if (u.totpEnabled) {
      if (!u.totpSecret) return fail("Two-factor authentication is unavailable. Contact an administrator.", 503);
      const trusted = await isTrustedDevice(String(u._id), request);
      if (trusted) {
        method = "trusted-device";
      } else {
        if (!code) return NextResponse.json({ twoFactorRequired: true });
        let ok = false;
        try { ok = verifyTotp(unseal(u.totpSecret), String(code)); } catch {}
        if (!ok) {
          const h = hashBackup(String(code));
          if ((u.backupCodes || []).includes(h)) {
            await col.updateOne({ _id: u._id }, { $pull: { backupCodes: h } } as any); // single use
            ok = true;
          }
        }
        if (!ok) return strike("invalid code");
        method = "2fa";
        if (rememberDevice === true) {
          const trustedDevice = await createTrustedDevice(String(u._id));
          trustedDeviceCookie = trustedDevice.token;
        }
      }
    }

    clearLoginRateLimit(email);
    const response = NextResponse.json(await issueLogin(u, request, method));
    if (trustedDeviceCookie) {
      response.cookies.set(TRUSTED_DEVICE_COOKIE, trustedDeviceCookie, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: Math.floor(TRUSTED_DEVICE_TTL_MS / 1000),
      });
      await audit("trusted_device_added", u.email, "Trusted this device for 30 days", clientInfo(request));
    }
    return response;
  } catch (e: any) {
    return NextResponse.json({ error: e.message || String(e) }, { status: 500 });
  }
}
