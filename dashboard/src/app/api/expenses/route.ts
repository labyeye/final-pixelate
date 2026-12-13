import { NextRequest, NextResponse } from "next/server";
import { creator } from "@/lib/created-by";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const col = await svc.getCollection("expenses");
    const items = await col.find().sort({ date: -1, createdAt: -1 }).toArray();
    return NextResponse.json(items);
  } catch (e: any) {
    console.error("Error fetching expenses", e);
    return NextResponse.json(
      { error: e.message || "Failed to fetch expenses" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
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
    return NextResponse.json({ ...doc, _id: res.insertedId }, { status: 201 });
  } catch (e: any) {
    console.error("Error creating expense", e);
    return NextResponse.json(
      { error: e.message || "Failed to create expense" },
      { status: 500 },
    );
  }
}
