import { after, NextRequest, NextResponse } from "next/server";
import { clientInfo } from "@/lib/security";
import { readSignature, SignError } from "@/lib/quotation-sign";
import { afterStep, declineOffer, joinState, JoinError, openJoinLink, signLetter } from "@/lib/application-onboarding";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** The candidate signs a letter or declines the offer. Public: the token in the link is the permission. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const record = await openJoinLink(token);
    if (!record) return bad("This link is no longer valid. Please ask us for a new one.", 404);
    const body = (await request.json().catch(() => null)) ?? {};

    if (body.step === "decline") {
      const reason = String(body.reason ?? "").trim().slice(0, 500);
      await declineOffer(record, reason);
      after(() => afterStep(record, "decline", reason));
    } else if (body.step === "offer" || body.step === "nda") {
      const step: "offer" | "nda" = body.step;
      const name = String(body.name ?? "").replace(/\s+/g, " ").trim();
      if (name.length < 2 || name.length > 80) return bad("Please enter your full name.");
      if (body.agree !== true) return bad("Please tick the box to agree.");
      const signed = await signLetter(record, step, {
        name,
        image: readSignature(body.signature),
        ip: String(clientInfo(request).ip || ""),
        userAgent: request.headers.get("user-agent") || "",
        version: String(body.version ?? ""),
      });
      if (signed) after(() => afterStep(record, step));
    } else return bad("Unknown step");

    return NextResponse.json(await joinState((await openJoinLink(token)) ?? record));
  } catch (e) {
    if (e instanceof JoinError || e instanceof SignError) return bad(e.message, e.status);
    console.error("[join]", e);
    return bad("Something went wrong. Please try again.", 500);
  }
}
