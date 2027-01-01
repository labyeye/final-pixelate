import { NextResponse } from "next/server";
import { fontCss } from "@/lib/brand-guide-gen/fonts";
import { htmlToPdf, PdfError } from "@/lib/brand-guide-gen/pdf";
import { openGuide } from "@/lib/brand-guide-gen/store";
import { fileBase, guideHtml } from "@/lib/brand-guide-gen/template";
import { logger } from "@/lib/logger";

export const maxDuration = 120;

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { guide, error } = await openGuide(request, params);
  if (error) return error;
  if (!guide.content) return NextResponse.json({ error: "This guide is not ready yet" }, { status: 409 });
  try {
    const fonts = await fontCss(guide.content.fonts, guide.input.language === "Hindi").catch(() => { throw new PdfError("The fonts could not be loaded from Google, so the PDF was not made. Please try again."); });
    const pdf = await htmlToPdf(guideHtml({ ...guide, content: guide.content }, fonts));
    const name = `${fileBase(guide.input.company)}-brand-guide.pdf`;
    return new NextResponse(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}"`, "X-Filename": name } });
  } catch (e) {
    if (!(e instanceof PdfError)) logger.error("brand-guide-gen", "pdf_failed", { error: e });
    return NextResponse.json({ error: e instanceof PdfError ? e.message : "The PDF could not be made. Please try again." }, { status: 500 });
  }
}
