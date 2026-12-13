import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { recordChange } from "@/lib/change-log";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/public/")) {
    const response = NextResponse.next();

    response.headers.set("Access-Control-Allow-Origin", "*");
    response.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type");
    response.headers.set(
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=600",
    );

    return response;
  }

  // Runs before the route handler, so the record is still in its old state here.
  await recordChange(request);
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
