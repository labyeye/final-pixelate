import { NextRequest, NextResponse } from "next/server";
import { fileResponse, letterFile, openJoinLink } from "@/lib/application-onboarding";

/** The offer letter or NDA: the signed copy once it is signed. Uploaded documents are never served here. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const record = await openJoinLink((await params).token);
  if (!record) return NextResponse.json({ error: "This link is no longer valid." }, { status: 404 });
  const letter = request.nextUrl.searchParams.get("doc") === "nda" ? "nda" : "offer";
  return fileResponse(await letterFile(record, letter), request.nextUrl.searchParams.has("download") ? "attachment" : "inline");
}
