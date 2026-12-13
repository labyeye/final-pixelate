(async () => {})();
import { creator } from "@/lib/created-by";
import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";

export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(request.url);
    const slim = searchParams.get("slim") === "1";
    const projection: Record<string, 0 | 1> | undefined = slim
      ? { name: 1, email: 1, phone: 1, address: 1, city: 1, state: 1, pin: 1, gst: 1, gstin: 1, gstNumber: 1, businessName: 1, whatsapp_opt_in: 1, whatsapp_opted_in: 1, whatsapp_opt_in_time: 1, userId: 1, loginEmail: 1, logo: 1 }
      : undefined;
    let items: any[] = await svc.getClients(projection);
    const me = auth.decoded as any;
    if (me.role === "client") {
      items = items
        .filter((c: any) => me.clientId && String(c._id ?? c.id) === String(me.clientId))
        .map(({ metaAccessToken, notes, source, tags, ...c }: any) => c);
    }
    return NextResponse.json(items, {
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
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const { loginEmail, loginPassword, ...clientData } = body;

    const created = await svc.createClient({ ...clientData, ...(await creator(auth)) });
    const clientId = String(created._id ?? created.id);

    if (loginEmail && loginPassword) {
      const userPayload = {
        name: clientData.name,
        email: loginEmail,
        password: loginPassword,
        role: "client",
        clientId,
      };
      const createdUser = await svc.createUser(userPayload);

      const userId = String(createdUser._id ?? createdUser.id);
      await svc.updateById("clients", clientId, { userId, loginEmail });
      return NextResponse.json(
        { ...created, userId, loginEmail },
        { status: 201 },
      );
    }

    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
}
