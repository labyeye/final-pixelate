import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { requireAuth } from "@/lib/require-auth";

export const runtime = "nodejs";

// Reference files for tasks: documents, photos, video, audio. Stored under public/uploads/tasks and served
// by app/uploads/tasks/[name] (next start does not serve files added after boot).
const EXT: Record<string, string> = {
  jpg: "image", jpeg: "image", png: "image", webp: "image", gif: "image",
  mp4: "video", mov: "video", webm: "video",
  mp3: "audio", m4a: "audio", wav: "audio",
  pdf: "file", doc: "file", docx: "file", xls: "file", xlsx: "file", ppt: "file", pptx: "file", csv: "file", txt: "file", zip: "file",
};
const MAX = 50 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file provided" }, { status: 400 });
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const kind = EXT[ext];
  if (!kind) return NextResponse.json({ error: "This file type is not allowed" }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "File must be under 50MB" }, { status: 400 });

  const base = file.name.replace(/\.[^.]+$/, "").replace(/[^\w\-]+/g, "-").slice(0, 60) || "file";
  const name = `${Date.now()}-${base}.${ext}`;
  const dir = join(process.cwd(), "public", "uploads", "tasks");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/uploads/tasks/${name}`, kind, title: file.name });
}
