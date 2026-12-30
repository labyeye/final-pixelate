import type { Db } from "mongodb";
import * as svc from "@/lib/services";
import { getDb } from "@/lib/mongodb";
import { logWaSent, renderTemplate, type FeedbackFor } from "@/lib/wa-log";

export type StageTemplate = "invoice_due" | "payment_verified" | "payment_rejected" | "ready_for_testing" | "changes_noted" | "project_approved" | "demo_shoot_confirmed" | "feedback_request"
  | "shoot_reminder" | "shoot_reminder_team" | "shoot_assigned_team" | "shoot_unassigned_team" | "quotation_followup" | "payment_reminder";

type SendOptions = { buttons?: string[]; feedbackFor?: FeedbackFor };

/**
 * WhatsApp a client about a project stage. Sends the approved template with {{1}} = client name and
 * {{2}}.. = vars; if that fails (not approved yet) or no template is given, sends the plain text,
 * which Meta delivers only if they messaged us in the last 24h. Returns false when nothing went.
 */
export async function tellClient(clientId: string, text: string, template?: StageTemplate, vars: Array<string | number> = [], options: SendOptions = {}): Promise<boolean> {
  const client: any = clientId ? await svc.findById("clients", clientId) : null;
  if (!client || client.whatsapp_opted_in === false) return false;
  return tellPhone({ name: client.name, phone: client.phone || client.whatsapp }, text, template, vars, options);
}

/** Same as tellClient, for anyone with a phone number (team members have no client record). */
export async function tellPhone(person: { name?: string; phone?: string }, text: string, template?: StageTemplate, vars: Array<string | number> = [], { buttons, feedbackFor }: SendOptions = {}): Promise<boolean> {
  const { META_ACCESS_TOKEN: token, WHATSAPP_PHONE_NUMBER_ID: id } = process.env;
  let to = String(person.phone || "").replace(/\D/g, "");
  if (to.length === 10) to = "91" + to;
  if (!token || !id || !to) return false;
  const name = String(person.name || "there");

  const send = async (body: object) => {
    const r = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v21.0"}/${id}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to, ...body }),
    });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok) console.warn("[wa-stage]", template || "text", j?.error?.message || r.status);
    return r.ok ? { wamid: j?.messages?.[0]?.id as string | undefined } : null;
  };

  if (template) {
    // template variables may not contain line breaks
    const parameters = [name, ...vars].map((v) => ({ type: "text", text: String(v).replace(/\s+/g, " ").trim() || "-" }));
    const synced: any = await (await getDb()).collection("whatsapp_templates").findOne({ name: template });
    const sent = await send({ type: "template", template: { name: template, language: { code: synced?.language || "en" }, components: [{ type: "body", parameters }] } });
    if (sent) {
      await logWaSent({ phone: to, messageId: sent.wamid, contactName: name, templateName: template, message: await renderTemplate(template, parameters), feedbackFor });
      return true;
    }
  }

  const sent = await send(
    buttons
      ? { type: "interactive", interactive: { type: "button", body: { text }, action: { buttons: buttons.map((title) => ({ type: "reply", reply: { id: title, title } })) } } }
      : { type: "text", text: { body: text } },
  );
  if (!sent) return false;
  await logWaSent({ phone: to, messageId: sent.wamid, contactName: name, message: text, feedbackFor });
  return true;
}

const OPT_OUT = /^\s*(stop|unsubscribe|cancel|opt out|optout|quit|end)\s*$/i;

/** Last 10 digits of everyone who ever replied STOP. */
export async function optedOutPhones(db: Db): Promise<Set<string>> {
  const rows = await db.collection("whatsapp_messages").find({ messageType: "received", message: { $regex: OPT_OUT } }).project({ phone: 1 }).toArray();
  return new Set(rows.map((m) => String(m.phone ?? "").replace(/\D/g, "").slice(-10)));
}

/** "Your invoice is ready" for invoices the system raises itself. Never throws. */
export async function tellInvoiceDue(clientId: string, invoiceNo: string, amount: number) {
  const rs = amount.toLocaleString("en-IN");
  return tellClient(
    clientId,
    `Invoice ${invoiceNo} of Rs.${rs} is ready. Please pay and upload the payment screenshot in your client dashboard.\n\n— Pixelate Nest`,
    "invoice_due",
    [invoiceNo, rs],
  ).catch(() => false);
}
