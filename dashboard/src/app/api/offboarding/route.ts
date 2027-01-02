import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { ExitError, ExitSchema, hrView, listExits, people, saveExit, sendExitLink } from "@/lib/offboarding";

// Exit answers and letters: admins only.
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** The list. ?people: who can be offboarded. */
export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  try {
    return NextResponse.json(request.nextUrl.searchParams.has("people") ? await people() : await listExits(), { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    console.error("[offboarding]", e);
    return bad("Could not load offboarding.", 500);
  }
}

/** Starts an offboarding and mails the link. */
export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const parsed = ExitSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return bad(`Please check: ${parsed.error.issues[0]?.path.at(-1) ?? "form"}`);
    const record = await saveExit(parsed.data);
    // the record is saved and its link works, so HR can still send it by hand
    const mailError = await sendExitLink(record).then(() => undefined, (e) => `The email was not sent: ${e.message}`);
    return NextResponse.json({ exit: await hrView(record), mailError }, { status: 201 });
  } catch (e) {
    if (e instanceof ExitError) return bad(e.message, e.status);
    console.error("[offboarding]", e);
    return bad("Something went wrong. Please try again.", 500);
  }
}
