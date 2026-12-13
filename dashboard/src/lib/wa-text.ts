import * as svc from "@/lib/services";
import { getDb } from "@/lib/mongodb";
import { logWaSent, renderTemplate } from "@/lib/wa-log";

export type StageTemplate = "invoice_due" | "payment_verified" | "payment_rejected" | "ready_for_testing" | "changes_noted" | "project_approved";

/**
 * WhatsApp a client about a project stage. Sends the approved template with {{1}} = client name and
 * {{2}}.. = vars; if that fails (not approved yet) or no template is given, sends the plain text,
 * which Meta delivers only if they messaged us in the last 24h. Returns false when nothing went.
 */
export async function tellClient(clientId: string, text: string, template?: StageTemplate, vars: Array<string | number> = []): Promise<boolean> {
  const { META_ACCESS_TOKEN: token, WHATSAPP_PHONE_NUMBER_ID: id } = process.env;
  const client: any = clientId ? await svc.findById("clients", clientId) : null;
  let to = String(client?.phone || client?.whatsapp || "").replace(/\D/g, "");
  if (to.length === 10) to = "91" + to;
  if (!token || !id || !to || client?.whatsapp_opted_in === false) return false;
  const name = String(client.name || "there");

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
      await logWaSent({ phone: to, messageId: sent.wamid, contactName: name, templateName: template, message: await renderTemplate(template, parameters) });
      return true;
    }
  }

  const sent = await send({ type: "text", text: { body: text } });
  if (!sent) return false;
  await logWaSent({ phone: to, messageId: sent.wamid, contactName: name, message: text });
  return true;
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
