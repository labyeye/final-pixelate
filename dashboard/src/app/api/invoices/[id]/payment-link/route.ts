import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  const auth = requireRole(request, ["admin", "finance", "staff"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const invoice = await svc.findById("invoices", id);
  if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  const token = crypto.randomBytes(24).toString("hex");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const col = await svc.getCollection("payment_links");
  await col.insertOne({
    token,
    invoiceId: String(invoice._id),
    clientId: invoice.clientId ? String(invoice.clientId) : null,
    expiresAt,
    createdBy: String((auth.decoded as any).id),
    createdAt: now,
  });
  const base = (process.env.NEXT_PUBLIC_APP_URL || process.env.WEBSITE_URL || "").replace(/\/$/, "");
  const url = base ? `${base}/pay/${token}` : `/pay/${token}`;
  return NextResponse.json({ url, token, expiresAt });
}
