import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

export async function GET(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const items = await svc.getUsers();
    const safeItems = items.map((item: any) => {
      const { password, totpSecret, backupCodes, unlockOtp, loginOtp, ...safe } = item;
      return safe;
    });
    return NextResponse.json(safeItems, {
      headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" },
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const created = await svc.createUser(body);
    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}
