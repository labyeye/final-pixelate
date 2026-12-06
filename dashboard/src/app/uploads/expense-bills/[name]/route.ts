import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { join, basename } from "path";

export const runtime = "nodejs";

// `next start` only serves public/ files that existed at startup, so bills uploaded later 404.
// Same URL, read from disk instead.
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const name = basename((await params).name);
  if (!/^[\w.\-]+\.pdf$/i.test(name)) return new NextResponse("Not found", { status: 404 });
  try {
    const file = await readFile(join(process.cwd(), "public", "uploads", "expense-bills", name));
    return new NextResponse(new Uint8Array(file), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${name}"` },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
