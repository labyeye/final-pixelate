// Leaving flow, the other end of application-onboarding.ts: HR starts it -> private link -> the person answers the questions
// for their role, hands things over and signs -> HR checks, closes the login and sends the relieving letter.
import { createHash, randomBytes } from "crypto";
import { Binary, ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "@/lib/mongodb";
import { generateAgreementPdf } from "@/lib/agreement-pdf";
import { SIGNATORY, fmtDMY, fmtLong } from "@/lib/agreement-templates";
import { hrEmail, sendMail } from "@/lib/application-notify";
import { bytesOf } from "@/lib/application-onboarding";
import type { Resume } from "@/lib/application-resume";
import { phoneKey } from "@/lib/phone-login";
import { audit, findUserById, revokeSessions, usersCol } from "@/lib/security";
import {
  GROUP_KEYS, MAX_ANSWER, MAX_NOTE, REASONS, itemReady, planFor,
  type ExitPerson, type ExitState, type GroupKey, type Item, type ItemState, type Question, type Reason,
} from "@/lib/offboarding-questions";

const LINK_MS = 30 * 864e5;
const SITE = () => (process.env.NEXT_PUBLIC_APP_URL || "https://backend.pixelatenest.com").replace(/\/$/, "");
const BYE = "\n\nRegards,\nHR Team, Pixelate Nest";

export class ExitError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export type Offboarding = {
  _id: ObjectId;
  token: string;
  expiresAt: Date;
  refNo: string;
  version: string;
  createdAt: Date;
  userId?: string;
  applicationId?: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  reason: Reason;
  joinDate: string;
  lastDay: string;
  groups: GroupKey[];
  skipped: string[]; // keys HR switched off
  extraQuestions: string[];
  extraItems: string[];
  questions: Question[];
  items: Item[];
  answers: Record<string, string>;
  answeredAt?: Date;
  checks: Record<string, { status: ItemState["status"]; note?: string; reason?: string }>;
  signedAt?: Date;
  sentAt?: Date;
  completedAt?: Date;
  finishedAt?: Date;
  letterAt?: Date;
};
type ExitFile = { _id: string; pdf: Binary; name?: string; signedAt?: Date; ip?: string; userAgent?: string };
export type Paper = "declaration" | "letter";

const records = async () => (await getDb()).collection<Offboarding>("offboarding");
const files = async () => (await getDb()).collection<ExitFile>("offboarding_files"); // "<offboarding>:declaration" | "<offboarding>:letter"

const line = (max: number) => z.string().trim().max(max).transform((v) => v.replace(/\s+/g, " "));
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => !isNaN(Date.parse(v)));
const extra = z.array(line(200)).max(20).transform((v) => [...new Set(v.filter(Boolean))]);
export const ExitSchema = z.object({
  userId: z.string().max(60).optional(),
  applicationId: z.string().max(60).optional(),
  name: line(80).pipe(z.string().min(2)),
  email: z.string().trim().email().max(150),
  phone: line(20),
  role: line(100).pipe(z.string().min(2)),
  reason: z.enum(Object.keys(REASONS) as [Reason, ...Reason[]]),
  joinDate: day.or(z.literal("")),
  lastDay: day,
  groups: z.array(z.enum(GROUP_KEYS as [GroupKey, ...GroupKey[]])).max(GROUP_KEYS.length),
  skipped: z.array(z.string().max(60)).max(100),
  extraQuestions: extra,
  extraItems: extra,
}).refine((v) => !v.joinDate || v.joinDate <= v.lastDay, { path: ["joining date (it is after the last working day)"] });
type Input = z.infer<typeof ExitSchema>;

/* ---------- people ---------- */

const idOf = (d: any) => String(d._id ?? d.id);

