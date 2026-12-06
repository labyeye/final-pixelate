import { NextRequest, NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";
import { mkdtemp, writeFile, rm } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { requireAuth } from "@/lib/require-auth";

export const runtime = "nodejs";
const run = promisify(execFile);

// PDF in, what-is-this JSON out (scripts/bill_reader.py). Python must be on the server (PYTHON_BIN to override).
export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "Send a PDF under 10 MB" }, { status: 400 });
  }
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.subarray(0, 5).toString() !== "%PDF-") {
    return NextResponse.json({ error: "Not a PDF file" }, { status: 400 });
  }
  const dir = await mkdtemp(path.join(tmpdir(), "bill-"));
  try {
    const pdf = path.join(dir, "bill.pdf");
    await writeFile(pdf, buf);
    const { stdout } = await run(
      process.env.PYTHON_BIN || (process.platform === "win32" ? "python" : "python3"),
      [path.join(process.cwd(), "scripts", "bill_reader.py"), pdf],
      { timeout: 30000 },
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
