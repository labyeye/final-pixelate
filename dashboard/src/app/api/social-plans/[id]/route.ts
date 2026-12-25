import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { pickPlanFields, planError } from "@/lib/social-plan";
import { requireAuth, requireRole } from "@/lib/require-auth";

type Ctx = { params: Promise<{ id: string }> };
const notFound = () => NextResponse.json({ error: "Not found" }, { status: 404 });

export async function GET(request: NextRequest, { params }: Ctx) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const plan = await svc.findById("social_plans", (await params).id);
    return plan ? NextResponse.json(plan) : notFound();
  } catch (error: any) {
    console.error("Error fetching social plan:", error);
    return NextResponse.json({ error: "Failed to fetch social plan" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: Ctx) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const changes = pickPlanFields(await request.json());
    const invalid = planError(changes, true);
    if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });
    if (!(await svc.findById("social_plans", id))) return notFound();
    return NextResponse.json(await svc.updateById("social_plans", id, { ...changes, updatedAt: new Date() }));
  } catch (error: any) {
    console.error("Error updating social plan:", error);
    return NextResponse.json({ error: "Failed to update social plan" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const ok = await svc.softDeleteById("social_plans", (await params).id, "Social Plan");
    return ok ? NextResponse.json({ success: true }) : notFound();
  } catch (error: any) {
    console.error("Error deleting social plan:", error);
    return NextResponse.json({ error: "Failed to delete social plan" }, { status: 500 });
  }
}
