import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { join, basename } from "path";

export const runtime = "nodejs";

const MIME_BY_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

// `next start` only serves public/ files that existed at startup, so bills uploaded later 404.
// Same URL, read from disk instead.
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const name = basename((await params).name);
  const match = name.match(/^[\w.\-]+(\.(?:pdf|png|jpe?g|webp))$/i);
  if (!match) return new NextResponse("Not found", { status: 404 });
  const contentType = MIME_BY_EXT[match[1].toLowerCase()] || "application/octet-stream";
  try {
    const file = await readFile(join(process.cwd(), "public", "uploads", "expense-bills", name));
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${name}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
