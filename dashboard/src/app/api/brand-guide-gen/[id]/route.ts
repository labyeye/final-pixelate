import { NextResponse } from "next/server";
import { checkContent, checkFonts } from "@/lib/brand-guide-gen/content";
import { guides, isWorking, notWorking, openGuide, view } from "@/lib/brand-guide-gen/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Ctx) {
  const { guide, error } = await openGuide(request, params);
  return error ?? NextResponse.json(view(guide));
}

/** Saves edited text and colours after the same checks Claude's answer goes through. */
export async function PATCH(request: Request, { params }: Ctx) {
  const { guide, error } = await openGuide(request, params);
  if (error) return error;
  const body = await request.json().catch(() => null);
  let checked;
  try { checked = checkContent(body?.content, true); } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
  const { content, notes } = checked;
  notes.push(...(await checkFonts(content.fonts, guide.input.language === "Hindi")));
  const saved = await (await guides()).findOneAndUpdate({ _id: guide._id, ...notWorking() }, { $set: { content, notes, status: "ready", error: "", updatedAt: new Date() } }, { returnDocument: "after" });
  return saved ? NextResponse.json(view(saved)) : NextResponse.json({ error: "This guide is being made right now. Please wait." }, { status: 409 });
}

export async function DELETE(request: Request, { params }: Ctx) {
  const { guide, error } = await openGuide(request, params);
  if (error) return error;
  if (isWorking(guide)) return NextResponse.json({ error: "This guide is being made right now. Please wait." }, { status: 409 });
  await (await guides()).deleteOne({ _id: guide._id });
  return NextResponse.json({ ok: true });
}
