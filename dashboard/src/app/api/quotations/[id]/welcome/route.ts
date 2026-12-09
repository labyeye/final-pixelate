import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";
import { sendClientWelcome } from "@/lib/client-welcome";

// Resend the welcome mail. Resets the client's portal password so the mail carries working credentials.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(request, ["admin", "staff", "sales"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const quote = await svc.findById("quotations", id);
  if (!quote) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    const result = await sendClientWelcome(quote, { reset: true });
    const ok = result.includes("email sent");
    if (ok) await svc.updateById("quotations", id, { welcomeSentAt: new Date() });
    return NextResponse.json({ result }, { status: ok ? 200 : 422 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
