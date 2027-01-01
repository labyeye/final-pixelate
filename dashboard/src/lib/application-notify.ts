import nodemailer from "nodemailer";
import { logWaSent, renderTemplate } from "./wa-log";
import type { Resume } from "./application-resume";

export type NewApplication = {
  jobId: string;
  name: string;
  email: string;
  phone: string;
  coverLetter?: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
  resumeUrl?: string;
  resumeName?: string;
  whatsappConsent: boolean;
};

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
type Button = { label: string; url: string };
const toHtml = (text: string, button?: Button) =>
  `<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1a2233">${esc(text).replace(/\n/g, "<br>")}${
    button
      ? `<p style="margin:24px 0"><a href="${esc(button.url)}" style="display:inline-block;background:#024BAB;color:#ffffff;text-decoration:none;font-weight:bold;padding:13px 28px;border-radius:5px">${esc(button.label)}</a></p><p style="font-size:13px;color:#666">If the button does not work, open this link:<br>${esc(button.url)}</p>`
      : ""
  }</div>`;
export const hrEmail = () => process.env.HR_NOTIFY_EMAIL?.trim() || process.env.EMAIL || "";

export async function sendMail(
  to: string,
  subject: string,
  text: string,
  { replyTo, files = [], button }: { replyTo?: string; files?: Resume[]; button?: Button } = {},
) {
  const { EMAIL, APP_PASSWORD } = process.env;
  if (!EMAIL || !APP_PASSWORD) throw new Error("EMAIL/APP_PASSWORD not set");
  await nodemailer
    .createTransport({
      service: "gmail",
      auth: { user: EMAIL, pass: APP_PASSWORD },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    })
    .sendMail({
      from: `Pixelate Nest <${EMAIL}>`,
      to,
      replyTo,
      subject,
      text: button ? `${text}\n\n${button.label}: ${button.url}` : text,
      html: toHtml(text, button),
      attachments: files.map((f) => ({ filename: f.filename, content: f.content, contentType: f.mime })),
    });
}

// Approved Meta template with body vars {{1}} name, {{2}} job title.
async function sendWhatsApp(a: NewApplication, jobTitle: string, template: string) {
  const { META_ACCESS_TOKEN: token, WHATSAPP_PHONE_NUMBER_ID: id } = process.env;
  if (!token || !id) throw new Error("WhatsApp env not set");
  let to = a.phone.replace(/\D/g, "").replace(/^0+/, "");
  if (to.length === 10) to = "91" + to;
  const params = [a.name, jobTitle].map((text) => ({ type: "text", text }));
  const res = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v21.0"}/${id}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: template,
        language: { code: process.env.WHATSAPP_APPLICATION_TEMPLATE_LANG || "en_US" },
        components: [{ type: "body", parameters: params }],
      },
    }),
  });
  const d: any = await res.json().catch(() => null);
  if (!res.ok) throw new Error(d?.error?.message ?? `WhatsApp ${res.status}`);
  await logWaSent({
    phone: to,
    messageId: d?.messages?.[0]?.id,
    contactName: a.name,
    templateName: template,
    message: await renderTemplate(template, params),
  });
}

const run = (f: () => Promise<void>) =>
  f().then(
    () => "sent",
    (e: Error) => {
      console.error("[application-notify]", e.message);
      return `failed: ${e.message}`.slice(0, 300);
    },
  );

/** Confirms to the candidate and alerts HR. Never throws: the application is already saved. */
export async function notifyNewApplication(a: NewApplication, jobTitle: string, resume?: Resume | null) {
  const template = process.env.WHATSAPP_APPLICATION_TEMPLATE?.trim();
  const base = (process.env.DASHBOARD_URL || process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");

  const candidateText = `Hi ${a.name},

Thank you for applying for ${jobTitle} at Pixelate Nest. Our team will review your profile and reply within 5 working days. If you are shortlisted, the next steps are a short call, a small task and an interview.

Regards,
HR Team, Pixelate Nest`;

  const hrText = [
    `New application for ${jobTitle}`,
    "",
    `Name: ${a.name}`,
    `Email: ${a.email}`,
    `Phone: ${a.phone}`,
    a.portfolioUrl && `Portfolio: ${a.portfolioUrl}`,
    a.linkedinUrl && `LinkedIn: ${a.linkedinUrl}`,
    a.resumeUrl && `Resume: ${a.resumeUrl}`,
    resume && `Resume: attached (${resume.filename})`,
    !resume && !a.resumeUrl && a.resumeName && `Resume: ${a.resumeName} (file name only, the file was not uploaded)`,
    a.coverLetter && `\nCover letter:\n${a.coverLetter}`,
    base && `\nOpen: ${base}/careers/${a.jobId}/applications`,
  ]
    .filter((l) => typeof l === "string")
    .join("\n");

  const [email, whatsapp, hr] = await Promise.all([
    run(() => sendMail(a.email, `We received your application for ${jobTitle}`, candidateText)),
    !a.whatsappConsent
      ? "skipped: no consent"
      : !template
        ? "skipped: WHATSAPP_APPLICATION_TEMPLATE not set"
        : run(() => sendWhatsApp(a, jobTitle, template)),
    run(() => sendMail(hrEmail(), `New application: ${a.name} for ${jobTitle}`, hrText, { replyTo: a.email, files: resume ? [resume] : [] })),
  ]);
  return { email, whatsapp, hr };
}
