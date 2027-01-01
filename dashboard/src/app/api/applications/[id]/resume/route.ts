import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { requireRole } from "@/lib/require-auth";
import { readResume } from "@/lib/application-resume";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(request, ["admin", "staff"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const resume = ObjectId.isValid(id) ? await readResume(await getDb(), new ObjectId(id)) : null;
    if (!resume) return NextResponse.json({ error: "Resume not found" }, { status: 404 });
    return new NextResponse(new Uint8Array(resume.content), {
      headers: {
        "Content-Type": resume.mime,
        "Content-Disposition": `attachment; filename="${resume.filename}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Error reading resume:", error);
    return NextResponse.json({ error: "Failed to open resume" }, { status: 500 });
  }
}
