import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { fileResponse } from "@/lib/application-onboarding";
import { findExit, paperFile } from "@/lib/offboarding";

/** ?key=declaration | letter. A draft until it is signed or sent; &praise= is the extra line for a letter draft. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const record = await findExit((await params).id);
  const query = request.nextUrl.searchParams;
  const key = query.get("key");
  if (!record || (key !== "declaration" && key !== "letter")) return NextResponse.json({ error: "File not found" }, { status: 404 });
  return fileResponse(await paperFile(record, key, (query.get("praise") ?? "").trim().slice(0, 600)));
}
