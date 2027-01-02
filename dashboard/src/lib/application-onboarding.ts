// Joining flow: HR sends an offer -> private link -> candidate signs the offer and NDA and uploads documents -> HR checks them.
import { randomBytes } from "crypto";
import { Binary, ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "@/lib/mongodb";
import { generateAgreementPdf } from "@/lib/agreement-pdf";
import { SIGNATORY, fmtDMY, fmtLong, ndaBlocks } from "@/lib/agreement-templates";
import { hrEmail, sendMail } from "@/lib/application-notify";
import { parseUpload, type Resume } from "@/lib/application-resume";
import { DOC_EXTENSIONS, MAX_DOC_BYTES, ONBOARDING_DOCS, type DocState, type JoinState, type OfferFields } from "@/lib/onboarding-docs";

const DAY = 864e5;
const LINK_DAYS = 30;
const SITE = () => (process.env.NEXT_PUBLIC_APP_URL || "https://backend.pixelatenest.com").replace(/\/$/, "");

export class JoinError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export type Letter = "offer" | "nda";
type Onboarding = {
  _id: ObjectId; // the application's _id
  token: string;
  expiresAt: Date;
  refNo: string;
  date: string;
  email: string;
  offer: OfferFields;
  docs: string[];
  version: string;
  sentAt?: Date;
  declinedAt?: Date;
  declineReason?: string;
  completedAt?: Date;
};
type Signature = { _id: string; name: string; signedAt: Date; ip: string; userAgent: string; pdf: Binary };
type Doc = { _id: string; filename: string; mime: string; file: Binary; status: "uploaded" | "approved" | "rejected"; reason?: string; uploadedAt: Date };

const records = async () => (await getDb()).collection<Onboarding>("application_onboarding");
const signatures = async () => (await getDb()).collection<Signature>("application_signatures"); // "<application>:offer" | "<application>:nda"
const documents = async () => (await getDb()).collection<Doc>("application_documents"); // "<application>:<document key>"
const applications = async () => (await getDb()).collection("applications");
export const bytesOf = (b: any): Buffer => (Buffer.isBuffer(b) ? b : Buffer.from(b.buffer.subarray(0, b.position ?? b.buffer.length)));

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => !isNaN(Date.parse(v)));
const line = (max: number) => z.string().trim().max(max).transform((v) => v.replace(/\s+/g, " "));
export const OfferSchema = z.object({
  offer: z.object({
    name: line(80).pipe(z.string().min(2)),
    role: line(100).pipe(z.string().min(2)),
    type: line(60),
    startDate: day,
    deadline: day,
    salary: line(120).pipe(z.string().min(1)),
    location: line(150),
    probation: line(100),
    terms: z.string().trim().max(4000),
  }),
  docs: z.array(z.string()).max(20).transform((v) => ONBOARDING_DOCS.map((d) => d.key as string).filter((k) => v.includes(k))),
});

/* ---------- letters ---------- */

const offerBlocks = (o: OfferFields): any[] => {
  const facts: [string, string][] = [
    ["Employment type", o.type],
    ["Joining date", fmtLong(o.startDate)],
    ["Salary / stipend", o.salary],
    ["Work location", o.location],
    ["Probation", o.probation],
  ];
  const terms = o.terms.split("\n").map((t) => t.trim()).filter(Boolean);
  return [
    { type: "p", text: `We are pleased to offer you the position of ${o.role} at Pixelate Nest. The details of the offer are given below.` },
    ...facts.filter(([, value]) => value).map(([label, value]) => ({ type: "kv", label, value })),
    ...(terms.length ? [{ type: "p", text: "Other terms:" }, { type: "bullets", items: terms }] : []),
    { type: "p", text: "This offer depends on the documents you give us being true and complete." },
    { type: "p", text: `Please accept this offer by ${fmtLong(o.deadline)}. We look forward to working with you.` },
  ];
};

type By = { name: string; image: Uint8Array; signedAt: Date; ip: string };
export async function makeLetter(r: Pick<Onboarding, "offer" | "refNo" | "date">, letter: Letter, signature?: By): Promise<Resume> {
  const o = r.offer;
  const bytes = await generateAgreementPdf({
    agreementNo: r.refNo,
    date: fmtDMY(r.date),
    toName: o.name,
    documents: [
      letter === "offer"
        ? { title: "OFFER LETTER", subject: `Offer for the position of ${o.role}`, blocks: offerBlocks(o) }
        : { title: "NON-DISCLOSURE AGREEMENT (NDA)", subject: "Confidentiality & Non-Disclosure Agreement", blocks: ndaBlocks() },
    ],
    signatory: SIGNATORY,
    recipient: { name: o.name, designation: o.role },
    signature,
    docTitle: letter === "offer" ? `Offer Letter - ${o.name}` : `NDA - ${o.name}`,
  });
  const who = o.name.replace(/[^\w-]+/g, "-");
  return { filename: `${letter === "offer" ? "Offer-Letter" : "NDA"}-${who}${signature ? "-Signed" : ""}.pdf`, mime: "application/pdf", content: Buffer.from(bytes) };
}

