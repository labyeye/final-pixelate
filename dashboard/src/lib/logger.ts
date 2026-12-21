import { RingBuffer } from "@/lib/dsa";

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  scope: string;
  event: string;
  requestId?: string;
  method?: string;
  path?: string;
  status?: number;
  durationMs?: number;
  userId?: string;
  meta?: Record<string, unknown>;
  error?: { name?: string; message: string; stack?: string };
}

const LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const REDACT_KEYS = new Set([
  "password",
  "pass",
  "token",
  "authorization",
  "secret",
  "apikey",
  "api_key",
  "cookie",
  "otp",
  "hash",
  "pin",
  "creditcard",
  "cvv",
  "logo",
  "photo",
  "thumbnailbase64",
]);

function getMinLevel(): LogLevel {
  const env = (process.env.LOG_LEVEL || "").toLowerCase();
  if (env === "debug" || env === "info" || env === "warn" || env === "error") {
    return env;
  }
  return process.env.NODE_ENV === "production" ? "info" : "debug";
}

function sanitize(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[truncated]";
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    return value.length > 500 ? `${value.slice(0, 500)}…` : value;
  }
  if (typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((v) => sanitize(v, depth + 1));
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (REDACT_KEYS.has(k.toLowerCase())) {
      out[k] = "[redacted]";
    } else {
      out[k] = sanitize(v, depth + 1);
    }
  }
  return out;
}

function serializeError(err: unknown): LogEntry["error"] | undefined {
  if (!err) return undefined;
  if (err instanceof Error) {
    return {
      name: err.name,
      message: err.message,
      stack: process.env.NODE_ENV === "production" ? undefined : err.stack,
    };
  }
  return { message: String(err) };
}

// Keep last 500 entries in an O(1) circular buffer (survives Next.js dev hot reload via globalThis).
const g = globalThis as typeof globalThis & { __pnLogRing?: RingBuffer<LogEntry> };
const logRing = (g.__pnLogRing ??= new RingBuffer<LogEntry>(500));

function write(
  level: LogLevel,
  scope: string,
  event: string,
  fields?: Partial<Omit<LogEntry, "timestamp" | "level" | "scope" | "event" | "error">> & {
    error?: unknown;
  },
) {
  if (LEVEL_WEIGHT[level] < LEVEL_WEIGHT[getMinLevel()]) return;

  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    scope,
    event,
    ...(fields?.requestId ? { requestId: fields.requestId } : {}),
    ...(fields?.method ? { method: fields.method } : {}),
    ...(fields?.path ? { path: fields.path } : {}),
    ...(fields?.status !== undefined ? { status: fields.status } : {}),
    ...(fields?.durationMs !== undefined ? { durationMs: fields.durationMs } : {}),
    ...(fields?.userId ? { userId: fields.userId } : {}),
    ...(fields?.meta ? { meta: sanitize(fields.meta) as Record<string, unknown> } : {}),
    ...(fields?.error ? { error: serializeError(fields.error) } : {}),
  };

  logRing.push(entry);

  const line =
    process.env.NODE_ENV === "production"
      ? JSON.stringify(entry)
      : `[${entry.timestamp}] [${level.toUpperCase()}] [${scope}] ${event}${
          entry.method ? ` ${entry.method} ${entry.path || ""}` : ""
        }${entry.status !== undefined ? ` -> ${entry.status}` : ""}${
          entry.durationMs !== undefined ? ` (${entry.durationMs}ms)` : ""
        }${entry.meta ? ` ${JSON.stringify(entry.meta)}` : ""}${
          entry.error ? ` | ERR: ${entry.error.message}` : ""
        }`;

  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (scope: string, event: string, fields?: Parameters<typeof write>[3]) =>
    write("debug", scope, event, fields),
  info: (scope: string, event: string, fields?: Parameters<typeof write>[3]) =>
    write("info", scope, event, fields),
  warn: (scope: string, event: string, fields?: Parameters<typeof write>[3]) =>
    write("warn", scope, event, fields),
  error: (scope: string, event: string, fields?: Parameters<typeof write>[3]) =>
    write("error", scope, event, fields),
};

export function getRecentLogs(opts?: {
  level?: LogLevel;
  scope?: string;
  limit?: number;
}): LogEntry[] {
  const limit = Math.max(1, Math.min(opts?.limit ?? 100, 500));
  const raw = logRing.toArrayNewestFirst(500);
  if (!opts?.level && !opts?.scope) return raw.slice(0, limit);
  const scopeFilter = opts.scope?.toLowerCase();
  const minWeight = opts.level ? LEVEL_WEIGHT[opts.level] : 0;
  const out: LogEntry[] = [];
  for (let i = 0; i < raw.length && out.length < limit; i++) {
    const e = raw[i];
    if (minWeight && LEVEL_WEIGHT[e.level] < minWeight) continue;
    if (scopeFilter && !e.scope.toLowerCase().includes(scopeFilter)) continue;
    out.push(e);
  }
  return out;
}

export function createRequestId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Wraps a Next.js route handler to emit structured start/completion/error logs with latency.
 */
export function withApiLogging<TArgs extends [Request, ...any[]]>(
  scope: string,
  handler: (...args: TArgs) => Promise<Response>,
): (...args: TArgs) => Promise<Response> {
  return async (...args: TArgs) => {
    const req = args[0];
    const start = Date.now();
    const requestId = req.headers.get("x-request-id") || createRequestId();
    let path = "/";
    try {
      path = new URL(req.url).pathname;
    } catch {}
    const method = req.method;

    try {
      const res = await handler(...args);
      const durationMs = Date.now() - start;
      const status = res.status;
      const level: LogLevel = status >= 500 ? "error" : status >= 400 ? "warn" : "info";
      write(level, scope, "request_complete", {
        requestId,
        method,
        path,
        status,
        durationMs,
      });
      res.headers.set("x-request-id", requestId);
      return res;
    } catch (error) {
      const durationMs = Date.now() - start;
      write("error", scope, "request_error", {
        requestId,
        method,
        path,
        status: 500,
        durationMs,
        error,
      });
      throw error;
    }
  };
}
