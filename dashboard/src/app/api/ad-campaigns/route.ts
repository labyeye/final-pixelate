import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

const CampaignSchema = z.object({
  clientId: z.string().min(1),
  platform: z.enum(["meta", "google", "linkedin", "youtube", "other"]),
  objective: z.string().trim().min(1),
  budget: z.coerce.number().finite().nonnegative().default(0),
  spend: z.coerce.number().finite().nonnegative().default(0),
  leads: z.coerce.number().int().nonnegative().default(0),
  revenue: z.coerce.number().finite().nonnegative().default(0),
  startDate: z.union([z.string(), z.date()]),
  endDate: z.union([z.string(), z.date()]).optional(),
  ownerId: z.string().optional(),
  status: z.enum(["draft", "active", "paused", "completed"]).default("draft"),
});

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "marketing", "staff", "account_manager"]);
  if (auth.error) return auth.error;
  const clientId = new URL(request.url).searchParams.get("clientId");
  const col = await svc.getCollection("ad_campaigns");
  const items = await col.find(clientId ? { clientId } : {}).sort({ createdAt: -1 }).toArray();
  return NextResponse.json(items);
}

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "marketing", "staff"]);
  if (auth.error) return auth.error;
  const parsed = CampaignSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid campaign", details: parsed.error.flatten() }, { status: 400 });
  const now = new Date();
  const doc = {
    ...parsed.data,
    ownerId: parsed.data.ownerId || String((auth.decoded as any).id),
    startDate: new Date(parsed.data.startDate),
    endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
    createdBy: String((auth.decoded as any).id),
    updatedBy: String((auth.decoded as any).id),
    createdAt: now,
    updatedAt: now,
  };
  const col = await svc.getCollection("ad_campaigns");
  const result = await col.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}
