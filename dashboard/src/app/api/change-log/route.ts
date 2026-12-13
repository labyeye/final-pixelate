import { NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { getDb } from "@/lib/mongodb";

const escape = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function GET(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const sp = new URL(request.url).searchParams;
  const query: any = {};
  if (sp.get("entity")) query.entity = sp.get("entity");
  const text = sp.get("q")?.trim();
  if (text) {
    const match = { $regex: escape(text), $options: "i" };
    query.$or = [{ userName: match }, { ip: match }, { label: match }, { recordId: match }];
  }
  if (sp.get("day")) {
    const from = new Date(`${sp.get("day")}T00:00:00+05:30`);
    if (!Number.isNaN(from.getTime())) query.at = { $gte: from, $lt: new Date(from.getTime() + 86_400_000) };
  }
  const col = (await getDb()).collection("data_changes");
  const [rows, entities] = await Promise.all([col.find(query).sort({ at: -1 }).limit(300).toArray(), col.distinct("entity")]);
  return NextResponse.json({ rows, entities: entities.sort() });
}
