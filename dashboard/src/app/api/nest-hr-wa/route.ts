import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import getDb from "@/lib/mongodb";
import { requireAuth } from "@/lib/require-auth";
import { productConfig, backendRoot } from "@/lib/product-config";
import { optedOutPhones } from "@/lib/wa-text";

// WhatsApp CRM of each product: campaigns + inbox, scoped to the accounts of the product named in `product` (default Nest HR).
// Reuses the shared `whatsapp_messages` collection (webhook already fills it); our sends are tagged with the product id.
// Campaigns of every product share one collection; rows without `product` are Nest HR's from before the others joined.
// ponytail: inbox groups the last 2000 messages in memory; move to an aggregation if volume grows.

const MSGS = "whatsapp_messages";
const CAMPAIGNS = "nesthr_wa_campaigns";
const MAX_RECIPIENTS = 250;
const l10 = (p: string) =>
  String(p ?? "")
    .replace(/\D/g, "")
    .slice(-10);
const full = (p: string) => {
  const d = String(p ?? "").replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d;
};

async function graph(payload: object) {
  const { META_ACCESS_TOKEN: token, WHATSAPP_PHONE_NUMBER_ID: id } =
    process.env;
  if (!token || !id) throw new Error("WhatsApp credentials not configured");
  const res = await fetch(
    `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v21.0"}/${id}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
      signal: AbortSignal.timeout(15000),
    },
  );
  const j: any = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(j?.error?.message ?? `WhatsApp error ${res.status}`);
  return j.messages?.[0]?.id as string;
}

async function accountsOf(product: string): Promise<any[]> {
  const p = productConfig(product);
  if (!p?.url || !p.secret) return [];
  const res = await fetch(`${backendRoot(p.url)}/api/crm/accounts`, {
    headers: { "x-api-key": p.secret },
    cache: "no-store",
  });
  const j: any = await res.json().catch(() => ({}));
  return j.accounts ?? [];
}

const fill = (t: string, v: Record<string, string>) =>
  String(t ?? "").replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  const q = new URL(req.url).searchParams;
  const view = q.get("view");
  const product = q.get("product") ?? "hrms";
  if (!productConfig(product)) return NextResponse.json({ error: "Unknown product" }, { status: 400 });
  const db = await getDb();

  if (view === "campaigns") {
    const list = await db
      .collection(CAMPAIGNS)
      .find({ product: product === "hrms" ? { $in: ["hrms", null] } : product })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();
    if (!list.length) return NextResponse.json({ campaigns: [] });

    // Two queries for the whole list: message counts per campaign, and each phone's latest reply.
    const oldest = list[list.length - 1].createdAt; // list is sorted newest first
    const [counts, replies] = await Promise.all([
      db
        .collection(MSGS)
        .aggregate([
          { $match: { campaignId: { $in: list.map((c) => String(c._id)) } } },
          { $group: { _id: { campaign: "$campaignId", status: "$status" }, n: { $sum: 1 } } },
        ])
        .toArray(),
      db
        .collection(MSGS)
        .aggregate([
          {
            $match: {
              messageType: "received",
              timestamp: { $gte: oldest },
              phone: { $in: [...new Set(list.flatMap((c) => (c.phones ?? []).map(full)))] },
            },
          },
          { $group: { _id: "$phone", last: { $max: "$timestamp" } } },
        ])
        .toArray(),
    ]);
    const lastReply = new Map(replies.map((r) => [r._id, r.last]));

    const out = [];
    for (const c of list) {
      const id = String(c._id);
      const by: Record<string, number> = {};
      for (const g of counts) if (g._id.campaign === id) by[g._id.status] = g.n;
      const replied = [...new Set<string>((c.phones ?? []).map(full))].filter(
        (phone) => lastReply.has(phone) && lastReply.get(phone) >= c.createdAt,
      ).length;
      out.push({
        id,
        name: c.name,
        kind: c.kind,
        template: c.templateName,
        text: c.text,
        createdAt: c.createdAt,
        total: c.total,
        skipped: c.skipped,
        failed: c.failed + (by.failed ?? 0),
        delivered: (by.delivered ?? 0) + (by.read ?? 0),
        read: by.read ?? 0,
        replied,
      });
    }
    return NextResponse.json({ campaigns: out });
  }

  const accounts = await accountsOf(product);
  const known = new Map(
    accounts.filter((a) => a.phone).map((a) => [l10(a.phone), a]),
  );

  if (view === "inbox") {
    const msgs = await db
      .collection(MSGS)
      .find({})
      .sort({ timestamp: -1 })
      .limit(2000)
      .toArray();
    const convo = new Map<string, any>();
    for (const m of msgs) {
      const k = l10(m.phone);
      if (!known.has(k) && m.product !== product) continue;
      let c = convo.get(k);
      if (!c) {
        const a = known.get(k);
        c = {
          phone: full(m.phone),
          name: a?.name ?? m.contactName ?? m.phone,
          accountStatus: a?.status,
          plan: a?.plan,
          lastMessage: m.message,
          lastType: m.messageType,
          lastTimestamp: m.timestamp,
          unread: 0,
        };
        convo.set(k, c);
      }
      if (m.messageType === "received" && !m.seenAt) c.unread++;
    }
    return NextResponse.json({ conversations: [...convo.values()] });
  }

  if (view === "thread") {
    const k = l10(q.get("phone") ?? "");
    if (k.length < 10)
      return NextResponse.json({ error: "phone required" }, { status: 400 });
    const messages = await db
      .collection(MSGS)
      .find({ phone: { $regex: `${k}$` } })
      .sort({ timestamp: 1 })
      .limit(300)
      .toArray();
    const lastIn = [...messages]
      .reverse()
      .find((m) => m.messageType === "received");
    return NextResponse.json({
      messages,
      windowOpen:
        !!lastIn &&
        Date.now() - new Date(lastIn.timestamp).getTime() < 24 * 3600 * 1000,
    });
  }

  return NextResponse.json({ error: "unknown view" }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  const b = await req.json().catch(() => ({}));
  const product = String(b.product ?? "hrms");
  const label = productConfig(product)?.label;
  if (!label) return NextResponse.json({ error: "Unknown product" }, { status: 400 });
  const db = await getDb();

  if (b.action === "seen") {
    await db
      .collection(MSGS)
      .updateMany(
        {
          phone: { $regex: `${l10(b.phone)}$` },
          messageType: "received",
          seenAt: { $exists: false },
        },
        { $set: { seenAt: new Date() } },
      );
    return NextResponse.json({ success: true });
  }

  if (b.action === "reply") {
    const text = String(b.text ?? "").trim();
    if (!text || l10(b.phone).length < 10)
      return NextResponse.json(
        { error: "phone and text required" },
        { status: 400 },
      );
    try {
      const messageId = await graph({
        to: full(b.phone),
        type: "text",
        text: { body: text },
      });
      const now = new Date();
      await db
        .collection(MSGS)
        .insertOne({
          phone: full(b.phone),
          contactName: b.name,
          messageType: "sent",
          message: text,
          status: "sent",
          messageId,
          product,
          timestamp: now,
          createdAt: now,
          updatedAt: now,
        } as any);
      return NextResponse.json({ success: true });
    } catch (e: any) {
      return NextResponse.json(
        {
          error: /24|window|re-engage/i.test(e.message)
            ? "24-hour window closed: customer must reply first, or send an approved template."
            : e.message,
        },
        { status: 422 },
      );
    }
  }

  if (b.action === "campaign") {
    const {
      name,
      kind,
      templateName,
      templateBody = "",
      language = "en",
      params = [],
      text = "",
      recipients = [],
    } = b;
    if (!name || !Array.isArray(recipients) || !recipients.length)
      return NextResponse.json(
        { error: "name and recipients required" },
        { status: 400 },
      );
    if (recipients.length > MAX_RECIPIENTS)
      return NextResponse.json(
        { error: `Max ${MAX_RECIPIENTS} recipients per campaign` },
        { status: 400 },
      );
    if (kind === "template" ? !templateName : !String(text).trim())
      return NextResponse.json({ error: "message is empty" }, { status: 400 });

    const optedOut = await optedOutPhones(db);
    const now = new Date();
    const ins = await db
      .collection(CAMPAIGNS)
      .insertOne({
        product,
        name,
        kind,
        templateName: templateName ?? null,
        text: kind === "text" ? text : null,
        createdAt: now,
        createdBy: (auth.decoded as any)?.email ?? null,
        total: 0,
        skipped: 0,
        failed: 0,
        phones: [],
      } as any);
    const campaignId = String(ins.insertedId);
    let sent = 0,
      failed = 0,
      skipped = 0;
    const errors: string[] = [],
      phones: string[] = [];

    // Answer at once; the loop keeps running on this (long-lived) server and updates the campaign row as it goes,
    // so slow sends / proxy timeouts never leave the page hanging.
    const run = async () => {
    for (const r of recipients) {
      const to = full(r.phone);
      if (!/^\d{11,15}$/.test(to) || optedOut.has(l10(to))) {
        skipped++;
        continue;
      }
      const vars: Record<string, string> = {
        name: r.name ?? "",
        company: r.name ?? "",
        plan: r.plan ?? "",
        validTill: r.validTill ?? "",
        status: r.status ?? "",
        email: r.email ?? "",
      };
      try {
        const body =
          kind === "template"
            ? {
                type: "template",
                template: {
                  name: templateName,
                  language: { code: language },
                  components: params.length
                    ? [
                        {
                          type: "body",
                          parameters: params.map((p: string) => ({
                            type: "text",
                            text: fill(p, vars) || "-",
                          })),
                        },
                      ]
                    : [],
                },
              }
            : { type: "text", text: { body: fill(text, vars) } };
        const messageId = await graph({ to, ...body });
        sent++;
        phones.push(to);
        await db
          .collection(MSGS)
          .insertOne({
            phone: to,
            contactName: r.name,
            messageType: "sent",
            message:
              kind === "template"
                ? templateBody
                  ? templateBody.replace(/\{\{(\d+)\}\}/g, (_: string, n: string) => fill(params[Number(n) - 1] ?? "", vars))
                  : `Template: ${templateName}`
                : fill(text, vars),
            templateName: templateName ?? null,
            status: "sent",
            messageId,
            campaignId,
            product,
            timestamp: new Date(),
            createdAt: new Date(),
            updatedAt: new Date(),
          } as any);
      } catch (e: any) {
        failed++;
        if (errors.length < 5) errors.push(`${r.name ?? to}: ${e.message}`);
      }
      await db.collection(CAMPAIGNS).updateOne({ _id: ins.insertedId }, { $set: { total: sent, failed, skipped, phones, errors } });
      await new Promise((ok) => setTimeout(ok, 250));
    }
    await db.collection(CAMPAIGNS).updateOne({ _id: ins.insertedId }, { $set: { total: sent, failed, skipped, phones, errors, done: true } });
    };
    run().catch((e) => console.error("[nest-hr-wa] campaign failed:", e));
    return NextResponse.json({ success: true, started: true, queued: recipients.length });
  }

  if (b.action === "email") {
    const { name, subject, body = "", recipients = [] } = b;
    const { EMAIL, APP_PASSWORD } = process.env;
    if (!EMAIL || !APP_PASSWORD) return NextResponse.json({ error: "EMAIL / APP_PASSWORD not configured" }, { status: 500 });
    if (!name || !String(subject ?? "").trim() || !String(body).trim() || !recipients.length) return NextResponse.json({ error: "name, subject, body and recipients required" }, { status: 400 });
    if (recipients.length > MAX_RECIPIENTS) return NextResponse.json({ error: `Max ${MAX_RECIPIENTS} recipients per campaign` }, { status: 400 });
    const esc = (t: string) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" } as any)[c]);
    const mail = nodemailer.createTransport({ service: "gmail", auth: { user: EMAIL, pass: APP_PASSWORD } });
    let sent = 0, failed = 0, skipped = 0;
    const errors: string[] = [];
    for (const r of recipients) {
      if (!/^\S+@\S+\.\S+$/.test(String(r.email ?? ""))) { skipped++; continue; }
      const vars: Record<string, string> = { name: r.name ?? "", company: r.name ?? "", plan: r.plan ?? "", validTill: r.validTill ?? "", status: r.status ?? "", email: r.email };
      const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto"><div style="background:#024BAB;color:#fff;padding:16px 20px;font-weight:bold">${label}</div><div style="padding:20px;font-size:15px;line-height:1.6;color:#222">${esc(fill(body, vars)).replace(/\n/g, "<br>")}</div><div style="padding:12px 20px;font-size:12px;color:#888">Pixelate Nest · Reply to this email if you no longer wish to receive updates.</div></div>`;
      try {
        await mail.sendMail({ from: `Pixelate Nest <${EMAIL}>`, to: r.email, subject: fill(subject, vars), html });
        sent++;
      } catch (e: any) {
        failed++; if (errors.length < 5) errors.push(`${r.email}: ${e.message}`);
      }
      await new Promise((ok) => setTimeout(ok, 300));
    }
    // ponytail: Gmail caps ~500 mails/day; switch to a transactional provider (SES/Resend) for bigger volume.
    await db.collection(CAMPAIGNS).insertOne({ product, name, kind: "email", channel: "email", templateName: null, text: subject, createdAt: new Date(), createdBy: (auth.decoded as any)?.email ?? null, total: sent, skipped, failed, phones: [] } as any);
    return NextResponse.json({ success: true, sent, failed, skipped, errors });
  }

  return NextResponse.json({ error: "unknown action" }, { status: 400 });
}
