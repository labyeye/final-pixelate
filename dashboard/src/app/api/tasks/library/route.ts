import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/require-auth";
import { LIBRARY, VARIABLES } from "@/lib/task-alerts";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  return NextResponse.json({ library: LIBRARY, variables: VARIABLES });
}
