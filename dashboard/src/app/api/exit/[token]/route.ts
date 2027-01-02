import { after, NextRequest, NextResponse } from "next/server";
import { clientInfo } from "@/lib/security";
import { readSignature, SignError } from "@/lib/quotation-sign";
import { afterSigning, ExitError, exitState, markItem, openExitLink, saveAnswers, signExit } from "@/lib/offboarding";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** The person who leaves answers, marks the handover list and signs. Public: the token in the link is the permission. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const record = await openExitLink(token);
    if (!record) return bad("This link is no longer valid. Please ask us for a new one.", 404);
    const body = (await request.json().catch(() => null)) ?? {};

    if (body.step === "answers") await saveAnswers(record, body.answers, body.submit === true);
    else if (body.step === "item") await markItem(record, String(body.key), String(body.status), String(body.note ?? "").trim());
    else if (body.step === "sign") {
      const name = String(body.name ?? "").replace(/\s+/g, " ").trim();
      if (name.length < 2 || name.length > 80) return bad("Please enter your full name.");
      if (body.agree !== true) return bad("Please tick the box to agree.");
      const signed = await signExit(record, {
        name,
        image: readSignature(body.signature),
        ip: String(clientInfo(request).ip || ""),
        userAgent: request.headers.get("user-agent") || "",
        version: String(body.version ?? ""),
      });
      if (signed) after(() => afterSigning(record));
    } else return bad("Unknown step");

    return NextResponse.json(exitState((await openExitLink(token)) ?? record));
  } catch (e) {
    if (e instanceof ExitError || e instanceof SignError) return bad(e.message, e.status);
    console.error("[exit]", e);
    return bad("Something went wrong. Please try again.", 500);
  }
}
