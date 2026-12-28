import { NextResponse } from "next/server";
import { requireAuth, requireRole } from "@/lib/require-auth";
import { connection, consentUrl, disconnect, googleConfigured, redirectUri } from "@/lib/google-calendar";

export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const c = await connection();
  return NextResponse.json({
    configured: googleConfigured(),
    connected: !!c,
    email: c?.email || "",
    redirectUri: redirectUri(request),
  });
}

export async function POST(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  if (!googleConfigured())
    return NextResponse.json({ error: "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env first." }, { status: 503 });
  return NextResponse.json({ url: consentUrl(request, String((auth.decoded as any).id)) });
}

export async function DELETE(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  await disconnect();
  return NextResponse.json({ ok: true });
}
