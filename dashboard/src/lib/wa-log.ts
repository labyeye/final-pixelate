import getDb from "@/lib/mongodb";

export type FeedbackFor = { kind: "booking" | "payment"; refId: string; about: string; clientId: string };

type Param = { type?: string; parameter_name?: string; text?: string };

/** Fill a template's stored body text ({{name}} or {{1}}) with the params that were sent. */
export async function renderTemplate(templateName: string, params: Param[]): Promise<string> {
  try {
    const db = await getDb();
    const t: any = await db.collection("whatsapp_templates").findOne({ name: templateName });
    if (!t?.body) return params.map((p) => p.text).filter(Boolean).join(" | ");
    const fill = (s: string) =>
      s.replace(/\{\{\s*([\w]+)\s*\}\}/g, (m, k) =>
        (/^\d+$/.test(k) ? params[Number(k) - 1]?.text : params.find((p) => p.parameter_name === k)?.text) ?? m,
      );
    return [t.headerText && fill(t.headerText), fill(t.body), t.footer].filter(Boolean).join("\n\n");
  } catch {
    return params.map((p) => p.text).filter(Boolean).join(" | ");
  }
}

/**
 * Save an outgoing WhatsApp message so the dashboard log shows exactly what was sent.
 * Upsert by wamid: the webhook's "sent" event may arrive first with a generic text.
 */
export async function logWaSent(m: {
  phone: string;
  messageId?: string | null;
  message: string;
  contactName?: string | null;
  templateName?: string | null;
  attachment?: string | null;
  quotationId?: string | null;
  /** Set on a feedback request, so the answer can be tied back to it. */
  feedbackFor?: FeedbackFor;
}) {
  try {
    const db = await getDb();
    const now = new Date();
    const doc = {
      phone: m.phone.replace(/\D/g, ""),
      message: m.message,
      contactName: m.contactName ?? null,
      templateName: m.templateName ?? null,
      attachment: m.attachment ?? null,
      updatedAt: now,
      ...(m.quotationId && { quotationId: m.quotationId }),
      ...(m.feedbackFor && { feedbackFor: m.feedbackFor }),
    };
    const onInsert = { messageType: "sent", status: "sent", timestamp: now, createdAt: now };
    if (m.messageId) {
      await db.collection("whatsapp_messages").updateOne(
        { messageId: m.messageId },
        { $set: doc, $setOnInsert: { ...onInsert, messageId: m.messageId } },
        { upsert: true },
      );
    } else {
      await db.collection("whatsapp_messages").insertOne({ ...doc, ...onInsert, messageId: null });
    }
  } catch (e) {
    console.error("[wa-log] failed to save sent message:", e);
  }
}
