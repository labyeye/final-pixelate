import { ObjectId } from "mongodb";
import { after, NextResponse } from "next/server";
import { requireAuth } from "@/lib/require-auth";
import * as svc from "@/lib/services";
import { CONTACT_FIELDS, DAILY_LIMIT, LANGUAGES, type GuideInput } from "@/lib/brand-guide-gen/config";
import { LogoError, readLogo } from "@/lib/brand-guide-gen/logo";
import { guides, limitReached, runGuide, takeOne, usedToday, view, type GuideDoc } from "@/lib/brand-guide-gen/store";

export const maxDuration = 300;

export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const user = auth.decoded as any;
  const mine = String(user.role).toLowerCase() === "admin" ? {} : { userId: String(user.id) };
  const rows = await (await guides()).find(mine, { projection: { "logo.data": 0, "icon.data": 0 } }).sort({ createdAt: -1 }).limit(60).toArray();
  return NextResponse.json({ guides: rows.map(view), used: await usedToday(String(user.id)), limit: DAILY_LIMIT });
}

export async function POST(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const user = auth.decoded as any;
  const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

  const form = await request.formData().catch(() => null);
  if (!form) return bad("The form could not be read");
  const text = (name: string, max: number) => String(form.get(name) ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  const input: GuideInput = {
    company: text("company", 60), does: text("does", 600), customers: text("customers", 300), country: text("country", 60),
    colours: text("colours", 150), style: text("style", 150), language: text("language", 20) as GuideInput["language"],
    contact: Object.fromEntries(CONTACT_FIELDS.map((f) => [f, text(f, f === "address" ? 90 : 45)])) as GuideInput["contact"],
  };
  if (!input.company || !input.does || !input.customers || !input.country) return bad("Please fill in the company name, what it does, its customers and the country.");
  if (!LANGUAGES.includes(input.language)) return bad("Please choose the guide language.");
  const [logoFile, iconFile] = [form.get("logo"), form.get("icon")];
  if (!(logoFile instanceof File) || !logoFile.size) return bad("Please upload the logo.");

  let logo, icon = null;
  try {
    logo = await readLogo(logoFile);
    if (iconFile instanceof File && iconFile.size) icon = await readLogo(iconFile);
  } catch (e) {
    if (e instanceof LogoError) return bad(e.message);
    throw e;
  }

  const ticket = await takeOne(String(user.id));
  if (!ticket) return limitReached();
  const person: any = await svc.findById("users", String(user.id)).catch(() => null);
  const now = new Date();
  const doc: GuideDoc = { _id: new ObjectId(), userId: String(user.id), userName: person?.name || user.email || "", input, logo, icon, status: "generating", startedAt: now, error: "", content: null, notes: [], usage: [], createdAt: now, updatedAt: now };
  await (await guides()).insertOne(doc);
  after(() => runGuide(doc._id, input, logo, icon, ticket));
  return NextResponse.json(view(doc), { status: 202 });
}
