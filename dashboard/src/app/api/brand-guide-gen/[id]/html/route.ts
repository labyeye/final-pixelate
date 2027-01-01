import { NextResponse } from "next/server";
import { fontCss } from "@/lib/brand-guide-gen/fonts";
import { openGuide } from "@/lib/brand-guide-gen/store";
import { guideHtml } from "@/lib/brand-guide-gen/template";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { guide, error } = await openGuide(request, params);
  if (error) return error;
  if (!guide.content) return NextResponse.json({ error: "This guide is not ready yet" }, { status: 409 });
  const fonts = await fontCss(guide.content.fonts, guide.input.language === "Hindi").catch(() => ""); // the preview still works without them
  return new NextResponse(guideHtml({ ...guide, content: guide.content }, fonts), { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "sandbox", "Cache-Control": "no-store" } });
}
