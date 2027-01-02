import { NextRequest, NextResponse } from "next/server";
import { fileResponse } from "@/lib/application-onboarding";
import { openExitLink, paperFile } from "@/lib/offboarding";

/** The exit declaration, or the relieving letter once HR has sent it. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const record = await openExitLink((await params).token);
  if (!record) return NextResponse.json({ error: "This link is no longer valid." }, { status: 404 });
  const query = request.nextUrl.searchParams;
  const letter = query.get("doc") === "letter";
  if (letter && !record.letterAt) return NextResponse.json({ error: "The letter is not ready yet." }, { status: 404 });
  return fileResponse(await paperFile(record, letter ? "letter" : "declaration"), query.has("download") ? "attachment" : "inline");
}
