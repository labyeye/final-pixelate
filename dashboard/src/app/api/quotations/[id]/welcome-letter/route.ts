import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";
import { letterEmail, letterMessage, sendWelcomeLetter, welcomeLetterPdf } from "@/lib/welcome-letter";

type Ctx = { params: Promise<{ id: string }> };

async function load(request: NextRequest, { params }: Ctx) {
  const auth = requireRole(request, ["admin", "staff", "sales"]);
  if (auth.error) return { error: auth.error };
  const quote: any = await svc.findById("quotations", (await params).id);
  if (!quote) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  return { quote };
}

// Preview / download
export async function GET(request: NextRequest, ctx: Ctx) {
  const { quote, error } = await load(request, ctx);
  if (error) return error;
  const client = quote.clientId ? await svc.findById("clients", String(quote.clientId)) : null;
  const pdf = await welcomeLetterPdf(quote, client);
  return new NextResponse(Buffer.from(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="Welcome-Letter.pdf"' },
  });
}

// Send by email and/or WhatsApp
export async function POST(request: NextRequest, ctx: Ctx) {
  const { quote, error } = await load(request, ctx);
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  if (body.preview) {
    const client = quote.clientId ? await svc.findById("clients", String(quote.clientId)) : null;
    if (!client) return NextResponse.json({ error: "Quotation has no client" }, { status: 400 });
    return NextResponse.json(body.channels?.includes("email") ? letterEmail(quote, client) : { message: await letterMessage(quote, client) });
  }
  const channels = (["email", "whatsapp"] as const).filter((c) => body.channels?.includes(c));
  if (!channels.length) return NextResponse.json({ error: "Choose email or whatsapp" }, { status: 400 });
  try {
    const result: any = await sendWelcomeLetter(quote, channels);
    const ok = channels.some((c) => result[c]?.startsWith("sent"));
    return NextResponse.json(ok ? { result, ...(result.whatsapp?.startsWith("sent without") && { warning: `It was ${result.whatsapp}.` }) } : { error: result.error || channels.map((c) => `${c}: ${result[c]}`).join(", ") }, { status: ok ? 200 : 422 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
