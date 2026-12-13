import { NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { convertQuotation } from "@/lib/quote-accept";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(request, ["admin", "finance", "staff"]);
  if (auth.error) return auth.error;
  try {
    return NextResponse.json({ result: await convertQuotation((await params).id) });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Could not create the project" }, { status: 500 });
  }
}
