import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/require-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");
    const action = searchParams.get("action");
    const mode = searchParams.get("mode");
    const limit = Math.min(300, Math.max(1, parseInt(searchParams.get("limit") || "150", 10) || 150));

    const query: Record<string, any> = {};
    if (projectId) query.projectId = projectId;
    if (action && action !== "all") query.action = action;
    if (mode && mode !== "all") query.mode = mode;

    const db = await getDb();
    const logs = await db
      .collection("project_action_logs")
      .find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();

    return NextResponse.json(logs);
  } catch (e: any) {
    console.error("GET /api/project-logs error:", e);
    return NextResponse.json({ error: e.message || "Failed to fetch project logs" }, { status: 500 });
  }
}
