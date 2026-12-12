import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { join, basename } from "path";

export const runtime = "nodejs";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
  mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav",
  pdf: "application/pdf",
};

// <img>/<video> tags cannot send our bearer token, so (like expense bills) these URLs are not login-gated;
// names carry a timestamp. Only safe types render inline, everything else downloads as an attachment.
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const name = basename((await params).name);
  if (!/^[\w.\-]+$/.test(name)) return new NextResponse("Not found", { status: 404 });
  try {
    const file = await readFile(join(process.cwd(), "public", "uploads", "tasks", name));
    const type = TYPES[name.split(".").pop()!.toLowerCase()];
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": type || "application/octet-stream",
        "Content-Disposition": `${type ? "inline" : "attachment"}; filename="${name}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