/** The stored signed copy when there is one, else a fresh unsigned one. */
export async function letterFile(r: Onboarding, letter: Letter): Promise<Resume> {
  const s = await (await signatures()).findOne({ _id: `${r._id}:${letter}` });
  if (!s) return makeLetter(r, letter);
  return { filename: `${letter === "offer" ? "Offer-Letter" : "NDA"}-${r.offer.name.replace(/[^\w-]+/g, "-")}-Signed.pdf`, mime: "application/pdf", content: bytesOf(s.pdf) };
}

/* ---------- state ---------- */

export const findOnboarding = async (applicationId: string) =>
  ObjectId.isValid(applicationId) ? (await records()).findOne({ _id: new ObjectId(applicationId) }) : null;

export async function openJoinLink(token: string) {
  if (!/^[a-f0-9]{48}$/.test(token)) return null;
  return (await records()).findOne({ token, expiresAt: { $gt: new Date() } });
}

const signedAt = async (r: Onboarding, letter: Letter) =>
  (await (await signatures()).findOne({ _id: `${r._id}:${letter}` }, { projection: { signedAt: 1 } }))?.signedAt ?? null;

export async function joinState(r: Onboarding): Promise<JoinState> {
  const [offer, nda, files] = await Promise.all([
    signedAt(r, "offer"),
    signedAt(r, "nda"),
    (await documents()).find({ _id: { $in: r.docs.map((k) => `${r._id}:${k}`) } }, { projection: { file: 0 } }).toArray(),
  ]);
  const docs: DocState[] = ONBOARDING_DOCS.filter((d) => r.docs.includes(d.key)).map(({ key, label, hint }) => {
    const f = files.find((x) => x._id === `${r._id}:${key}`);
    return { key, label, hint, status: f?.status ?? "missing", filename: f?.filename, reason: f?.reason };
  });
  return {
    offer: r.offer,
    version: r.version,
    offerSignedAt: offer?.toISOString() ?? null,
    ndaSignedAt: nda?.toISOString() ?? null,
    declined: !!r.declinedAt,
    deadlinePassed: Date.parse(`${r.offer.deadline}T23:59:59+05:30`) < Date.now(),
    docs,
    complete: !!offer && !!nda && docs.every((d) => d.status === "uploaded" || d.status === "approved"),
  };
}

/* ---------- HR ---------- */

export const joinUrl = (r: { token: string }) => `${SITE()}/join/${r.token}`;