/** Team logins and hired applicants. The same email is one person. */
export async function people(): Promise<ExitPerson[]> {
  const db = await getDb();
  const [users, hired] = await Promise.all([
    db.collection("users").find({ role: { $ne: "client" }, accessClosedAt: null }, { projection: { name: 1, email: 1, phone: 1, jobRole: 1, id: 1 } }).toArray(),
    db.collection("applications").find({ status: { $in: ["hired", "joined"] } }, { projection: { name: 1, email: 1, phone: 1 } }).toArray(),
  ]);
  const offers = await db.collection("application_onboarding").find({ _id: { $in: hired.map((a) => a._id) } }, { projection: { offer: 1 } }).toArray();
  const mail = (d: any) => String(d.email ?? "").trim().toLowerCase();
  const phone = (d: any) => phoneKey(d.phone);
  const used = new Set<string>();
  const apps = hired.map((a: any) => ({ a, offer: offers.find((o) => String(o._id) === String(a._id))?.offer }));
  const list: ExitPerson[] = users.map((u: any) => {
    const match = apps.find(({ a }) => (mail(a) && mail(a) === mail(u)) || (phone(a) && phone(a) === phone(u)));
    if (match) used.add(String(match.a._id));
    return {
      key: `user:${idOf(u)}`, userId: idOf(u), applicationId: match && String(match.a._id),
      name: u.name || "", email: u.email || "", phone: u.phone || match?.a.phone || "",
      role: u.jobRole && u.jobRole !== "Other" ? u.jobRole : match?.offer?.role || "", joinDate: match?.offer?.startDate || "",
    };
  });
  for (const { a, offer } of apps)
    if (!used.has(String(a._id)))
      list.push({ key: `application:${a._id}`, applicationId: String(a._id), name: offer?.name || a.name || "", email: a.email || "", phone: a.phone || "", role: offer?.role || "", joinDate: offer?.startDate || "" });
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

/** Work that still carries this person's name. */
async function openWork(userId?: string) {
  if (!userId) return null;
  const db = await getDb();
  const ids: any[] = [userId, ...(ObjectId.isValid(userId) ? [new ObjectId(userId)] : []), ...(/^\d{1,15}$/.test(userId) ? [Number(userId)] : [])];
  const [tasks, projects] = await Promise.all([
    db.collection("tasks").countDocuments({ assigneeId: { $in: ids }, status: { $nin: ["done", "completed", "archived"] } }),
    db.collection("projects").countDocuments({ "assignees.id": { $in: ids }, status: { $not: /^(completed|cancelled)$/i } }),
  ]);
  return { tasks, projects };
}

/* ---------- state ---------- */

export const findExit = async (id: string) => (ObjectId.isValid(id) ? (await records()).findOne({ _id: new ObjectId(id) }) : null);

export async function openExitLink(token: string) {
  if (!/^[a-f0-9]{48}$/.test(token)) return null;
  return (await records()).findOne({ token, expiresAt: { $gt: new Date() } });
}

const itemsOf = (r: Offboarding): ItemState[] => r.items.map((i) => ({ ...i, ...(r.checks[checkKey(i.key)] ?? { status: "open" as const }) }));
const checkKey = (key: string) => key.replace(/\./g, "_"); // a dot would be read as a path by MongoDB

export const exitState = (r: Offboarding): ExitState => ({
  name: r.name,
  role: r.role,
  lastDay: r.lastDay,
  version: r.version,
  questions: r.questions,
  answers: Object.fromEntries(r.questions.map((q) => [q.key, r.answers[checkKey(q.key)] ?? ""])),
  answeredAt: r.answeredAt?.toISOString() ?? null,
  items: itemsOf(r),
  signedAt: r.signedAt?.toISOString() ?? null,
  finished: !!r.finishedAt,
  letter: !!r.letterAt,
});

export const exitUrl = (r: { token: string }) => `${SITE()}/exit/${r.token}`;

export async function hrView(r: Offboarding) {
  const user: any = r.userId ? await findUserById(r.userId) : null;
  return {
    ...exitState(r),
    _id: String(r._id), email: r.email, phone: r.phone, reason: r.reason, joinDate: r.joinDate, groups: r.groups,
    skipped: r.skipped, extraQuestions: r.extraQuestions, extraItems: r.extraItems,
    userId: r.userId, applicationId: r.applicationId,
    url: exitUrl(r), sentAt: r.sentAt ?? null, linkExpired: r.expiresAt < new Date(),
    login: !user ? null : user.accessClosedAt ? "closed" : "open",
    work: user ? await openWork(r.userId) : null,
  };
}

export async function listExits() {
  const rows = await (await records()).find({}, { projection: { token: 0 } }).sort({ createdAt: -1 }).toArray();
  return rows.map((r) => {
    const items = itemsOf(r);
    return {
      _id: String(r._id), name: r.name, role: r.role, lastDay: r.lastDay, reason: r.reason,
      done: Number(!!r.answeredAt) + items.filter(itemReady).length + Number(!!r.signedAt),
      total: 2 + items.length,
      status: r.finishedAt ? "finished" : r.signedAt ? "check" : "waiting",
    };
  });
}

/* ---------- papers ---------- */

const fileName = (r: Offboarding, paper: Paper, signed = false) =>
  `${paper === "letter" ? "Relieving-Letter" : "Exit-Declaration"}-${r.name.replace(/[^\w-]+/g, "-")}${signed ? "-Signed" : ""}.pdf`;
const today = () => new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);

