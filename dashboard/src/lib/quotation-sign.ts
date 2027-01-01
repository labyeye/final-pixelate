// Online signature on a quotation: private link -> client signs -> the signed PDF is stored as it was signed.
import { randomBytes } from "crypto";
import { Binary, ObjectId } from "mongodb";
import nodemailer from "nodemailer";
import { getDb } from "@/lib/mongodb";
import * as svc from "@/lib/services";
import { getAgencySettings } from "@/lib/cached-data";
import { generateQuotationPdfBytes } from "@/lib/quotation-pdf";
import { convertQuotation } from "@/lib/quote-accept";
import { sendClientWelcome } from "@/lib/client-welcome";

const DAY = 864e5;
const LINK_DAYS = 30;
const SITE = () => (process.env.NEXT_PUBLIC_APP_URL || "https://backend.pixelatenest.com").replace(/\/$/, "");
const idOf = (quote: any) => String(quote._id ?? quote.id);

export class SignError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

type Signature = { _id: string; name: string; image: string; signedAt: Date; ip: string; userAgent: string; pdf: Binary };
const signatures = async () => (await getDb()).collection<Signature>("quotation_signatures"); // _id = quotation id, so one signature each

/** The signer's details, without the PDF. Null when not signed. */
export const signatureOf = async (quotationId: string) => (await signatures()).findOne({ _id: quotationId }, { projection: { pdf: 0 } });

/** Path of the private sign page. A link that is still good is used again. */
export async function signPath(quotationId: string): Promise<string> {
  const links = (await getDb()).collection("quotation_sign_links");
  const old = await links.findOne({ quotationId, expiresAt: { $gt: new Date(Date.now() + 7 * DAY) } });
  const token = old?.token ?? randomBytes(24).toString("hex");
  if (!old) await links.insertOne({ token, quotationId, createdAt: new Date(), expiresAt: new Date(Date.now() + LINK_DAYS * DAY) });
  return `/sign/${token}`;
}
export const signUrl = async (quotationId: string) => SITE() + (await signPath(quotationId));

/** The quotation behind a link. Null when the link is wrong, too old, or the quotation is gone. */
export async function openSignLink(token: string): Promise<any | null> {
  if (!/^[a-f0-9]{48}$/.test(token)) return null;
  const link = await (await getDb()).collection("quotation_sign_links").findOne({ token, expiresAt: { $gt: new Date() } });
  return link ? svc.findById("quotations", String(link.quotationId)) : null;
}

/** Why this quotation cannot be signed now; "" when it can. */
export function cannotSign(quote: any): string {
  if (quote.status === "REJECTED") return "This quotation was declined. Please ask us for a new one.";
  const valid = quote.validUntil ? +new Date(quote.validUntil) : NaN;
  return valid + DAY < Date.now() ? "This quotation is past its valid date. Please ask us for a new one." : "";
}
/** Changes with every edit, so nobody signs a text other than the one on their screen. */
export const versionOf = (quote: any) => (quote.updatedAt ? new Date(quote.updatedAt).toISOString() : "");

/** The quotation's PDF: the stored signed copy when there is one, else a fresh one. */
export async function quotationPdf(quote: any): Promise<{ bytes: Uint8Array; filename: string }> {
  const name = `${quote.quoteId || idOf(quote)}-${String(quote.title || "Quotation").replace(/[^a-zA-Z0-9-_]/g, "-")}`;
  const signed = await (await signatures()).findOne({ _id: idOf(quote) });
  return signed ? { bytes: signed.pdf.buffer.subarray(0, signed.pdf.position), filename: `${name}-Signed.pdf` } : { bytes: await makePdf(quote), filename: `${name}.pdf` };
}

async function makePdf(quote: any, signature?: { name: string; image: Uint8Array; signedAt: Date; ip: string }) {
  const client = quote.clientId ? await svc.findById("clients", String(quote.clientId)) : null;
  const settings = (await getAgencySettings()) || (await (await getDb()).collection("settings").findOne({}));
  return generateQuotationPdfBytes(quote, client, settings, signature);
}

/** A PNG drawn on the sign page, or an error the client can act on. */
export function readSignature(dataUrl: unknown): Buffer {
  const base64 = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl ?? "").slice(0, 600_000))?.[1];
  const png = Buffer.from(base64 ?? "", "base64");
  if (png.length < 100 || png.toString("latin1", 1, 4) !== "PNG") throw new SignError("Please draw your signature first.");
  if (png.readUInt32BE(16) > 2000 || png.readUInt32BE(20) > 1000) throw new SignError("The signature picture is too large.");
  return png;
}

/** Stores the signature with the PDF that was signed, and approves the quotation. The first signature wins. */
export async function signQuotation(quote: any, by: { name: string; image: Buffer; ip: string; userAgent: string }) {
  const id = idOf(quote);
  const signedAt = new Date();
  const pdf = await makePdf(quote, { ...by, signedAt }).catch((e) => {
    console.error("[quotation-sign] PDF failed:", e);
    throw new SignError("The signature could not be added. Please clear it and sign again.", 422);
  });
  const row: Signature = { _id: id, name: by.name, image: by.image.toString("base64"), signedAt, ip: by.ip, userAgent: by.userAgent.slice(0, 300), pdf: new Binary(pdf) };
  await (await signatures()).insertOne(row).catch((e) => {
    if (e?.code !== 11000) throw e;
  });
  await markSigned(id);
}

async function markSigned(id: string) {
  const signature = await signatureOf(id);
  if (!signature) return;
  const { name, signedAt } = signature;
  const _id: any = ObjectId.isValid(id) ? new ObjectId(id) : id;
  await (await getDb()).collection("quotations").updateOne({ _id }, { $set: { clientSignature: { name, signedAt }, status: "APPROVED", respondedAt: signedAt, respondedVia: "signature", updatedAt: new Date() } });
}

/** Same as approving from the dashboard (each step runs once), then the signed copy by email. Never throws. */
export async function afterSigning(quotationId: string) {
  const quote: any = await svc.findById("quotations", quotationId);
  if (!quote) return;
  await convertQuotation(quotationId).catch((e) => console.error("[quotation-sign] convert failed:", e));
  await mailSignedCopy(quote).catch((e) => console.error("[quotation-sign] mail failed:", e));
  if (quote.welcomeSentAt) return;
  const welcome = await sendClientWelcome(quote).catch((e) => `failed: ${e.message}`);
  if (welcome.includes("email sent")) await svc.updateById("quotations", quotationId, { welcomeSentAt: new Date() });
}

async function mailSignedCopy(quote: any) {
  const { EMAIL, APP_PASSWORD } = process.env;
  if (!EMAIL || !APP_PASSWORD) return;
  const client: any = quote.clientId ? await svc.findById("clients", String(quote.clientId)) : null;
  const to = String(client?.email || quote.clientEmail || "").trim();
  const { bytes, filename } = await quotationPdf(quote);
  const ref = [quote.quoteId, quote.title].filter(Boolean).join(" - ");
  await nodemailer.createTransport({ service: "gmail", auth: { user: EMAIL, pass: APP_PASSWORD } }).sendMail({
    from: `Pixelate Nest <${EMAIL}>`,
    ...(/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to) ? { to, bcc: EMAIL } : { to: EMAIL }),
    subject: `Signed quotation ${ref}`,
    text: `Thank you, ${quote.clientSignature?.name || "there"}.\n\nThe signed copy of quotation ${ref} is attached for your records. We will contact you with the next steps.\n\nRegards,\nPixelate Nest`,
    attachments: [{ filename, content: Buffer.from(bytes), contentType: "application/pdf" }],
  });
}
