import { ObjectId } from "mongodb";
import getDb from "@/lib/mongodb";
import { logWaSent } from "@/lib/wa-log";
import { sendClientWelcome } from "@/lib/client-welcome";
import { convertQuotation } from "@/lib/quote-accept";
import { signUrl } from "@/lib/quotation-sign";

/** Client tapped Accept / Reject on the quotation template: update status and answer. */
export async function handleQuotationReply(from: string, buttonText: string, repliedTo: string) {
  const status = /^accept/i.test(buttonText) ? "APPROVED" : /^reject/i.test(buttonText) ? "REJECTED" : null;
  if (!status) return;
  const db = await getDb();
  // the quotation is found through the message the button belongs to
  const sent: any = await db.collection("whatsapp_messages").findOne({ messageId: repliedTo });
  if (!sent?.quotationId) return;
  const id = String(sent.quotationId);
  const _id: any = ObjectId.isValid(id) ? new ObjectId(id) : id;

  // first answer wins: a second tap (or Meta retrying the webhook) changes nothing and sends nothing
  const res = await db.collection("quotations").updateOne(
    { _id, status: { $nin: ["APPROVED", "REJECTED"] } },
    { $set: { status, respondedAt: new Date(), respondedVia: "whatsapp", updatedAt: new Date() } },
  );
  if (!res.modifiedCount) return;
  const quote: any = await db.collection("quotations").findOne({ _id });
  const name = sent.contactName || "there";
  const ref = quote?.quoteId || "your quotation";

  // they have just written to us, so a plain message with the link is allowed
  const link = status === "APPROVED" && !quote?.clientSignature ? await signUrl(id).catch(() => "") : "";

  const text =
    status === "APPROVED"
      ? `Congratulations ${name}! 🎉\n\nThank you for accepting quotation ${ref}. Our team will contact you shortly with the next steps.${link ? `\n\nPlease also sign it here:\n${link}` : ""}\n\n— Pixelate Nest`
      : `Hi ${name},\n\nWe are sorry quotation ${ref} did not work for you. Please reply here with what you would like changed, and we will get back to you.\n\n— Pixelate Nest`;

  const r = await fetch(
    `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v21.0"}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.META_ACCESS_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: from, type: "text", text: { body: text } }),
    },
  );
  const j: any = await r.json().catch(() => ({}));
  if (r.ok) await logWaSent({ phone: from, messageId: j?.messages?.[0]?.id, contactName: sent.contactName, message: text });
  else console.error("[quotation-reply] auto message failed:", JSON.stringify(j));

  // same as approving from the dashboard: project + advance invoice, then portal login + welcome mail, once
  if (status === "APPROVED") await convertQuotation(id).catch((e) => console.error("[quotation-reply] convert failed:", e));
  if (status === "APPROVED" && quote?.clientId && !quote.welcomeSentAt) {
    const welcome = await sendClientWelcome({ ...quote, _id: id });
    if (welcome.includes("email sent")) await db.collection("quotations").updateOne({ _id }, { $set: { welcomeSentAt: new Date() } });
  }
}
