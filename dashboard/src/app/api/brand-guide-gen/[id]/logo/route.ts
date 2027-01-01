import { NextResponse } from "next/server";
import { svgToPng } from "@/lib/brand-guide-gen/logo";
import { openGuide } from "@/lib/brand-guide-gen/store";
import { fileBase, LOGO_FILES, logoFile, type LogoFile } from "@/lib/brand-guide-gen/template";

/** The logo files that page 13 of the guide names: ?file=main|light|white|black|icon&format=svg|png */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { guide, error } = await openGuide(request, params);
  if (error) return error;
  const q = new URL(request.url).searchParams;
  const name = q.get("file") as LogoFile;
  const format = q.get("format") === "svg" ? "svg" : "png";
  const found = guide.content && LOGO_FILES.includes(name) ? logoFile(name, guide.content, guide.logo, guide.icon) : null;
  if (!found || (format === "svg" && found.kind !== "svg")) return NextResponse.json({ error: "This logo file needs an SVG logo with a clear background" }, { status: 404 });
  const bytes = format === "svg" ? Buffer.from(found.data) : found.kind === "png" ? Buffer.from(found.data, "base64") : await svgToPng(found.data, 2000);
  const filename = `${fileBase(guide.input.company)}-logo-${name}.${format}`;
  return new NextResponse(new Uint8Array(bytes), { headers: { "Content-Type": format === "svg" ? "image/svg+xml" : "image/png", "Content-Disposition": `attachment; filename="${filename}"`, "X-Filename": filename, "Content-Security-Policy": "sandbox", "X-Content-Type-Options": "nosniff" } });
}
