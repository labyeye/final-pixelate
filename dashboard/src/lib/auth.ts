import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return secret;
}

export function hashPassword(password: string) {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compareSync(password, hash);
}

export async function verifyPasswordAsync(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: any, opts: any = {}) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d", ...opts });
}

export function verifyToken(token: string) {
  try {
    const decoded: any = jwt.verify(token, getJwtSecret());
    // filled by lib/security.ts; checked here too, because some routes read the token without requireAuth
    return global._revokedSids?.has(decoded?.sid) ? null : decoded;
  } catch (e) {
    return null;
  }
}

export default { hashPassword, verifyPassword, signToken, verifyToken };