type By = { name: string; image: Uint8Array; signedAt: Date; ip: string };
async function makePaper(r: Offboarding, paper: Paper, { by, praise = "" }: { by?: By; praise?: string } = {}): Promise<Resume> {
  const items = itemsOf(r).filter((i) => i.status === "done" || i.status === "approved");
  const bytes = await generateAgreementPdf({
    agreementNo: r.refNo,
    date: fmtDMY(today()),
    toName: r.name,
    documents: [
      paper === "letter"
        ? {
            title: "RELIEVING AND EXPERIENCE LETTER",
            subject: `Relieving from the position of ${r.role}`,
            blocks: [
              { type: "p", text: `This is to confirm that you worked with Pixelate Nest as ${r.role}${r.joinDate ? ` from ${fmtLong(r.joinDate)}` : ""} until ${fmtLong(r.lastDay)}.` },
              { type: "p", text: `You are relieved from your duties from the end of ${fmtLong(r.lastDay)}.` },
              ...(praise ? [{ type: "p" as const, text: praise }] : []),
              { type: "p", text: "Your duty to keep company and client information confidential continues after you leave." },
              { type: "p", text: "We thank you for your work and wish you the best for your future." },
            ],
          }
        : {
            title: "EXIT DECLARATION",
            subject: "Handover and confidentiality on leaving",
            blocks: [
              { type: "kv", label: "Position", value: r.role },
              { type: "kv", label: "Last working day", value: fmtLong(r.lastDay) },
              { type: "p", text: "By signing this declaration you confirm the following:" },
              {
                type: "bullets",
                items: [
                  "The answers you gave on the exit page are true and complete to the best of your knowledge",
                  "You have returned all company property that was with you",
                  "You have not kept any copy of company or client files, passwords or data",
                  "You will not use any company or client account after your last working day",
                  "You will keep company and client information confidential after you leave, as agreed in your NDA if you signed one",
                ],
              },
              ...(items.length ? [{ type: "p" as const, text: "These steps are marked as done:" }, { type: "bullets" as const, items: items.map((i) => i.label) }] : []),
              { type: "p", text: "This declaration does not change any payment that is due to you or to the company." },
            ],
          },
    ],
    signatory: SIGNATORY,
    recipient: paper === "declaration" ? { name: r.name, designation: r.role } : undefined,
    signature: by,
    docTitle: `${paper === "letter" ? "Relieving Letter" : "Exit Declaration"} - ${r.name}`,
  });
  return { filename: fileName(r, paper, !!by), mime: "application/pdf", content: Buffer.from(bytes) };
}

/** The stored copy when it was signed or sent, else a draft made now. */
export async function paperFile(r: Offboarding, paper: Paper, praise = ""): Promise<Resume> {
  const stored = await (await files()).findOne({ _id: `${r._id}:${paper}` });
  return stored ? { filename: fileName(r, paper, paper === "declaration"), mime: "application/pdf", content: bytesOf(stored.pdf) } : makePaper(r, paper, { praise });
}

/* ---------- HR ---------- */

