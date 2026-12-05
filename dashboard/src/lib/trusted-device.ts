import crypto from "crypto";
import { getDb } from "@/lib/mongodb";

export const TRUSTED_DEVICE_COOKIE = "pixelate_trusted_device";
export const TRUSTED_DEVICE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

let indexesReady: Promise<void> | undefined;

async function trustedDevicesCol() {
  const col = (await getDb()).collection("trusted_devices");
  if (!indexesReady) {
    indexesReady = Promise.all([
      col.createIndex({ userId: 1, tokenHash: 1 }, { unique: true }),
      col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]).then(() => undefined).catch((error) => {
      indexesReady = undefined;
      throw error;
    });
  }
  await indexesReady;
  return col;
}

function readDeviceToken(request: Request) {
  const cookie = request.headers.get("cookie") || "";
  const entry = cookie.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${TRUSTED_DEVICE_COOKIE}=`));
  const token = entry?.slice(TRUSTED_DEVICE_COOKIE.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function isTrustedDevice(userId: string, request: Request) {
  const token = readDeviceToken(request);
  if (!token) return false;

  const col = await trustedDevicesCol();
  const now = new Date();
  const device = await col.findOne({
    userId,
    tokenHash: hashToken(token),
    expiresAt: { $gt: now },
    revokedAt: { $exists: false },
  });
  if (!device) return false;

  await col.updateOne({ _id: device._id }, { $set: { lastUsedAt: now } });
  return true;
}

export async function createTrustedDevice(userId: string) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + TRUSTED_DEVICE_TTL_MS);
  await (await trustedDevicesCol()).insertOne({
    userId,
    tokenHash: hashToken(token),
    createdAt: new Date(),
    expiresAt,
  });
  return { token, expiresAt };
}

export async function revokeTrustedDevices(userId: string) {
  const col = await trustedDevicesCol();
  await col.updateMany(
    { userId, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
  );
}