/** Creates the offer, or changes one that is not signed yet. */
export async function saveOffer(applicationId: string, input: z.infer<typeof OfferSchema>): Promise<Onboarding> {
  const app = ObjectId.isValid(applicationId) ? await (await applications()).findOne({ _id: new ObjectId(applicationId) }) : null;
  if (!app) throw new JoinError("Application not found", 404);
  const col = await records();
  const old = await findOnboarding(applicationId);
  if (old && (await signedAt(old, "offer"))) throw new JoinError("The offer is already signed, so it cannot be changed.", 409);
  const now = new Date();
  const fields = { ...input, email: String(app.email), version: randomBytes(8).toString("hex"), date: new Date(+now + 5.5 * 36e5).toISOString().slice(0, 10), expiresAt: new Date(+now + LINK_DAYS * DAY) };
  if (old) {
    await col.updateOne({ _id: old._id }, { $set: fields, $unset: { declinedAt: "", declineReason: "" } });
  } else {
    const counter: any = await (await getDb()).collection<{ _id: string; seq: number }>("counters")
      .findOneAndUpdate({ _id: "offer" }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
    const seq = counter?.seq ?? counter?.value?.seq;
    await col.insertOne({ _id: app._id, token: randomBytes(24).toString("hex"), refNo: `KTSLLP/OFFER/${String(seq).padStart(4, "0")}`, ...fields });
  }
  return (await findOnboarding(applicationId))!;
}

/** Mails the private link. Before signing it is the offer, later a reminder of what is left. */
export async function sendJoinLink(r: Onboarding) {
  const s = await joinState(r);
  const o = r.offer;
  const bye = "\n\nRegards,\nHR Team, Pixelate Nest";
  // a reminder must not point to a link that has run out
  await (await records()).updateOne({ _id: r._id }, { $set: { expiresAt: new Date(Date.now() + LINK_DAYS * DAY) } });
  if (!s.offerSignedAt) {
    await sendMail(
      r.email,
      `Your offer from Pixelate Nest: ${o.role}`,
      `Hi ${o.name},\n\nCongratulations! We are happy to offer you the position of ${o.role}, starting on ${fmtLong(o.startDate)}.\n\nPlease open your private joining page to:\n1. Read and accept your offer letter\n2. Sign the NDA${s.docs.length ? `\n3. Upload your documents (${s.docs.map((d) => d.label).join(", ")})` : ""}\n\nPlease accept by ${fmtLong(o.deadline)}. This link is only for you, so do not share it.${bye}`,
      { replyTo: hrEmail(), button: { label: "Open my joining page", url: joinUrl(r) } },
    );
  } else {
    const left = [!s.ndaSignedAt && "Sign the NDA", ...s.docs.filter((d) => d.status === "missing" || d.status === "rejected").map((d) => `Upload: ${d.label}`)].filter(Boolean);
    if (!left.length) throw new JoinError("Nothing is left for the candidate to do.", 409);
    await sendMail(r.email, "Please complete your joining steps", `Hi ${o.name},\n\nThese steps are still open:\n- ${left.join("\n- ")}\n\nPlease complete them before ${fmtLong(o.startDate)}.${bye}`, {
      replyTo: hrEmail(),
      button: { label: "Open my joining page", url: joinUrl(r) },
    });
  }
  await (await records()).updateOne({ _id: r._id }, { $set: { sentAt: new Date() } });
  await (await applications()).updateOne({ _id: r._id, status: { $nin: ["hired", "joined"] } }, { $set: { status: "offered", updatedAt: new Date().toISOString() } });
}

export async function reviewDocument(r: Onboarding, key: string, approve: boolean, reason: string) {
  const label = ONBOARDING_DOCS.find((d) => d.key === key)?.label ?? key;
  const res = await (await documents()).updateOne(
    { _id: `${r._id}:${key}` },
    approve ? { $set: { status: "approved" }, $unset: { reason: "" } } : { $set: { status: "rejected", reason } },
  );
  if (!res.matchedCount) throw new JoinError("This document is not uploaded yet.", 404);
  if (approve) return;
  await (await records()).updateOne({ _id: r._id }, { $unset: { completedAt: "" }, $set: { expiresAt: new Date(Date.now() + LINK_DAYS * DAY) } });
  await sendMail(r.email, `Please upload your ${label} again`, `Hi ${r.offer.name},\n\nWe could not accept your ${label}.\nReason: ${reason}\n\nPlease upload it again on your joining page.\n\nRegards,\nHR Team, Pixelate Nest`, {
    replyTo: hrEmail(),
    button: { label: "Upload again", url: joinUrl(r) },
  });
}

export async function documentFile(r: Onboarding, key: string): Promise<Resume | null> {
  const d = await (await documents()).findOne({ _id: `${r._id}:${key}` });
  return d ? { filename: `${key}-${d.filename}`, mime: d.mime, content: bytesOf(d.file) } : null;
}

export const isAnythingSigned = async (applicationId: string) =>
  !!(await (await signatures()).findOne({ _id: { $in: [`${applicationId}:offer`, `${applicationId}:nda`] } }, { projection: { _id: 1 } }));

/** For an application that is being deleted. Signed papers are protected before this is called. */
export async function deleteOnboarding(applicationId: string) {
  await (await documents()).deleteMany({ _id: { $in: ONBOARDING_DOCS.map((d) => `${applicationId}:${d.key}`) } });
  await (await records()).deleteOne({ _id: new ObjectId(applicationId) });
}

/* ---------- candidate ---------- */

export async function signLetter(r: Onboarding, letter: Letter, by: { name: string; image: Buffer; ip: string; userAgent: string; version: string }) {
  const s = await joinState(r);
  if (letter === "offer" ? s.offerSignedAt : s.ndaSignedAt) return false;
  if (letter === "nda" && !s.offerSignedAt) throw new JoinError("Please accept the offer first.", 409);
  if (letter === "offer") {
    if (s.declined) throw new JoinError("This offer was declined. Please contact us if you changed your mind.", 409);
    if (s.deadlinePassed) throw new JoinError("The last date to accept this offer has passed. Please contact us.", 409);
  }
  if (by.version !== r.version) throw new JoinError("This offer was changed just now. Please reload the page and read it again.", 409);

  const signedOn = new Date();
  const pdf = await makeLetter(r, letter, { ...by, signedAt: signedOn }).catch((e) => {
    console.error("[onboarding] PDF failed:", e);
    throw new JoinError("The signature could not be added. Please clear it and sign again.", 422);
  });
  try {
    await (await signatures()).insertOne({ _id: `${r._id}:${letter}`, name: by.name, signedAt: signedOn, ip: by.ip, userAgent: by.userAgent.slice(0, 300), pdf: new Binary(pdf.content) });
  } catch (e: any) {
    if (e?.code === 11000) return false; // signed in another tab at the same moment; the first one counts
    throw e;
  }
  if (letter === "offer") await (await applications()).updateOne({ _id: r._id }, { $set: { status: "hired", updatedAt: signedOn.toISOString() } });
  return true;
}

export async function declineOffer(r: Onboarding, reason: string) {
  if (await signedAt(r, "offer")) throw new JoinError("You have already accepted this offer. Please contact us.", 409);
  await (await records()).updateOne({ _id: r._id }, { $set: { declinedAt: new Date(), declineReason: reason } });
}

export async function saveDocument(r: Onboarding, key: string, file: File) {
  if (!r.docs.includes(key)) throw new JoinError("This document is not needed.");
  if (!(await signedAt(r, "offer"))) throw new JoinError("Please accept the offer first.", 409);
  const parsed = await parseUpload(file, DOC_EXTENSIONS, MAX_DOC_BYTES);
  if (!parsed) throw new JoinError("Please upload a PDF, JPG or PNG up to 8 MB.");
  const _id = `${r._id}:${key}`;
  try {
    // an approved document is never replaced: the filter misses it and the upsert then hits the same _id
    await (await documents()).replaceOne(
      { _id, status: { $ne: "approved" } },
      { filename: parsed.filename, mime: parsed.mime, file: new Binary(parsed.content), status: "uploaded", uploadedAt: new Date() },
      { upsert: true },
    );
  } catch (e: any) {
    if (e?.code === 11000) throw new JoinError("This document is already approved.", 409);
    throw e;
  }
}

/** Mails after a candidate's step. Runs after the response and never throws. */
export async function afterStep(r: Onboarding, step: Letter | "decline" | "document", reason = "") {
  const o = r.offer;
  const report = (e: Error) => console.error("[onboarding] mail failed:", e.message);
  try {
    if (step === "offer" || step === "nda") {
      const what = step === "offer" ? "offer letter" : "NDA";
      const files = [await letterFile(r, step)];
      await Promise.all([
        sendMail(r.email, `Your signed ${what}`, `Hi ${o.name},\n\nThank you. Your signed ${what} is attached for your records.\n\nRegards,\nHR Team, Pixelate Nest`, { replyTo: hrEmail(), files }).catch(report),
        sendMail(hrEmail(), `${o.name} signed the ${what}`, `${o.name} (${o.role}) signed the ${what}. The signed copy is attached.`, { replyTo: r.email, files }).catch(report),
      ]);
    }
    if (step === "decline") await sendMail(hrEmail(), `${o.name} declined the offer`, `${o.name} declined the offer for ${o.role}.\nReason: ${reason || "Not given"}`, { replyTo: r.email }).catch(report);
    if ((await joinState(r)).complete) {
      // claimed first, so two quick uploads send one mail
      const claim = await (await records()).updateOne({ _id: r._id, completedAt: { $exists: false } }, { $set: { completedAt: new Date() } });
      if (claim.modifiedCount)
        await sendMail(hrEmail(), `${o.name} completed all joining steps`, `${o.name} (${o.role}) signed the offer and NDA and uploaded every document.\n\nPlease check the documents in the dashboard: Careers > Applications > Onboarding.\nJoining date: ${fmtLong(o.startDate)}`, { replyTo: r.email }).catch(report);
    }
  } catch (e: any) {
    report(e);
  }
}

/** A private file as a response. */
export const fileResponse = (f: Resume, how: "inline" | "attachment" = "attachment") =>
  new Response(new Uint8Array(f.content), {
    headers: { "Content-Type": f.mime, "Content-Disposition": `${how}; filename="${f.filename}"`, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" },
  });
