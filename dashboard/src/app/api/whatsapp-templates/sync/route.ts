import { invalidateCached } from "@/lib/cached-data";
import { requireAuth } from "@/lib/require-auth";
import { NextResponse } from "next/server";
import getDb from "@/lib/mongodb";

const COLLECTION = "whatsapp_templates";

export async function GET(req: Request) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  const accessToken = process.env.META_ACCESS_TOKEN;
  const wabaId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
  const apiVersion = process.env.WHATSAPP_API_VERSION ?? "v21.0";

  const missing: string[] = [];
  if (!accessToken) missing.push("META_ACCESS_TOKEN");
  if (!wabaId) missing.push("WHATSAPP_BUSINESS_ACCOUNT_ID");
  if (missing.length > 0) {
    return NextResponse.json(
      {
        error: `Missing in .env: ${missing.join(", ")}. Add the value(s) and restart the dev server.`,
      },
      { status: 500 },
    );
  }

  let metaTemplates: any[] = [];
  try {
    const url = `https://graph.facebook.com/${apiVersion}/${wabaId}/message_templates?limit=100&fields=name,status,category,language,components,id`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const json = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            (json?.error?.message ?? "Meta API error") +
            " — Check WHATSAPP_BUSINESS_ACCOUNT_ID and token permissions.",
        },
        { status: 422 },
      );
    }

    metaTemplates = json?.data ?? [];
  } catch (err: any) {
    return NextResponse.json(
      { error: "Network error contacting Meta API: " + err.message },
      { status: 502 },
    );
  }

  const db = await getDb();

  const ops = metaTemplates.map((t: any) => {
    const headerComp = (t.components ?? []).find(
      (c: any) => c.type === "HEADER",
    );
    const bodyComp = (t.components ?? []).find((c: any) => c.type === "BODY");
    const footerComp = (t.components ?? []).find(
      (c: any) => c.type === "FOOTER",
    );
    const buttonsComp = (t.components ?? []).find(
      (c: any) => c.type === "BUTTONS",
    );

    const update = {
      name: t.name,
      category: t.category ?? "UTILITY",
      language: t.language ?? "en_US",
      headerType: headerComp?.format ?? "NONE",
      headerText: headerComp?.text ?? null,
      body: bodyComp?.text ?? "",
      footer: footerComp?.text ?? null,
      buttons: buttonsComp?.buttons ?? [],
      status: t.status ?? "UNKNOWN",
      metaTemplateId: t.id ?? null,
      syncedFromMeta: true,
      updatedAt: new Date(),
    };

    return {
      updateOne: {
        filter: { name: t.name },
        update: {
          $set: update,
          $setOnInsert: {
            variables: [],
            notes: null,
            submittedAt: null,
            approvedAt: null,
            rejectedReason: null,
            createdAt: new Date(),
          },
        },
        upsert: true,
      },
    };
  });

  const result = ops.length ? await db.collection(COLLECTION).bulkWrite(ops) : null;
  invalidateCached(COLLECTION);
  const upserted = (result?.upsertedCount ?? 0) + (result?.modifiedCount ?? 0);
  const skipped = ops.length - upserted;

  return NextResponse.json({
    success: true,
    total: metaTemplates.length,
    upserted,
    skipped,
  });
}
