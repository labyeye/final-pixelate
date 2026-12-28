import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireRole } from "@/lib/require-auth";

export async function GET(request: Request) {
  const auth = requireRole(request as any, ["admin"]);
  if (auth.error) return auth.error;
  const rows = await (await getDb()).collection("client_feedback").find({}).sort({ createdAt: -1 }).limit(100).toArray();
  return NextResponse.json(rows);
}
