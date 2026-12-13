import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { phoneKey, usersByPhone } from "@/lib/phone-login";
import { verifyPassword } from "@/lib/auth";
import { requireAuth } from "@/lib/require-auth";
import { revokeTrustedDevices } from "@/lib/trusted-device";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,PATCH,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: CORS });
}

export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const decoded = auth.decoded as any;
    const user = await svc.findById("users", decoded.id);
    if (!user)
      return NextResponse.json(
        { error: "not found" },
        { status: 404, headers: CORS },
      );

    const { password, totpSecret, backupCodes, unlockOtp, loginOtp, loginFailed, loginLockUntil, ...safe } = user;
    return NextResponse.json(safe, { headers: CORS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
    );
  }
}

export async function PATCH(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const decoded = auth.decoded as any;
    const body = await request.json();
    const allowed = ["name", "phone", "avatar", "avatarUrl", "profilePicture"];
    const updates = Object.fromEntries(
      allowed.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]),
    );
    if (updates.phone) {
      const others = (await usersByPhone(String(updates.phone))).filter((x) => String(x._id) !== String(decoded.id));
      if (!phoneKey(updates.phone) || others.length)
        return NextResponse.json({ error: others.length ? "This number is already used by another account" : "Enter a valid mobile number" }, { status: 400, headers: CORS });
    }
    const updated = await svc.updateById("users", decoded.id, updates);
    if (!updated)
      return NextResponse.json(
        { error: "not found" },
        { status: 404, headers: CORS },
      );
    const { password, totpSecret, backupCodes, unlockOtp, loginOtp, loginFailed, loginLockUntil, ...safe } = updated;
    return NextResponse.json(safe, { headers: CORS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
    );
  }
}

export async function POST(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const decoded = auth.decoded as any;
    const body = await request.json();
    if (body.action !== "change-password")
      return NextResponse.json(
        { error: "invalid action" },
        { status: 400, headers: CORS },
      );
    const { currentPassword, newPassword } = body;
    if (!currentPassword || !newPassword)
      return NextResponse.json(
        { error: "missing fields" },
        { status: 400, headers: CORS },
      );
    if (newPassword.length < 8)
      return NextResponse.json(
        { error: "New password must be at least 8 characters" },
        { status: 400, headers: CORS },
      );
    const user = await svc.findById("users", decoded.id);
    if (!user?.password || !(await verifyPassword(currentPassword, user.password))) {
      return NextResponse.json(
        { error: "current password is incorrect" },
        { status: 401, headers: CORS },
      );
    }
    await revokeTrustedDevices(String(decoded.id));
    await svc.updateById("users", decoded.id, { password: newPassword });
    return NextResponse.json({ success: true }, { headers: CORS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
    );
  }
}
