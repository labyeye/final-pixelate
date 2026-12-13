import { clientMayCall } from "@/lib/client-access";
import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { isRevoked } from "@/lib/security";

type AuthSuccess = {
  decoded: ReturnType<typeof verifyToken> & object;
  error: null;
};
type AuthFailure = { decoded: null; error: NextResponse };

export function requireAuth(request: Request): AuthSuccess | AuthFailure {
  const auth = request.headers.get("authorization") || "";
  const token = auth.replace("Bearer ", "");
  const decoded = token ? verifyToken(token) : null;
  if (!decoded || isRevoked((decoded as any).sid)) {
    return {
      decoded: null,
      error: NextResponse.json({ error: "unauthorized" }, { status: 401 }),
    };
  }
  if (String((decoded as any).role).toLowerCase() === "client" && !clientMayCall(request.method, new URL(request.url).pathname)) {
    return {
      decoded: null,
      error: NextResponse.json({ error: "forbidden" }, { status: 403 }),
    };
  }
  return {
    decoded: decoded as object & ReturnType<typeof verifyToken>,
    error: null,
  };
}

export function requireRole(
  request: Request,
  allowedRoles: string[],
): AuthSuccess | AuthFailure {
  const auth = requireAuth(request);
  if (auth.error) return auth;

  const decoded = auth.decoded as any;
  if (!decoded?.role || !allowedRoles.includes(String(decoded.role).toLowerCase())) {
    return {
      decoded: null,
      error: NextResponse.json({ error: "forbidden" }, { status: 403 }),
    };
  }
  return auth;
}
