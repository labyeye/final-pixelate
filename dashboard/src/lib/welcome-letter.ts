import nodemailer from "nodemailer";
import * as svc from "@/lib/services";
import { generateAgreementPdf, type AgreementBlock } from "@/lib/agreement-pdf";
import { SIGNATORY } from "@/lib/agreement-templates";
import { priceRows, quotationTotal } from "@/lib/quotation-total";
import { logWaSent, renderTemplate } from "@/lib/wa-log";
import { getDb } from "@/lib/mongodb";

export type LetterChannel = "email" | "whatsapp";

const rs = (n: number) => `Rs. ${n.toLocaleString("en-IN")}`;
const list = (items: unknown[] | undefined) => (items || []).map((x) => String(x || "").trim()).filter(Boolean);

/** Welcome letter on the company letterhead, filled from the accepted quotation. */
export async function welcomeLetterPdf(quote: any, client: any) {
  const name = client?.contactPerson || client?.name || quote.clientName || "Client";
  const project = quote.title || "your project";
  const total = quotationTotal(quote);
  const blocks: AgreementBlock[] = [];
  const heading = (text: string) => blocks.push({ type: "space", size: 6 }, { type: "kv", label: text, value: "" });
  const section = (title: string, items: string[]) => {
    if (!items.length) return;
    heading(title);
    blocks.push({ type: "bullets", items });
  };

  blocks.push({ type: "p", text: `Welcome to the Pixelate Nest family. Thank you for choosing us for ${project}. This letter records what we have agreed and what happens next, so that both of us start on the same page.` });
  blocks.push({ type: "kv", label: "Project", value: project });
  if (quote.quoteId) blocks.push({ type: "kv", label: "Quotation", value: String(quote.quoteId) });
  if (total > 0) blocks.push({ type: "kv", label: "Project value", value: rs(total) });
  blocks.push({ type: "kv", label: "Payment terms", value: String(quote.paymentTerms || "").trim() || "50% advance to begin, 50% on completion" });

  section("Services", list((quote.services || []).map((s: any) => s.serviceName)));
  section("Deliverables", list(quote.deliverables));
  section("Modules", list((quote.modules || []).map((m: any) => m.moduleName)));
  if (total > 0 && priceRows(quote).length > 1) section("Price break-up", priceRows(quote).map((r) => `${r.name}: ${rs(r.amount)}`));
  section("Timeline", (quote.timeline || []).filter((t: any) => t?.phase).map((t: any) => [t.phase, t.duration].filter(Boolean).join(" - ")));
  section("What happens next", [
    "Sign in to your client dashboard to follow progress, files and invoices.",
    "Pay the advance invoice and upload the payment screenshot in the dashboard. Work starts once it is verified.",
    "Share your content, logo, photos and access details with us as early as possible.",
    "You test each build and tell us the changes before final delivery.",
  ]);
  blocks.push({ type: "space" }, { type: "p", text: "For anything at all, reply to this message, call +91 84069 12345 or raise a ticket from your dashboard. We look forward to building this with you." });

  return generateAgreementPdf({
    agreementNo: String(quote.quoteId || "WELCOME"),
    date: new Date().toLocaleDateString("en-GB"),
    toName: name,
    documents: [{ title: "WELCOME LETTER", subject: `Welcome aboard - ${project}`, blocks }],
    signatory: SIGNATORY,
    docTitle: `Welcome Letter - ${project}`,
  });
}

const letterAddress = (client: any) => String(client?.loginEmail || client?.email || "").trim();
const letterMail = (name: string, project: string) => ({
  subject: `Welcome aboard - ${project}`,
  text: `Dear ${name},\n\nWelcome to the Pixelate Nest family. Your welcome letter for ${project} is attached; it has the scope, timeline, payment terms and next steps.\n\nRegards,\nPixelate Nest`,
});
/** The email that goes with the letter, for the review step. */
export const letterEmail = (quote: any, client: any) => ({ to: letterAddress(client), ...letterMail(client?.contactPerson || client?.name || "there", quote.title || "your project") });

