import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { getRecentLogs, type LogLevel } from "@/lib/logger";

const VALID_LEVELS = new Set<LogLevel>(["debug", "info", "warn", "error"]);

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "superadmin", "owner"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const rawLevel = (searchParams.get("level") || "").toLowerCase() as LogLevel;
  const level = VALID_LEVELS.has(rawLevel) ? rawLevel : undefined;
  const scope = searchParams.get("scope") || undefined;
  const limit = Number(searchParams.get("limit") || 100);

  const logs = getRecentLogs({ level, scope, limit: Number.isFinite(limit) ? limit : 100 });
  return NextResponse.json({ count: logs.length, logs }, { headers: { "Cache-Control": "no-store" } });
}