const ownKey = (label: string) => `own_${createHash("sha256").update(label).digest("hex").slice(0, 10)}`;

/** Starts an offboarding, or changes one that is not signed yet. Answers to questions that stay are kept. */
export async function saveExit(input: Input, id?: string): Promise<Offboarding> {
  const col = await records();
  const old = id ? await findExit(id) : null;
  if (id && !old) throw new ExitError("Not found", 404);
  if (old?.signedAt || old?.finishedAt) throw new ExitError("This is already signed or finished, so it cannot be changed.", 409);

  const plan = planFor(input.groups, input.reason);
  const on = (x: { key: string }) => !input.skipped.includes(x.key);
  const questions = [...plan.questions.filter(on), ...input.extraQuestions.map((label) => ({ key: ownKey(label), label }))];
  const items = [...plan.items.filter(on), ...input.extraItems.map((label) => ({ key: ownKey(label), label }))];
  if (!questions.length) throw new ExitError("Please keep at least one question.");

  // who it is about stays the same once it is started
  const person = old ? { userId: old.userId, applicationId: old.applicationId } : { userId: input.userId || undefined, applicationId: input.applicationId || undefined };
  if (!old) {
    const same = [{ email: input.email }, ...(person.userId ? [{ userId: person.userId }] : []), ...(person.applicationId ? [{ applicationId: person.applicationId }] : [])];
    if (await col.findOne({ finishedAt: { $exists: false }, $or: same })) throw new ExitError(`Offboarding for ${input.name} is already started. Open it from the list.`, 409);
  }
  const fields = { ...input, ...person, questions, items, version: randomBytes(8).toString("hex"), expiresAt: new Date(Date.now() + LINK_MS) };
  if (old) {
    const added = questions.some((q) => !old.questions.some((x) => x.key === q.key));
    await col.updateOne({ _id: old._id }, { $set: fields, ...(added ? { $unset: { answeredAt: "" } } : {}) }, { ignoreUndefined: true });
    return (await findExit(String(old._id)))!;
  }
  const counter: any = await (await getDb()).collection<{ _id: string; seq: number }>("counters")
    .findOneAndUpdate({ _id: "exit" }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
  const seq = counter?.seq ?? counter?.value?.seq;
  const record: Offboarding = { _id: new ObjectId(), token: randomBytes(24).toString("hex"), refNo: `KTSLLP/EXIT/${String(seq).padStart(4, "0")}`, createdAt: new Date(), ...fields, answers: {}, checks: {} };
  await col.insertOne(record, { ignoreUndefined: true });
  return (await findExit(String(record._id)))!;
}

const renew = async (r: Offboarding, set: Partial<Offboarding> = {}) =>
  (await records()).updateOne({ _id: r._id }, { $set: { ...set, expiresAt: new Date(Date.now() + LINK_MS) } });

/** Mails the private link. Later it is a reminder of what is left. */
export async function sendExitLink(r: Offboarding) {
  const s = exitState(r);
  if (s.letter) return sendLetter(r);
  if (s.signedAt || s.finished) throw new ExitError("Nothing is left for this person to do.", 409);
  await renew(r); // a reminder must not point to a link that has run out
  const left = [!s.answeredAt && "Answer the handover questions", ...s.items.filter((i) => !itemReady(i)).map((i) => i.label), "Sign the exit declaration"].filter(Boolean);
  await sendMail(
    r.email,
    r.sentAt ? "Please complete your exit steps" : "Your exit steps at Pixelate Nest",
    `Hi ${r.name},\n\nYour last working day as ${r.role} is ${fmtLong(r.lastDay)}. Please complete these steps before then:\n- ${left.join("\n- ")}\n\nThis link is only for you, so do not share it.${BYE}`,
    { replyTo: hrEmail(), button: { label: "Open my exit page", url: exitUrl(r) } },
  );
  await (await records()).updateOne({ _id: r._id }, { $set: { sentAt: new Date() } });
}

export async function reviewItem(r: Offboarding, key: string, approve: boolean, reason: string) {
  const item = r.items.find((i) => i.key === key);
  if (!item) throw new ExitError("Not found", 404);
  if (r.finishedAt) throw new ExitError("This offboarding is finished.", 409);
  const k = checkKey(key);
  // HR can also tick a thing the person never marked, for example a laptop that is already on the desk
  await (await records()).updateOne({ _id: r._id }, {
    $set: { [`checks.${k}.status`]: approve ? "approved" : "rejected", ...(approve ? {} : { [`checks.${k}.reason`]: reason }) },
    ...(approve ? { $unset: { [`checks.${k}.reason`]: "" } } : {}),
  } as any);
  if (approve) return;
  await renew(r);
  await sendMail(r.email, `Still open: ${item.label}`, `Hi ${r.name},\n\nThis step is not complete yet: ${item.label}\nReason: ${reason}\n\nPlease finish it and mark it again on your exit page.${BYE}`, {
    replyTo: hrEmail(),
    button: { label: "Open my exit page", url: exitUrl(r) },
  });
}

/** Closing stops every way to sign in and signs the person out on all devices. Nothing is deleted. */
export async function setAccess(r: Offboarding, open: boolean, by: { id?: unknown; email?: string }) {
  if (!r.userId) throw new ExitError("This person has no login.", 404);
  if (!open && String(by.id) === r.userId) throw new ExitError("You cannot close your own login.", 409);
  const user: any = await findUserById(r.userId);
  if (!user) throw new ExitError("The login of this person was not found. It may be deleted.", 404);
  if (String(user.role).toLowerCase() === "client") throw new ExitError("This is a client login.", 409);
  await (await usersCol()).updateOne({ _id: user._id }, open ? { $unset: { accessClosedAt: "" } } : { $set: { accessClosedAt: new Date() } });
  if (!open) await revokeSessions(user._id);
  await audit(open ? "access_opened" : "access_closed", user.email, `Login ${open ? "opened again" : "closed"} from offboarding`, { by: by.email });
}

const sendLetter = async (r: Offboarding) =>
  sendMail(r.email, "Your relieving letter from Pixelate Nest", `Hi ${r.name},\n\nYour offboarding is complete and your relieving letter is attached. Thank you for your work with us. We wish you the best.${BYE}`, { replyTo: hrEmail(), files: [await paperFile(r, "letter")] });

/** Closes the login and the record. The letter can also be sent later. With `letter`, the relieving letter is stored and mailed. */
export async function finishExit(r: Offboarding, { letter, praise }: { letter: boolean; praise: string }, by: { id?: unknown; email?: string }) {
  if (r.finishedAt && (r.letterAt || !letter)) throw new ExitError("This offboarding is already finished.", 409);
  const paper = letter ? await makePaper(r, "letter", { praise }) : null;
  if (!r.finishedAt && r.userId && (await findUserById(r.userId))) await setAccess(r, false, by);
  const now = new Date();
  if (paper) await (await files()).updateOne({ _id: `${r._id}:letter` }, { $set: { pdf: new Binary(paper.content) } }, { upsert: true });
  await renew(r, { finishedAt: r.finishedAt ?? now, ...(paper ? { letterAt: now } : {}) });
  if (paper) await sendLetter(r);
}

/** Started by mistake, or the person stays. The login opens again. */
export async function cancelExit(r: Offboarding, by: { id?: unknown; email?: string }) {
  if (r.signedAt || r.finishedAt) throw new ExitError("This is already signed or finished, so it cannot be cancelled.", 409);
  const user: any = r.userId ? await findUserById(r.userId) : null;
  if (user?.accessClosedAt) await setAccess(r, true, by);
  await (await records()).deleteOne({ _id: r._id });
}

/* ---------- the person who leaves ---------- */

const mustBeOpen = (r: Offboarding) => {
  if (r.signedAt || r.finishedAt) throw new ExitError("This is already signed, so it cannot be changed. Please contact HR.", 409);
};
// also in the update itself, so a change from a second tab cannot slip in after the signature
const stillOpen = (r: Offboarding) => ({ _id: r._id, version: r.version, signedAt: { $exists: false }, finishedAt: { $exists: false } });
const changed = () => new ExitError("This page was changed just now. Please reload it.", 409);

export async function saveAnswers(r: Offboarding, input: unknown, submit: boolean) {
  mustBeOpen(r);
  const given = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const answers: Record<string, string> = {};
  for (const q of r.questions) {
    const text = String(given[q.key] ?? "").trim().slice(0, MAX_ANSWER);
    answers[checkKey(q.key)] = q.options && !q.options.includes(text) ? "" : text;
  }
  const empty = r.questions.filter((q) => !answers[checkKey(q.key)]).length;
  if (submit && empty) throw new ExitError(`Please answer every question. ${empty} ${empty === 1 ? "is" : "are"} empty. Write "None" if there is nothing to say.`);
  const res = await (await records()).updateOne(stillOpen(r), submit ? { $set: { answers, answeredAt: new Date() } } : { $set: { answers }, $unset: { answeredAt: "" } });
  if (!res.matchedCount) throw changed();
}

export async function markItem(r: Offboarding, key: string, status: string, note: string) {
  mustBeOpen(r);
  if (!r.items.some((i) => i.key === key)) throw new ExitError("This step is not on your list.");
  if (status !== "done" && status !== "na" && status !== "open") throw new ExitError("Unknown status");
  const path = `checks.${checkKey(key)}`;
  const res = await (await records()).updateOne(
    { ...stillOpen(r), [`${path}.status`]: { $ne: "approved" } } as any,
    { $set: { [path]: { status, ...(note ? { note: note.slice(0, MAX_NOTE) } : {}) } } } as any,
  );
  if (!res.matchedCount) throw new ExitError("HR has already confirmed this step. Please reload the page.", 409);
}

export async function signExit(r: Offboarding, by: { name: string; image: Buffer; ip: string; userAgent: string; version: string }) {
  if (r.signedAt) return false;
  mustBeOpen(r);
  const s = exitState(r);
  if (!s.answeredAt || !s.items.every(itemReady)) throw new ExitError("Please finish the questions and the handover list first.", 409);
  if (by.version !== r.version) throw changed();
  const signedAt = new Date();
  const signed = async (at: Date) => { await (await records()).updateOne({ _id: r._id, signedAt: { $exists: false } }, { $set: { signedAt: at } }); };
  const pdf = await makePaper(r, "declaration", { by: { ...by, signedAt } }).catch((e) => {
    console.error("[offboarding] PDF failed:", e);
    throw new ExitError("The signature could not be added. Please clear it and sign again.", 422);
  });
  try {
    await (await files()).insertOne({ _id: `${r._id}:declaration`, name: by.name, signedAt, ip: by.ip, userAgent: by.userAgent.slice(0, 300), pdf: new Binary(pdf.content) });
  } catch (e: any) {
    if (e?.code !== 11000) throw e;
    // signed in another tab at the same moment; the first one counts
    await signed((await (await files()).findOne({ _id: `${r._id}:declaration` }, { projection: { signedAt: 1 } }))?.signedAt ?? signedAt);
    return false;
  }
  await signed(signedAt);
  return true;
}

/** Mails after the signature. Runs after the response and never throws. */
export async function afterSigning(r: Offboarding) {
  const report = (e: Error) => console.error("[offboarding] mail failed:", e.message);
  try {
    const signed = [await paperFile(r, "declaration")];
    const qa = r.questions.map((q) => `${q.label}\n${r.answers[checkKey(q.key)] || "-"}`).join("\n\n");
    await Promise.all([
      sendMail(r.email, "Your signed exit declaration", `Hi ${r.name},\n\nThank you. Your signed exit declaration is attached for your records.${BYE}`, { replyTo: hrEmail(), files: signed }).catch(report),
      sendMail(hrEmail(), `${r.name} completed the exit steps`, `${r.name} (${r.role}) answered the questions, marked the handover list and signed.\nLast working day: ${fmtLong(r.lastDay)}\n\nPlease check the handover and finish it in the dashboard: Team & Hiring > Offboarding.\n\n${qa}`, { replyTo: r.email, files: signed }).catch(report),
    ]);
  } catch (e: any) {
    report(e);
  }
}
