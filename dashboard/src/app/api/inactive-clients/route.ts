import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireRole } from "@/lib/require-auth";
import { HEALTH } from "@/lib/product-health";
import { getSettings, listInactive, saveSettings, templateProblem, type InactiveSettings } from "@/lib/inactive-clients";

/** The settings, the messages that can be chosen, and who is quiet right now. Sends nothing. */
export async function GET(request: Request) {
  const auth = requireRole(request as any, ["admin"]);
  if (auth.error) return auth.error;
  const db = await getDb();
  const settings = await getSettings();
  const [{ rows, errors }, templates] = await Promise.all([listInactive(db, settings), db.collection("whatsapp_templates").find({}).sort({ name: 1 }).toArray()]);
  return NextResponse.json({
    settings,
    rows,
    errors,
    products: Object.entries(HEALTH).map(([id, h]) => ({ id, label: h.label })),
    templates: templates.filter((t) => !templateProblem(t)).map((t) => ({ name: t.name, body: t.body })),
  });
}

export async function PUT(request: Request) {
  const auth = requireRole(request as any, ["admin"]);
  if (auth.error) return auth.error;
  const b = await request.json().catch(() => null);
  const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
  if (!b || typeof b.enabled !== "boolean" || !Array.isArray(b.products) || !Array.isArray(b.muted)) return bad("Invalid settings");
  if (!Number.isInteger(b.days) || b.days < 1 || b.days > 365) return bad("Days must be between 1 and 365");
  const s: InactiveSettings = {
    enabled: b.enabled,
    days: b.days,
    products: Object.keys(HEALTH).filter((p) => b.products.includes(p)),
    template: String(b.template ?? ""),
    muted: [...new Set<string>(b.muted.map(String))].filter((k) => /^\w+:[a-f0-9]{24}$/.test(k)),
  };
  if (s.enabled) {
    if (!s.products.length) return bad("Choose at least one product");
    const problem = templateProblem(await (await getDb()).collection("whatsapp_templates").findOne({ name: s.template }));
    if (problem) return bad(problem);
  }
  await saveSettings(s);
  return NextResponse.json({ settings: s });
}
