(async () => {})();
import { pageOf, withMore } from "@/lib/page-of";
import { creator } from "@/lib/created-by";
import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { welcomeNewClient } from "@/lib/client-welcome";
import { requireAuth } from "@/lib/require-auth";

export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(request.url);
    const slim = searchParams.get("slim") === "1";
    // ?slim=names leaves out the logos, which are the heavy part
    const projection: Record<string, 0 | 1> | undefined = searchParams.get("slim") === "names" ? { id: 1, name: 1, createdAt: 1 } : slim
      ? { name: 1, email: 1, phone: 1, address: 1, city: 1, state: 1, pin: 1, gst: 1, gstin: 1, gstNumber: 1, businessName: 1, whatsapp_opt_in: 1, whatsapp_opted_in: 1, whatsapp_opt_in_time: 1, userId: 1, loginEmail: 1, logo: 1 }
      : undefined;
    const me = auth.decoded as any;
    // a client login sees only its own row, picked below, so it reads in one part
    const page = me.role === "client" ? { skip: 0, limit: 0 } : pageOf(request);
    let items: any[] = await svc.getClients(projection, page);
    if (me.role === "client") {
      items = items
        .filter((c: any) => me.clientId && String(c._id ?? c.id) === String(me.clientId))
        .map(({ metaAccessToken, notes, source, tags, ...c }: any) => c);
    }
    return withMore(NextResponse.json(items, {
      headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" },
    }), items.length, page.limit);
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    // skipWelcome: a prospect added from a quotation gets no login or mail until the quotation is approved
    const { loginEmail, loginPassword, skipWelcome, ...clientData } = body;

    const created = await svc.createClient({ ...clientData, ...(await creator(auth)) });
    const clientId = String(created._id ?? created.id);

    const welcome = skipWelcome ? {} : await welcomeNewClient({ ...created, _id: clientId }, loginEmail, loginPassword);
    return NextResponse.json({ ...created, ...welcome }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}
