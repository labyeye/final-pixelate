import { NextRequest, NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { recordPayment, PaymentError } from "@/lib/payments";
import { askFeedback } from "@/lib/client-feedback";
import { requireRole } from "@/lib/require-auth";
import { z } from "zod";

const PaymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.coerce.number().finite().positive(),
  date: z.union([z.string(), z.date()]).optional(),
  mode: z.string().optional(),
  remarks: z.string().optional(),
}).passthrough();

export async function POST(req: NextRequest) {
  const auth = requireRole(req, ["admin", "finance"]);
  if (auth.error) return auth.error;
  try {
    const parsed = PaymentSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const { invoiceId, amount, date, mode, remarks } = parsed.data;

    const { newStatus, newPaid, invoice } = await recordPayment({ invoiceId, amount, date, mode, remarks }, String((auth.decoded as any).id));

    // an old payment entered late is bookkeeping: do not message the client about it
    const isRecent = !date || Date.now() - new Date(date).getTime() < 2 * 864e5;
    const feedbackAsked = isRecent && (await askFeedback({ kind: "payment", refId: invoiceId, about: `our work so far (invoice ${(invoice as any).invoiceNo || invoiceId})`, clientId: String(invoice.clientId || "") }));

    return NextResponse.json({ success: true, newStatus, newPaid, feedbackAsked });
  } catch (error: any) {
    if (error instanceof PaymentError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Payment error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process payment" },
      { status: 500 },
    );
  }
}