async function mail(to: string, name: string, project: string, pdf: Buffer, file: string) {
  const { EMAIL, APP_PASSWORD } = process.env;
  if (!EMAIL || !APP_PASSWORD) throw new Error("EMAIL/APP_PASSWORD not set");
  await nodemailer.createTransport({ service: "gmail", auth: { user: EMAIL, pass: APP_PASSWORD } }).sendMail({
    from: `Pixelate Nest <${EMAIL}>`,
    to,
    ...letterMail(name, project),
    attachments: [{ filename: file, content: pdf, contentType: "application/pdf" }],
  });
}

const letterTemplate = () => process.env.WHATSAPP_LETTER_TEMPLATE || "welcome_letter";
const letterParams = (name: string, project: string) => [name, project].map((text) => ({ type: "text", text: text.replace(/\s+/g, " ") }));

/** The WhatsApp text that goes with the letter, for the review step. */
export const letterMessage = (quote: any, client: any) =>
  renderTemplate(letterTemplate(), letterParams(client?.contactPerson || client?.name || "there", quote.title || "your project"));

/** Template (WHATSAPP_LETTER_TEMPLATE, document header, {{1}} name, {{2}} project); else a plain document, which Meta delivers only within 24h of their last message. */
async function whatsapp(phone: string, name: string, project: string, pdf: Buffer, file: string) {
  const { META_ACCESS_TOKEN: token, WHATSAPP_PHONE_NUMBER_ID: id } = process.env;
  if (!token || !id) throw new Error("WhatsApp env not set");
  let to = phone.replace(/\D/g, "");
  if (to.length === 10) to = "91" + to;
  const api = `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v21.0"}/${id}`;
  const auth = { Authorization: `Bearer ${token}` };

  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("type", "application/pdf");
  form.append("file", new Blob([new Uint8Array(pdf)], { type: "application/pdf" }), file);
  const up: any = await (await fetch(`${api}/media`, { method: "POST", headers: auth, body: form })).json().catch(() => ({}));
  if (!up.id) throw new Error(up?.error?.message || "media upload failed");

  const send = async (body: object) => {
    const r = await fetch(`${api}/messages`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to, ...body }) });
    const j: any = await r.json().catch(() => ({}));
    return { ok: r.ok, wamid: j?.messages?.[0]?.id as string | undefined, error: j?.error?.message as string | undefined };
  };

  const caption = `Dear ${name}, welcome to Pixelate Nest! Here is your welcome letter for ${project}.`;
  const template = letterTemplate();
  // use whatever language Meta approved it in (synced from the Templates page)
  const synced: any = await (await getDb()).collection("whatsapp_templates").findOne({ name: template });
  const params = letterParams(name, project);
  let res = await send({
    type: "template",
    template: {
      name: template,
      language: { code: synced?.language || "en" },
      components: [
        { type: "header", parameters: [{ type: "document", document: { id: up.id, filename: file } }] },
        { type: "body", parameters: params },
      ],
    },
  });
  const usedTemplate = res.ok;
  if (!res.ok) res = await send({ type: "document", document: { id: up.id, filename: file, caption } });
  if (!res.ok) throw new Error(res.error || "send failed");
  await logWaSent({ phone: to, messageId: res.wamid, contactName: name, templateName: usedTemplate ? template : null, attachment: file, message: usedTemplate ? await renderTemplate(template, params) : caption });
  return usedTemplate ? "sent" : "sent without template (reaches them only if they messaged in last 24h)";
}

export async function sendWelcomeLetter(quote: any, channels: LetterChannel[]) {
  const client: any = quote?.clientId ? await svc.findById("clients", String(quote.clientId)) : null;
  if (!client) return { error: "Quotation has no client" };
  const pdf = Buffer.from(await welcomeLetterPdf(quote, client));
  const file = "Pixelate-Nest-Welcome-Letter.pdf";
  const name = client.contactPerson || client.name || "there";
  const project = quote.title || "your project";
  const result: Partial<Record<LetterChannel, string>> = {};
  const fail = (e: Error) => `failed: ${e.message}`;

  if (channels.includes("email")) {
    const to = letterAddress(client);
    result.email = to ? await mail(to, name, project, pdf, file).then(() => "sent", fail) : "skipped: no email";
  }
  if (channels.includes("whatsapp")) {
    const phone = String(client.whatsapp || client.phone || "");
    result.whatsapp = !phone.replace(/\D/g, "") || client.whatsapp_opted_in === false ? "skipped: no number or opted out" : await whatsapp(phone, name, project, pdf, file).catch(fail);
  }
  return result;
}
