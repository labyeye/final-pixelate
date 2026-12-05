const MAX_REQUESTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 60 * 1000;

type RateRecord = { count: number; resetAt: number };
const requests = new Map<string, RateRecord>();
let lastCleanup = 0;

export function checkEnquiryRateLimit(key: string) {
  const now = Date.now();
  if (now - lastCleanup >= CLEANUP_INTERVAL_MS) {
    for (const [storedKey, record] of requests) {
      if (record.resetAt <= now) requests.delete(storedKey);
    }
    lastCleanup = now;
  }

  const record = requests.get(key);
  if (!record || record.resetAt <= now) {
    requests.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true };
  }
  if (record.count >= MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSecs: Math.ceil((record.resetAt - now) / 1000),
    };
  }
  record.count++;
  return { allowed: true };
}
