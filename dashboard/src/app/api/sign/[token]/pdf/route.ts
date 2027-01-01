import { NextRequest, NextResponse } from "next/server";
import { openSignLink, quotationPdf } from "@/lib/quotation-sign";

export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const quote = await openSignLink((await params).token);
  if (!quote) return NextResponse.json({ error: "This link is no longer valid." }, { status: 404 });
  const { bytes, filename } = await quotationPdf(quote);
  const how = request.nextUrl.searchParams.has("download") ? "attachment" : "inline";
  return new NextResponse(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `${how}; filename="${filename}"`, "Cache-Control": "private, no-store" } });
}
