import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { documentFile, fileResponse, findOnboarding, letterFile } from "@/lib/application-onboarding";

/** ?key=offer | nda | <document key> */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const record = await findOnboarding((await params).id);
  const key = request.nextUrl.searchParams.get("key") ?? "";
  const file = !record ? null : key === "offer" || key === "nda" ? await letterFile(record, key) : await documentFile(record, key);
  return file ? fileResponse(file) : NextResponse.json({ error: "File not found" }, { status: 404 });
}
