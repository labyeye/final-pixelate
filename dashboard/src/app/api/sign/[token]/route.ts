import { after, NextRequest, NextResponse } from "next/server";
import { clientInfo } from "@/lib/security";
import { afterSigning, cannotSign, openSignLink, readSignature, SignError, signQuotation, versionOf } from "@/lib/quotation-sign";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** The client signs. Public: the token in the link is the permission. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const quote = await openSignLink((await params).token);
    if (!quote) return bad("This link is no longer valid. Please ask us for a new one.", 404);
    if (quote.clientSignature) return NextResponse.json({ ok: true });
    const body = await request.json().catch(() => ({}));
    const name = String(body.name ?? "").replace(/\s+/g, " ").trim();
    if (name.length < 2 || name.length > 80) return bad("Please enter your full name.");
    if (body.agree !== true) return bad("Please tick the box to accept the quotation.");
    const problem = cannotSign(quote);
    if (problem) return bad(problem, 409);
    if (body.version !== versionOf(quote)) return bad("This quotation was changed just now. Please reload the page and read it again.", 409);

    const image = readSignature(body.signature);
    await signQuotation(quote, { name, image, ip: String(clientInfo(request).ip || ""), userAgent: request.headers.get("user-agent") || "" });
    after(() => afterSigning(String(quote._id ?? quote.id))); // project, invoice and mails must not keep the client waiting
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof SignError) return bad(e.message, e.status);
    console.error("[sign]", e);
    return bad("Something went wrong. Please try again.", 500);
  }
}
