import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as svc from "@/lib/services";
import { requireRole, requireAuth } from "@/lib/require-auth";

const ContentSchema = z.object({
  clientId: z.string().optional(),
  platform: z.enum(["instagram", "facebook", "linkedin", "youtube", "x", "website"]),
  type: z.enum(["post", "reel", "story", "blog", "ad"]),
  caption: z.string().optional(),
  assetUrl: z.string().optional(),
  scheduledAt: z.union([z.string(), z.date()]).optional(),
  publishedAt: z.union([z.string(), z.date()]).optional(),
  status: z.enum(["planned", "draft", "scheduled", "published", "cancelled"]).default("planned"),
  assigneeId: z.string().optional(),
  metrics: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
}).passthrough();

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("clientId");
  const status = searchParams.get("status");
  const query: Record<string, string> = {};
  if (clientId) query.clientId = clientId;
  if (status) query.status = status;
  const col = await svc.getCollection("content_items");
  return NextResponse.json(await col.find(query).sort({ scheduledAt: 1 }).toArray());
}

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "marketing", "staff"]);
  if (auth.error) return auth.error;
  const parsed = ContentSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid content item", details: parsed.error.flatten() }, { status: 400 });
  const now = new Date();
  const doc = {
    ...parsed.data,
    scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
    publishedAt: parsed.data.publishedAt ? new Date(parsed.data.publishedAt) : null,
    createdBy: String((auth.decoded as any).id),
    updatedBy: String((auth.decoded as any).id),
    createdAt: now,
    updatedAt: now,
  };
  const col = await svc.getCollection("content_items");
  const result = await col.insertOne(doc);
  return NextResponse.json({ ...doc, _id: result.insertedId }, { status: 201 });
}
