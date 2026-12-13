"use client";
import { apiFetch } from "@/lib/api-fetch";
import { useEffect, useState } from "react";
import { startAuthentication } from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth, AuthProvider } from "@/hooks/use-auth";
import Image from "next/image";
import logo from "@/assets/images/logo-transparent.png";
import companyimg from "@/assets/images/company_day.png";
function LoginContent() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [byPhone, setByPhone] = useState(false);
  const [phone, setPhone] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneSent, setPhoneSent] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState("");
  const [needCode, setNeedCode] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(false);
  const [locked, setLocked] = useState(false);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [lockSeconds, setLockSeconds] = useState(0);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [msg, setMsg] = useState("");
  const [forgot, setForgot] = useState(false);
  const [fSent, setFSent] = useState(false);
  const [fTotp, setFTotp] = useState(false);
  const [useTotp, setUseTotp] = useState(false);
  const [fCode, setFCode] = useState("");
  const [fPass, setFPass] = useState("");

  useEffect(() => {
    if (lockedUntil === null) return;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setLockSeconds(remaining);
      if (remaining === 0) {
        setLocked(false);
        setLockedUntil(null);
        setMsg("The lock period has ended. You can try signing in again.");
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockedUntil]);

  function showLockout(body: any) {
    setLocked(true);
    const until = Date.parse(body.lockedUntil);
    if (Number.isFinite(until)) {
      setLockedUntil(until);
      setLockSeconds(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    }
  }

  function finish(body: any) {
    const { token, user } = body;
    if (token) localStorage.setItem("auth_token", token);
    if (user && (user.id || user._id)) sessionStorage.setItem("userId", String(user.id ?? user._id));
    login(user.id ?? (user._id as any));
    router.replace(user.role === "client" ? "/client-portal" : "/dashboard");
  }

  async function passkeyLogin() {
    setMsg("");
    setLoading(true);
    try {
      const o = await post("/api/auth/passkey", { action: "login-options" });
      if (!o.res.ok) throw new Error(o.body?.error || "Passkeys are not available here");
      const response = await startAuthentication({ optionsJSON: o.body.options });
      const r = await post("/api/auth/passkey", { action: "login", cid: o.body.cid, response });
      if (!r.res.ok) {
        if (r.body?.locked) showLockout(r.body);
        throw new Error(r.body?.error || "Passkey sign-in failed");
      }
      finish(r.body);
    } catch (err: any) {
      setMsg(err?.name === "NotAllowedError" ? "Passkey sign-in was cancelled" : err?.message || "Passkey sign-in failed");
    } finally {
      setLoading(false);
    }
  }

  async function startForgot() {
    setMsg("");
    if (!email) return setMsg("Enter your email first");
    const r = await post("/api/auth/forgot", { email });
    if (!r.res.ok) return setMsg(r.body?.error || "Could not send the code");
    setFSent(true);
    setMsg("If this email has an account, a 6-digit code is on its way.");
    apiFetch(`/api/auth/forgot?email=${encodeURIComponent(email)}`).then((x) => x.json()).then((d) => setFTotp(!!d.totp)).catch(() => {});
  }
  async function resetPassword() {
    const r = await post("/api/auth/forgot", { email, password: fPass, ...(useTotp ? { totp: fCode } : { otp: fCode }) });
    if (!r.res.ok) return setMsg(r.body?.error || "Could not reset the password");
    setForgot(false); setFSent(false); setFCode(""); setFPass(""); setPassword("");
    setMsg("Password changed. Sign in with the new password.");
  }

  async function post(url: string, body: any) {
    const res = await apiFetch(url, { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });
    return { res, body: await res.json().catch(() => ({})) };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    try {
      const extra = { rememberDevice, ...(needCode ? { code } : {}) };
      if (byPhone && !phoneSent) {
        const r = await post("/api/auth/otp", { phone });
        if (!r.res.ok) throw new Error(r.body?.error || "Could not send the code");
        setPhoneSent(true);
        setMsg("If this number has an account, a code is on its way on WhatsApp.");
        return;
      }
      const { res, body } = byPhone
        ? await post("/api/auth/otp", { phone, otp: phoneOtp, ...extra })
        : await post("/api/auth/login", { email, password, ...extra });
      if (body?.twoFactorRequired) { setNeedCode(true); return; }
      if (body?.locked) showLockout(body);
      if (!res.ok) throw new Error(body?.error || "Login failed");
      finish(body);
    } catch (err: any) {
      setMsg(err?.message || String(err));
    } finally {
      setLoading(false);
    }
  }

  async function sendUnlock() {
    setMsg("");
    const { res, body } = await post("/api/auth/unlock", { email });
    if (res.ok) { setOtpSent(true); setMsg("If this email has an account, a 6-digit code is on its way."); }
    else setMsg(body?.error || "Could not send the code");
  }
  async function verifyUnlock() {
    const { res, body } = await post("/api/auth/unlock", { email, otp });
    if (res.ok) { setLocked(false); setLockedUntil(null); setLockSeconds(0); setOtpSent(false); setOtp(""); setCode(""); setMsg("Account unlocked. Sign in again."); }
    else setMsg(body?.error || "Wrong code");
  }

  return (
    <div
      className="flex min-h-screen items-center justify-end bg-background p-4 font-headline"
      style={{
        backgroundImage: `
      
      url(${companyimg.src})
    `,
        backgroundPosition: "center",
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
      }}
    >
      <Card className="w-full max-w-md border-4 border-black">
        <CardHeader className="text-center">
          <Image
            src={logo}
            alt="Pixelate Nest Logo"
            width={120}
            height={120}
            className="mx-auto mb-4"
          />
          <CardTitle className="text-5xl font-black tracking-tighter">
            PIXELATE NEST
          </CardTitle>
          <CardDescription className="text-lg font-bold text-muted-foreground">
            AGENCY CRM LOGIN
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {[false, true].map((v) => (
                <Button key={String(v)} type="button" variant={byPhone === v ? "default" : "outline"} onClick={() => { setByPhone(v); setNeedCode(false); setCode(""); setPhoneSent(false); setPhoneOtp(""); setForgot(false); setMsg(""); }}>
                  {v ? "WhatsApp OTP" : "Password"}
                </Button>
              ))}
            </div>
            {byPhone ? (
              <>
                <div className="space-y-2">
                  <label className="block text-sm font-medium">Mobile number</label>
                  <Input placeholder="10-digit mobile number" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setPhoneSent(false); setPhoneOtp(""); }} required />
                </div>
                {phoneSent && (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium">6-digit code</label>
                    <Input placeholder="Enter 6-digit code" value={phoneOtp} onChange={(e) => setPhoneOtp(e.target.value)} inputMode="numeric" maxLength={6} autoComplete="one-time-code" autoFocus required />
                    <button type="button" className="text-sm font-bold underline" onClick={() => { setPhoneSent(false); setPhoneOtp(""); setMsg(""); }}>Send a new code</button>
                  </div>
                )}
              </>
            ) : (
              <>
            <div className="space-y-2">
              <label className="block text-sm font-medium">Email</label>
              <Input placeholder="name@company.com"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium">Password</label>
              <Input placeholder="Minimum 6 characters"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
              </>
            )}
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="remember-device" className="text-sm font-medium">
                <span className="block">Remember this device for 30 days</span>
                <span className="text-xs text-muted-foreground">Skip the authenticator code after successful verification.</span>
              </label>
              <Switch
                id="remember-device"
                checked={rememberDevice}
                onCheckedChange={setRememberDevice}
                disabled={loading || locked}
              />
            </div>
            {needCode && (
              <div className="space-y-2">
                <label className="block text-sm font-medium">Authenticator code (or a backup code)</label>
                <Input placeholder="Enter authenticator code" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" inputMode="text" autoFocus required />
              </div>
            )}
            {msg && <p className="text-sm font-bold text-red-600">{msg}</p>}
            <Button type="submit" className="w-full" disabled={loading || locked}>
              {loading ? "Please wait..." : byPhone && !phoneSent ? "Send code on WhatsApp" : needCode ? "Verify and sign in" : "Sign in"}
            </Button>
          </form>
          {!forgot && (
            <div className="mt-4 flex flex-col gap-2">
              <Button type="button" variant="outline" className="w-full" onClick={passkeyLogin} disabled={loading || locked}>Sign in with a passkey</Button>
              {!byPhone && <button type="button" className="text-sm font-bold underline" onClick={() => { setForgot(true); setMsg(""); }}>Forgot password?</button>}
            </div>
          )}
          {forgot && (
            <div className="mt-4 space-y-2 border-t-2 border-black pt-4">
              <p className="text-sm font-bold">Reset your password</p>
              {!fSent ? (
                <Button type="button" className="w-full" onClick={startForgot}>Email me a code</Button>
              ) : (
                <>
                  {fTotp && (
                    <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={useTotp} onChange={(e) => setUseTotp(e.target.checked)} /> Use my authenticator app instead of the email code</label>
                  )}
                  <Input value={fCode} onChange={(e) => setFCode(e.target.value)} placeholder={useTotp ? "Authenticator code" : "6-digit emailed code"} inputMode="numeric" maxLength={6} />
                  <Input type="password" value={fPass} onChange={(e) => setFPass(e.target.value)} placeholder="New password" />
                  <p className="text-[11px] text-muted-foreground">At least 8 characters with upper case, lower case and a number.</p>
                  <Button type="button" className="w-full" onClick={resetPassword} disabled={fCode.length < 6 || !fPass}>Change password</Button>
                </>
              )}
              <button type="button" className="text-sm font-bold underline" onClick={() => { setForgot(false); setFSent(false); setMsg(""); }}>Back to sign in</button>
            </div>
          )}
          {locked && (
            <div className="mt-4 space-y-2 border-t-2 border-black pt-4">
              {lockSeconds > 0 && (
                <p className="text-sm text-muted-foreground">
                  You can try again in {Math.floor(lockSeconds / 60)}:{String(lockSeconds % 60).padStart(2, "0")}, or unlock now with an email code.
                </p>
              )}
              <p className="text-sm font-bold">Unlock with an emailed code</p>
              {!otpSent ? (
                <Button type="button" variant="outline" className="w-full" onClick={sendUnlock}>Email me a code</Button>
              ) : (
                <div className="flex gap-2">
                  <Input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="6-digit code" inputMode="numeric" maxLength={6} />
                  <Button type="button" onClick={verifyUnlock}>Unlock</Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthProvider>
      <LoginContent />
    </AuthProvider>
  );
}
