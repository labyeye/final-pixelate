import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/require-auth";

const FIELDS = ["name", "role", "date", "deliverables", "responsibilities", "startDate", "endDate", "compensation", "paymentTerms"];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await request.json();
    if (!body.name?.trim() || !body.role?.trim() || !body.date) {
      return NextResponse.json({ error: "name, role and date are required" }, { status: 400 });
    }
    const $set: Record<string, any> = { updatedAt: new Date() };
    for (const k of FIELDS) $set[k] = typeof body[k] === "string" ? body[k].trim() : "";
    const db = await getDb();
    const res = await db
      .collection("agreements")
      .findOneAndUpdate({ _id: new ObjectId(id) }, { $set }, { returnDocument: "after" });
    const doc = (res as any)?.value ?? res;
    if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(doc);
  } catch (e: any) {
    console.error("Update agreement failed:", e);
    return NextResponse.json({ error: e.message || "Failed" }, { status: 500 });
  }
}
