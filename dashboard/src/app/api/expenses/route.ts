import { pageOf, withMore } from "@/lib/page-of";
import { NextRequest, NextResponse } from "next/server";
import { creator } from "@/lib/created-by";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";
import { logger, withApiLogging } from "@/lib/logger";

export const GET = withApiLogging("expenses", async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { skip, limit } = pageOf(request);
    const col = await svc.getCollection("expenses");
    const items = await col.find().sort({ date: -1, createdAt: -1, _id: -1 }).skip(skip).limit(limit).toArray();
    return withMore(NextResponse.json(items), items.length, limit);
  } catch (e: any) {
    logger.error("expenses", "list_failed", { error: e });
    return NextResponse.json(
      { error: e.message || "Failed to fetch expenses" },
      { status: 500 },
    );
  }
});

export const POST = withApiLogging("expenses", async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const col = await svc.getCollection("expenses");
    const doc = {
      ...body,
      amount: Number(body.amount || 0),
      date: body.date || new Date().toISOString().slice(0, 10),
      createdAt: new Date(),
      ...(await creator(auth)),
    };
    const res = await col.insertOne(doc);
    logger.info("expenses", "created", {
      userId: String((auth.decoded as any)?.id || (auth.decoded as any)?.sub || ""),
      meta: { id: res.insertedId.toString(), category: doc.category, amount: doc.amount },
    });
    return NextResponse.json({ ...doc, _id: res.insertedId }, { status: 201 });
  } catch (e: any) {
    logger.error("expenses", "create_failed", { error: e });
    return NextResponse.json(
      { error: e.message || "Failed to create expense" },
      { status: 500 },
    );
  }
});
