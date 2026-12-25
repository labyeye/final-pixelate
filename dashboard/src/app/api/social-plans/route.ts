import { NextRequest, NextResponse } from "next/server";
import { creator } from "@/lib/created-by";
import * as svc from "@/lib/services";
import { generateQuotationId } from "@/lib/quotation-models";
import { blankPlan, pickPlanFields, planError } from "@/lib/social-plan";
import { requireAuth } from "@/lib/require-auth";

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const col = await svc.getCollection("social_plans");
    return NextResponse.json(await col.find({}).sort({ createdAt: -1 }).toArray());
  } catch (error: any) {
    console.error("Error fetching social plans:", error);
    return NextResponse.json({ error: "Failed to fetch social plans" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const plan = { ...blankPlan(), ...pickPlanFields(await request.json()) };
    const invalid = planError(plan);
    if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

    const col = await svc.getCollection("social_plans");
    const last = await col.findOne({}, { sort: { createdAt: -1 } });
    const now = new Date();
    const doc = {
      ...plan,
      planId: generateQuotationId(last?.planId, `SMP-${now.getFullYear()}-`),
      createdAt: now,
      updatedAt: now,
      ...(await creator(auth)),
    };
    const { insertedId } = await col.insertOne(doc as any);
    return NextResponse.json({ ...doc, _id: insertedId }, { status: 201 });
  } catch (error: any) {
    console.error("Error creating social plan:", error);
    return NextResponse.json({ error: "Failed to create social plan" }, { status: 500 });
  }
}
