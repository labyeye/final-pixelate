import { pageOf, withMore } from "@/lib/page-of";
import { NextRequest, NextResponse } from "next/server";
import { creator } from "@/lib/created-by";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const page = pageOf(request);
    const items = await svc.getInventory(page);
    return withMore(NextResponse.json(items), items.length, page.limit);
  } catch (e: any) {
    console.error("Error fetching inventory", e);
    return NextResponse.json(
      { error: e.message || "Failed to fetch inventory" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const created = await svc.createInventory({ ...body, ...(await creator(auth)) });
    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    console.error("Error creating inventory", e);
    return NextResponse.json(
      { error: e.message || "Failed to create inventory" },
      { status: 500 },
    );
  }
}
