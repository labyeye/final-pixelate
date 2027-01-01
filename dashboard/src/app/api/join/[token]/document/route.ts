import { after, NextRequest, NextResponse } from "next/server";
import { afterStep, joinState, JoinError, openJoinLink, saveDocument } from "@/lib/application-onboarding";
import { MAX_DOC_BYTES } from "@/lib/onboarding-docs";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** The candidate uploads one document. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const record = await openJoinLink((await params).token);
    if (!record) return bad("This link is no longer valid. Please ask us for a new one.", 404);
    if (Number(request.headers.get("content-length")) > MAX_DOC_BYTES + 1024 * 1024) return bad("Please upload a PDF, JPG or PNG up to 8 MB.", 413);
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return bad("Please choose a file.");
    await saveDocument(record, String(form?.get("key") ?? ""), file);
    after(() => afterStep(record, "document"));
    return NextResponse.json(await joinState(record));
  } catch (e) {
    if (e instanceof JoinError) return bad(e.message, e.status);
    console.error("[join document]", e);
    return bad("Something went wrong. Please try again.", 500);
  }
}
