import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { logger } from "@/lib/logger";
import { requireAuth } from "@/lib/require-auth";
import { GuideError, writeGuide, type Usage } from "./claude";
import { DAILY_LIMIT, type GuideContent, type GuideInput, type GuideStatus } from "./config";
import type { Logo } from "./logo";

export type GuideDoc = {
  _id: ObjectId; userId: string; userName: string; input: GuideInput; logo: Logo; icon: Logo | null;
  status: GuideStatus; startedAt: Date; error: string; content: GuideContent | null; notes: string[];
  usage: (Usage & { at: Date; ok: boolean })[]; createdAt: Date; updatedAt: Date;
};
export const guides = async () => (await getDb()).collection<GuideDoc>("ai_brand_guides");
const limits = async () => (await getDb()).collection<{ _id: string; count: number; at: Date }>("ai_brand_guide_limits");

const today = (userId: string) => `${userId}:${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })}`;
export const usedToday = async (userId: string) => (await (await limits()).findOne({ _id: today(userId) }))?.count ?? 0;

/** Takes one of today's guides. Null when none are left. One update, so two clicks at once cannot pass the limit. */
export async function takeOne(userId: string): Promise<string | null> {
  const _id = today(userId);
  const take = async () => (await limits()).updateOne({ _id, count: { $lt: DAILY_LIMIT } }, { $inc: { count: 1 }, $set: { at: new Date() } }, { upsert: true });
  try { await take(); return _id; } catch (e: any) {
    if (e?.code !== 11000) throw e;
    // either the limit is reached, or another request made today's record a moment ago
    return (await (await limits()).updateOne({ _id, count: { $lt: DAILY_LIMIT } }, { $inc: { count: 1 } })).modifiedCount ? _id : null;
  }
}
export const giveBack = async (ticket: string) => { await (await limits()).updateOne({ _id: ticket, count: { $gt: 0 } }, { $inc: { count: -1 } }); };
export const limitReached = () => NextResponse.json({ error: `You have used all ${DAILY_LIMIT} guides for today. Please try again tomorrow.` }, { status: 429 });

// A restart in the middle of a guide would leave it "generating" for ever.
const STUCK_AFTER = 10 * 60_000;
export const isWorking = (g: Pick<GuideDoc, "status" | "startedAt">) => g.status === "generating" && Date.now() - +new Date(g.startedAt) < STUCK_AFTER;
export const notWorking = () => ({ $or: [{ status: { $ne: "generating" as GuideStatus } }, { startedAt: { $lt: new Date(Date.now() - STUCK_AFTER) } }] });

/** What the page may see: everything but the logo files. */
export function view(g: Omit<GuideDoc, "logo" | "icon"> & { logo?: Logo; icon?: Logo | null }) {
  const stuck = g.status === "generating" && !isWorking(g);
  return {
    id: String(g._id), userName: g.userName, input: g.input, content: g.content, notes: g.notes, createdAt: g.createdAt, updatedAt: g.updatedAt,
    status: stuck ? "failed" : g.status, error: stuck ? "This guide was interrupted. Please try again." : g.error,
    vector: !!g.logo?.vector, hasIcon: !!g.icon, tokens: g.usage.reduce((a, u) => ({ input: a.input + u.input, output: a.output + u.output }), { input: 0, output: 0 }),
  };
}

/** The guide in the address, when the person logged in owns it or is an admin. */
export async function openGuide(request: Request, params: Promise<{ id: string }>): Promise<{ guide: GuideDoc; user: any; error: null } | { guide: null; user: null; error: NextResponse }> {
  const auth = requireAuth(request);
  if (auth.error) return { guide: null, user: null, error: auth.error };
  const user = auth.decoded as any;
  const { id } = await params;
  const guide = /^[a-f0-9]{24}$/i.test(id) ? await (await guides()).findOne({ _id: new ObjectId(id) }) : null;
  if (!guide || (guide.userId !== String(user.id) && String(user.role).toLowerCase() !== "admin")) return { guide: null, user: null, error: NextResponse.json({ error: "This guide was not found" }, { status: 404 }) };
  return { guide, user, error: null };
}

/** Runs after the response. The page asks for the status until this is finished. */
export async function runGuide(id: ObjectId, input: GuideInput, logo: Logo, icon: Logo | null, ticket: string) {
  const col = await guides();
  const log = (usage: Usage, ok: boolean) => {
    logger.info("brand-guide-gen", "usage", { meta: { guide: String(id), model: usage.model, input: usage.input, output: usage.output, ok } });
    return { ...usage, at: new Date(), ok };
  };
  try {
    const { content, notes, usage } = await writeGuide(input, logo, icon);
    const extra = [logo.note, icon?.note].filter((n): n is string => !!n);
    await col.updateOne({ _id: id }, { $set: { status: "ready", error: "", content, notes: [...notes, ...extra], updatedAt: new Date() }, $push: { usage: log(usage, true) } });
  } catch (e) {
    const known = e instanceof GuideError;
    if (!known) logger.error("brand-guide-gen", "failed", { error: e });
    const usage = known ? e.usage : null;
    await col.updateOne({ _id: id }, { $set: { status: "failed", error: known ? e.message : "Something went wrong. Please try again.", updatedAt: new Date() }, ...(usage?.input ? { $push: { usage: log(usage, false) } } : {}) });
    if (!usage?.input) await giveBack(ticket); // nothing was spent, so it does not count
  }
}
