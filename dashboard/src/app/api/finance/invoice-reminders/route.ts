import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";
import { writeAuditLog } from "@/lib/audit";

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "finance"]);
  if (auth.error) return auth.error;
  const body = await request.json().catch(() => ({}));
  const now = body.date ? new Date(body.date) : new Date();
  if (Number.isNaN(now.getTime())) {
    return NextResponse.json({ error: "Invalid reminder date" }, { status: 400 });
  }
  const invoices = await svc.getCollection("invoices");
  const dueInvoices = await invoices.find({
    status: { $nin: ["PAID", "CANCELLED", "CANCELED"] },
    dueDate: { $lte: new Date(now.getTime() + 3 * 86400000) },
  }).toArray();
  let sent = 0;
  let queued = 0;
  const EMAIL = process.env.EMAIL;
  const APP_PASSWORD = process.env.APP_PASSWORD;
  const transporter = EMAIL && APP_PASSWORD
    ? nodemailer.createTransport({ service: "gmail", auth: { user: EMAIL, pass: APP_PASSWORD } })
    : null;

  for (const invoice of dueInvoices) {
    const balance = Math.max(0, Number(invoice.amount || 0) - Number(invoice.paidAmount || 0) - Number(invoice.creditNoteAmount || 0));
    if (balance <= 0) continue;
    let client: any = null;
    if (invoice.clientId) client = await svc.findById("clients", String(invoice.clientId));
    const reminder = {
      at: now,
      dueDate: invoice.dueDate,
      balance,
      kind: invoice.dueDate && new Date(invoice.dueDate) < now ? "overdue" : "due-soon",
    };
    await invoices.updateOne(
      { _id: invoice._id },
      { $push: { reminders: reminder } as any, $set: { updatedAt: now } },
    );
    queued++;
    if (transporter && client?.email) {
      await transporter.sendMail({
        from: `"Pixelate Nest" <${EMAIL}>`,
        to: client.email,
        subject: `Payment reminder: ${invoice.invoiceNo || invoice.id}`,
        text: `Your balance of INR ${balance.toLocaleString("en-IN")} is due. Please make the payment.`,
      }).then(() => sent++);
    }
  }
  await writeAuditLog({
    actorId: String((auth.decoded as any).id),
    action: "invoice_reminder_run",
    entityType: "invoice",
    entityId: "batch",
    after: { queued, sent, at: now },
  });
  return NextResponse.json({ queued, sent });
}
