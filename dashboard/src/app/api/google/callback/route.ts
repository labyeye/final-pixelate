import { NextResponse } from "next/server";
import { connect, originOf, readState } from "@/lib/google-calendar";

export const dynamic = "force-dynamic";

// Google sends the admin's browser back here after they allow access.
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const back = (result: string) =>
    NextResponse.redirect(`${originOf(request)}/meetings?google=${encodeURIComponent(result)}`);
  const userId = readState(q.get("state") || "");
  if (!userId) return back("The sign-in link expired. Try again.");
  const code = q.get("code");
  if (!code) return back("Access was not allowed.");
  try {
    await connect(request, code, userId);
    return back("connected");
  } catch (e: any) {
    console.error("[google callback]", e);
    return back(e.message || "Could not connect");
  }
}
