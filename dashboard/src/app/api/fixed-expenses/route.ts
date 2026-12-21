import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";
import { logger, withApiLogging } from "@/lib/logger";

export const GET = withApiLogging("fixed-expenses", async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const col = await svc.getCollection("fixedExpenses");
    const items = await col.find().sort({ createdAt: -1 }).toArray();
    return NextResponse.json(items);
  } catch (e: any) {
    logger.error("fixed-expenses", "list_failed", { error: e });
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
});

export const POST = withApiLogging("fixed-expenses", async function POST(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    if (!body.title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }
    const col = await svc.getCollection("fixedExpenses");
    const doc = {
      title: String(body.title).trim(),
      amount: Number(body.amount || 0),
      category: body.category || "miscellaneous",
      vendor: body.vendor || "",
      paymentMethod: body.paymentMethod || "",
      note: body.note || "",
      logo: typeof body.logo === "string" ? body.logo : "",
      active: body.active !== false,
      payments: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const res = await col.insertOne(doc);
    logger.info("fixed-expenses", "created", {
      userId: String((auth.decoded as any)?.id || (auth.decoded as any)?.sub || ""),
      meta: { id: res.insertedId.toString(), title: doc.title, amount: doc.amount, hasLogo: Boolean(doc.logo) },
    });
    return NextResponse.json(
      { ...doc, _id: res.insertedId },
      { status: 201 },
    );
  } catch (e: any) {
    logger.error("fixed-expenses", "create_failed", { error: e });
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
});
