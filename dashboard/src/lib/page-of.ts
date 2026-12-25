import { NextResponse } from "next/server";

/** ?skip=&limit= for a list route. Without them limit is 0, which MongoDB reads as "everything". */
export function pageOf(request: Request) {
  const sp = new URL(request.url).searchParams;
  const num = (key: string, max: number) => Math.min(Math.max(parseInt(sp.get(key) ?? "") || 0, 0), max);
  return { skip: num("skip", 1_000_000), limit: num("limit", 500) };
}

/** Tells lib/load-list.ts that another part is waiting. */
export function withMore<R extends NextResponse>(response: R, found: number, limit: number): R {
  if (limit && found === limit) response.headers.set("x-more", "1");
  return response;
}
