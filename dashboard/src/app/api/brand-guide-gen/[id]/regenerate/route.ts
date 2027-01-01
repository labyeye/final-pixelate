import { after, NextResponse } from "next/server";
import { giveBack, guides, limitReached, notWorking, openGuide, runGuide, takeOne, view } from "@/lib/brand-guide-gen/store";

export const maxDuration = 300;

/** Writes the guide again from the same form and logo. The old text stays until the new one is ready. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { guide, user, error } = await openGuide(request, params);
  if (error) return error;
  const ticket = await takeOne(String(user.id));
  if (!ticket) return limitReached();
  const started = await (await guides()).findOneAndUpdate({ _id: guide._id, ...notWorking() }, { $set: { status: "generating", startedAt: new Date(), error: "" } }, { returnDocument: "after" });
  if (!started) {
    await giveBack(ticket);
    return NextResponse.json({ error: "This guide is already being made. Please wait." }, { status: 409 });
  }
  after(() => runGuide(guide._id, guide.input, guide.logo, guide.icon, ticket));
  return NextResponse.json(view(started), { status: 202 });
}
