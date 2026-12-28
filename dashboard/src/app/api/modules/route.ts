import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";
import { getModules, invalidateCached } from "@/lib/cached-data";

export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  return NextResponse.json(await getModules());
}

export async function POST(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const body = await request.json();
  const name = String(body.name || "").trim();
  if (!name) return NextResponse.json({ error: "Module name is required" }, { status: 400 });
  const doc = { name, description: String(body.description || "").trim(), createdAt: new Date() };
  const col = await svc.getCollection("modules");
  const res = await col.insertOne({ ...doc });
  invalidateCached("modules");
  return NextResponse.json({ ...doc, _id: res.insertedId }, { status: 201 });
}
