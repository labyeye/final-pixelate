import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import * as svc from "@/lib/services";
import { getInvoicePaymentSummary } from "@/lib/invoice-payments";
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
  const open = await invoices.find({ status: { $nin: ["PAID", "CANCELLED", "CANCELED", "DRAFT"] } }).toArray();
  // dueDate is stored as a string or a Date, so compare here
  const dueInvoices = open.filter((i: any) => i.dueDate && new Date(i.dueDate).getTime() <= now.getTime() + 3 * 86400000);
  let sent = 0;
  let queued = 0;
  const EMAIL = process.env.EMAIL;
  const APP_PASSWORD = process.env.APP_PASSWORD;
  const transporter = EMAIL && APP_PASSWORD
    ? nodemailer.createTransport({ service: "gmail", auth: { user: EMAIL, pass: APP_PASSWORD } })
    : null;

  const clientsById = await svc.findManyByIds("clients", dueInvoices.map((i: any) => String(i.clientId || "")));

  for (const invoice of dueInvoices) {
    const balance = Math.max(0, getInvoicePaymentSummary(invoice as any).due - Number(invoice.creditNoteAmount || 0));
    // one reminder per invoice per day
    if ((invoice.reminders || []).some((r: any) => new Date(r.at).toDateString() === now.toDateString())) continue;
    if (balance <= 0) continue;
    const client: any = clientsById.get(String(invoice.clientId)) ?? null;
    const reminder = {
      at: now,
      dueDate: invoice.dueDate,
      balance,
      kind: invoice.dueDate && new Date(invoice.dueDate) < now ? "overdue" : "due-soon",
    };
    if (transporter && client?.email) {
      try {
        await transporter.sendMail({
          from: `"Pixelate Nest" <${EMAIL}>`,
          to: client.email,
          subject: `Payment reminder: ${invoice.invoiceNo || invoice.id}`,
          text: `Your balance of INR ${balance.toLocaleString("en-IN")} is due. Please make the payment.`,
        });
        sent++;
      } catch (e) {
        console.error("[invoice-reminders] send failed:", invoice.invoiceNo, e);
        continue; // not recorded, so the next run tries again
      }
    }
    // Saved right after each mail, so a crash halfway never mails the same person twice.
    await invoices.updateOne(
      { _id: invoice._id },
      { $push: { reminders: reminder } as any, $set: { updatedAt: now } },
    );
    queued++;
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
