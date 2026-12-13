import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Ctx) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const body = await request.json();
  const name = String(body.name || "").trim();
  if (!name) return NextResponse.json({ error: "Module name is required" }, { status: 400 });
  const { id } = await params;
  return NextResponse.json(await svc.updateById("modules", id, { name, description: String(body.description || "").trim() }));
}

export async function DELETE(request: Request, { params }: Ctx) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const { id } = await params;
  return NextResponse.json({ ok: await svc.deleteById("modules", id) });
}
