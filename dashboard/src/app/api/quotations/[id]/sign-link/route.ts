import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";
import { cannotSign, signPath } from "@/lib/quotation-sign";

/** The private page where the client signs this quotation. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(request, ["admin", "finance", "staff", "sales"]);
  if (auth.error) return auth.error;
  const quote: any = await svc.findById("quotations", (await params).id);
  if (!quote) return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
  const problem = quote.clientSignature ? "This quotation is already signed." : cannotSign(quote) && (quote.status === "REJECTED" ? "This quotation is rejected. Set it to Pending first." : "The valid date of this quotation has passed. Edit the date first.");
  if (problem) return NextResponse.json({ error: problem }, { status: 409 });
  return NextResponse.json({ path: await signPath(String(quote._id ?? quote.id)) });
}
