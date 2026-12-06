import { NextRequest, NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";
import { mkdtemp, writeFile, rm } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { requireAuth } from "@/lib/require-auth";

export const runtime = "nodejs";
const run = promisify(execFile);

// PDF in, what-is-this JSON out (scripts/bill_reader.py). Python must be on the server (PYTHON_BIN to override, e.g. `python` on Windows dev).
export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "Send a PDF or screenshot under 10 MB" }, { status: 400 });
  }
  const buf = Buffer.from(await file.arrayBuffer());
  // by content, not file name: PDF, or a payment screenshot (PNG / JPEG / WebP)
  const head = buf.subarray(0, 12);
  const ext = head.subarray(0, 5).toString() === "%PDF-" ? "pdf"
    : head[0] === 0x89 && head[1] === 0x50 ? "png"
    : head[0] === 0xff && head[1] === 0xd8 ? "jpg"
    : head.subarray(8, 12).toString() === "WEBP" ? "webp" : "";
  if (!ext) {
    return NextResponse.json({ error: "Send a PDF or a screenshot (PNG/JPG)" }, { status: 400 });
  }
  const dir = await mkdtemp(path.join(tmpdir(), "bill-"));
  try {
    const pdf = path.join(dir, `bill.${ext}`);
    await writeFile(pdf, buf);
    const { stdout } = await run(
      process.env.PYTHON_BIN || "python3",
      [path.join(process.cwd(), "scripts", "bill_reader.py"), pdf],
      { timeout: 60000 },
    );
    const out = JSON.parse(stdout);
    return NextResponse.json(out, { status: out.error ? 422 : 200 });
  } catch (e: any) {
    console.error("bill analyze failed", e);
    return NextResponse.json({ error: "Bill reader failed (is Python + pypdf installed?)" }, { status: 500 });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
