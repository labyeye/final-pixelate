// Task alerts: "when <trigger> happens and the conditions hold, send these email / WhatsApp messages".
// Event triggers fire from the tasks API routes; due_soon / overdue are swept by /api/cron/task-alerts.
// Nothing here throws into a caller. Email uses the company mailbox (EMAIL / APP_PASSWORD), WhatsApp the
// company Cloud API number (META_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID) - the same ones the rest of the app uses.
import nodemailer from "nodemailer";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { logWaSent, renderTemplate } from "@/lib/wa-log";

export const TRIGGERS = ["assigned", "status_changed", "due_soon", "overdue", "completed", "comment_added", "manual"] as const;
export type AlertTrigger = (typeof TRIGGERS)[number];

export const STATUS_LABEL: Record<string, string> = {
  "not-started": "Not Started",
  "in-progress": "In Progress",
  done: "Awaiting Review",
  issues: "Issues",
  completed: "Completed",
  archived: "Archived",
};
const PRIORITY_LABEL: Record<string, string> = { low: "Low", medium: "Medium", high: "High" };
const CLOSED = ["completed", "archived"];

export interface AlertRecipients {
  assignee?: boolean;
  creator?: boolean;
  client?: boolean;
  custom?: string[];
}
export interface AlertRule {
  id: string;
  enabled: boolean;
  trigger: AlertTrigger;
  offsetMinutes?: number; // due_soon: how long before the deadline
  repeat?: "once" | "daily"; // overdue
  conditions?: { field: string; op: string; value: string }[];
  email?: { enabled: boolean; to: AlertRecipients; subject: string; body: string };
  whatsapp?: { enabled: boolean; to: AlertRecipients; text: string; templateName?: string; vars?: string[] };
  firedKeys?: string[];
}

export const VARIABLES = [
  { key: "recipient_name", label: "Recipient name" },
  { key: "task_title", label: "Task title" },
  { key: "task_description", label: "Task description" },
  { key: "due_date", label: "Due date & time" },
  { key: "priority", label: "Priority" },
  { key: "status", label: "Status" },
  { key: "assignee_name", label: "Assigned to" },
  { key: "project", label: "Project" },
  { key: "client_name", label: "Client name" },
  { key: "company", label: "Company" },
  { key: "task_link", label: "Task link" },
  { key: "comment", label: "Latest remark" },
];

// Same keys for email and WhatsApp so one pick fills both.
export const LIBRARY = [
  {
    key: "task_assigned", name: "New task assigned", category: "Assignment", trigger: "assigned", emoji: "📌",
    subject: "New task assigned: {{task_title}}",
    email: "Hi {{recipient_name}},\n\nA new task has been assigned to {{assignee_name}}.\n\nTask: {{task_title}}\nProject: {{project}}\nPriority: {{priority}}\nDue: {{due_date}}\n\n{{task_description}}\n\nOpen the task: {{task_link}}\n\nThanks,\n{{company}}",
    whatsapp: "📌 *New task assigned*\n\nHi {{recipient_name}}, *{{task_title}}* has been assigned to {{assignee_name}}.\nPriority: {{priority}}\nDue: {{due_date}}\n\n{{task_link}}",
    waVars: ["recipient_name", "task_title", "due_date", "priority"],
  },
  {
    key: "due_soon", name: "Due soon reminder", category: "Reminder", trigger: "due_soon", emoji: "⏰",
    subject: "Reminder: {{task_title}} is due {{due_date}}",
    email: "Hi {{recipient_name}},\n\nThis is a reminder that the following task is due soon.\n\nTask: {{task_title}}\nDue: {{due_date}}\nPriority: {{priority}}\nStatus: {{status}}\n\nOpen the task: {{task_link}}\n\nThanks,\n{{company}}",
    whatsapp: "⏰ *Reminder*\n\nHi {{recipient_name}}, *{{task_title}}* is due {{due_date}}.\nStatus: {{status}}\n\n{{task_link}}",
    waVars: ["recipient_name", "task_title", "due_date", "status"],
  },
  {
    key: "overdue", name: "Overdue alert", category: "Reminder", trigger: "overdue", emoji: "🚨",
    subject: "Overdue: {{task_title}}",
    email: "Hi {{recipient_name}},\n\nThe task below has passed its deadline and is still {{status}}.\n\nTask: {{task_title}}\nWas due: {{due_date}}\nAssigned to: {{assignee_name}}\n\nPlease update it or reply with a new date.\n{{task_link}}\n\nThanks,\n{{company}}",
    whatsapp: "🚨 *Task overdue*\n\nHi {{recipient_name}}, *{{task_title}}* was due {{due_date}} and is still {{status}}.\n\nPlease update it: {{task_link}}",
    waVars: ["recipient_name", "task_title", "due_date", "status"],
  },
  {
    key: "task_completed", name: "Task completed", category: "Update", trigger: "completed", emoji: "✅",
    subject: "Completed: {{task_title}}",
    email: "Hi {{recipient_name}},\n\nGood news - {{task_title}} has been marked as completed.\n\nDone by: {{assignee_name}}\n\nThanks,\n{{company}}",
    whatsapp: "✅ *Task completed*\n\nHi {{recipient_name}}, *{{task_title}}* is done. Thanks for the support!",
    waVars: ["recipient_name", "task_title"],
  },
  {
    key: "status_update", name: "Status update", category: "Update", trigger: "status_changed", emoji: "🔄",
    subject: "{{task_title}} is now {{status}}",
    email: "Hi {{recipient_name}},\n\nThe status of {{task_title}} has changed to {{status}}.\n\nRemark: {{comment}}\nPriority: {{priority}}\nDue: {{due_date}}\n\nOpen the task: {{task_link}}\n\nThanks,\n{{company}}",
    whatsapp: "🔄 *Status update*\n\nHi {{recipient_name}}, *{{task_title}}* is now *{{status}}*.\n\n{{task_link}}",
    waVars: ["recipient_name", "task_title", "status"],
  },
  {
    key: "new_comment", name: "New remark", category: "Update", trigger: "comment_added", emoji: "💬",
    subject: "New remark on {{task_title}}",
    email: "Hi {{recipient_name}},\n\nThere is a new remark on {{task_title}}:\n\n\"{{comment}}\"\n\nOpen the task: {{task_link}}\n\nThanks,\n{{company}}",
    whatsapp: "💬 *New remark* on *{{task_title}}*\n\n\"{{comment}}\"\n\n{{task_link}}",
    waVars: ["recipient_name", "task_title", "comment"],
  },
  {
    key: "client_documents", name: "Ask client for documents", category: "Client", trigger: "manual", emoji: "📎",
    subject: "Documents needed: {{task_title}}",
    email: "Dear {{client_name}},\n\nTo move forward with {{task_title}}, could you please share the required documents/details by {{due_date}}?\n\n{{task_description}}\n\nThank you,\n{{company}}",
    whatsapp: "Hello {{client_name}}, to move ahead with *{{task_title}}* please share the required documents/details by {{due_date}}.\n\nThank you,\n{{company}}",
    waVars: ["client_name", "task_title", "due_date", "company"],
  },
  {
    key: "client_followup", name: "Client follow-up", category: "Client", trigger: "manual", emoji: "🤝",
    subject: "Following up: {{task_title}}",
    email: "Dear {{client_name}},\n\nJust following up on {{task_title}}. Please let us know if you need anything from our side.\n\nWarm regards,\n{{company}}",
    whatsapp: "Hello {{client_name}}, following up on *{{task_title}}*. Let us know if you need anything from our side.\n\n{{company}}",
    waVars: ["client_name", "task_title", "company"],
  },
];

/* ---------- pure helpers (covered by scripts/check-task-alerts.ts) ---------- */

export const fillVars = (tpl: string, vars: Record<string, any>) =>
  String(tpl || "").replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (vars[k] == null || vars[k] === "" ? "-" : String(vars[k])));

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Plain-text body -> safe HTML: everything is escaped first, then only http(s) URLs become links.
export const toHtml = (text: string, company: string) => {
  const body = escapeHtml(text).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#024BAB">$1</a>').replace(/\n/g, "<br>");
  return `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111;line-height:1.55;max-width:560px;margin:auto;border:2px solid #111;padding:20px">${body}</div><p style="font-family:Arial,sans-serif;font-size:11px;color:#888;text-align:center">Sent by ${escapeHtml(company)} via task alerts</p>`;
};

const asList = (v: any): string[] => (Array.isArray(v) ? v : String(v ?? "").split(",")).map((x) => String(x).trim()).filter(Boolean);

function conditionHolds(c: { field: string; op: string; value: any }, task: any): boolean {
  const v = c.value;
  switch (c.field) {
    case "priority":
    case "status": {
      const cur = String(task[c.field]);
      if (c.op === "is_not") return cur !== String(v);
      if (c.op === "in") return asList(v).includes(cur);
      return cur === String(v);
    }
    case "tag": {
      const tags = (task.tags || []).map((t: string) => t.toLowerCase());
      const want = asList(v).map((t) => t.toLowerCase());
      return c.op === "is_not" ? !want.some((t) => tags.includes(t)) : want.some((t) => tags.includes(t));
    }
    case "has_project": {
      const has = !!task.projectId;
      return String(v) === "false" ? !has : has;
    }
    case "has_attachments": {
      const has = (task.references || []).length > 0;
      return String(v) === "false" ? !has : has;
    }
    case "checklist_done": {
      const list = task.checklist || [];
      const pct = list.length ? (list.filter((i: any) => i?.done).length / list.length) * 100 : 0;
      return c.op === "lte" ? pct <= Number(v) : pct >= Number(v);
    }
    default:
      return true;
  }
}
export const matchesConditions = (conds: any[] | undefined, task: any) => (conds || []).every((c) => conditionHolds(c, task));

type Person = { name?: string; email?: string; phone?: string };

export function resolveRecipients(people: { assignee?: Person; creator?: Person; client?: Person }, to: AlertRecipients = {}) {
  const emails = new Map<string, Person>();
  const phones = new Map<string, Person>();
  const add = (p?: Person) => {
    if (!p) return;
    if (p.email) emails.set(p.email.toLowerCase(), p);
    const d = (p.phone || "").replace(/\D/g, "");
    if (d.length >= 10) phones.set(d.slice(-10), p);
  };
  if (to.assignee) add(people.assignee);
  if (to.creator) add(people.creator);
  if (to.client) add(people.client);
  for (const c of to.custom || []) {
    if (/^\S+@\S+\.\S+$/.test(c)) emails.set(c.toLowerCase(), { email: c });
    else if (c.replace(/\D/g, "").length >= 10) phones.set(c.replace(/\D/g, "").slice(-10), { phone: c });
  }
  return { emails: [...emails.values()], phones: [...phones.values()] };
}

const istDay = (d: Date) => new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

// Which time-based key (if any) is due for this rule right now.
export function dueKey(rule: AlertRule, dueDate: any, now: Date): string | null {
  const due = new Date(dueDate);
  if (rule.trigger === "due_soon") {
    const start = new Date(due.getTime() - (rule.offsetMinutes || 0) * 60000);
    return now >= start && now < due ? `due_soon:${due.toISOString()}` : null;
  }
  if (rule.trigger === "overdue" && now >= due) {
    return rule.repeat === "daily" ? `overdue:${due.toISOString()}:${istDay(now)}` : `overdue:${due.toISOString()}`;
  }
  return null;
}

/** Clean rules coming from the browser. Keeps firedKeys of rules that already exist so editing never re-fires them. */
export function sanitizeAlerts(input: any, existing: AlertRule[] = []): AlertRule[] {
  if (!Array.isArray(input)) return existing;
  const old = new Map(existing.map((r) => [r.id, r]));
  const to = (t: any): AlertRecipients => ({
    assignee: !!t?.assignee,
    creator: !!t?.creator,
    client: !!t?.client,
    custom: asList(t?.custom).slice(0, 10),
  });
  return input.slice(0, 20).map((r: any) => {
    const id = typeof r?.id === "string" && r.id ? r.id.slice(0, 40) : new ObjectId().toString();
    return {
      id,
      enabled: r?.enabled !== false,
      trigger: (TRIGGERS as readonly string[]).includes(r?.trigger) ? r.trigger : "manual",
      offsetMinutes: Math.max(0, Math.min(60 * 24 * 30, Number(r?.offsetMinutes) || 0)),
      repeat: r?.repeat === "daily" ? "daily" : "once",
      conditions: (Array.isArray(r?.conditions) ? r.conditions : []).slice(0, 10).map((c: any) => ({
        field: String(c?.field || "").slice(0, 30), op: String(c?.op || "is").slice(0, 10), value: String(c?.value ?? "").slice(0, 200),
      })),
      email: { enabled: !!r?.email?.enabled, to: to(r?.email?.to), subject: String(r?.email?.subject || "").slice(0, 200), body: String(r?.email?.body || "").slice(0, 5000) },
      whatsapp: {
        enabled: !!r?.whatsapp?.enabled, to: to(r?.whatsapp?.to), text: String(r?.whatsapp?.text || "").slice(0, 2000),
        templateName: String(r?.whatsapp?.templateName || "").slice(0, 100), vars: asList(r?.whatsapp?.vars).slice(0, 10),
      },
      firedKeys: old.get(id)?.firedKeys || [],
    } as AlertRule;
  });
}

/* ---------- delivery ---------- */

const fmtDate = (d: any) =>
  d ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "No due date";

const taskLink = (task: any) =>
  `${process.env.DASHBOARD_URL || process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || ""}/tasks?open=${task._id}`;

async function loadPeople(db: any, task: any) {
  const one = async (col: string, id?: string) => {
    if (!id || !ObjectId.isValid(id)) return undefined;
    const d = await db.collection(col).findOne({ _id: new ObjectId(id) });
    return d ? ({ name: d.name || d.companyName || d.title, email: d.email, phone: d.phone || d.mobile || d.whatsapp } as Person) : undefined;
  };
  let client: Person | undefined;
  if (task.projectId && ObjectId.isValid(task.projectId)) {
    const p = await db.collection("projects").findOne({ _id: new ObjectId(task.projectId) });
    client = await one("clients", p?.clientId ? String(p.clientId) : undefined);
  }
  return { assignee: await one("users", task.assigneeId), creator: await one("users", task.createdBy), client };
}

async function logResult(db: any, taskId: any, trigger: string, channel: string, to: string, error?: string) {
  await db.collection("tasks").updateOne(
    { _id: taskId },
    { $push: { alertLog: { $each: [{ at: new Date(), trigger, channel, to, ok: !error, error: error ? error.slice(0, 300) : "" }], $slice: -50 } } } as any,
  ).catch(() => {});
}

async function sendMail(to: string, subject: string, text: string) {
  const { EMAIL, APP_PASSWORD } = process.env;
  if (!EMAIL || !APP_PASSWORD) throw new Error("Email credentials not configured on the server");
  const company = process.env.COMPANY_NAME || "Pixelate Nest";
  await nodemailer.createTransport({ service: "gmail", auth: { user: EMAIL, pass: APP_PASSWORD } }).sendMail({
    from: `"${company}" <${EMAIL}>`, to, subject, text, html: toHtml(text, company),
  });
}

async function sendWhatsapp(phone: string, text: string, templateName?: string, vars: string[] = []) {
  const token = process.env.META_ACCESS_TOKEN;
  const id = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !id) throw new Error("WhatsApp credentials not configured on the server");
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) digits = "91" + digits;
  const payload = templateName
    ? {
        messaging_product: "whatsapp", to: digits, type: "template",
        template: { name: templateName, language: { code: "en" }, components: vars.length ? [{ type: "body", parameters: vars.map((v) => ({ type: "text", text: String(v).slice(0, 500) })) }] : [] },
      }
    : { messaging_product: "whatsapp", to: digits, type: "text", text: { body: text.slice(0, 4000), preview_url: true } };
  const res = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION ?? "v21.0"}/${id}/messages`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  const d: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d?.error?.message || `WhatsApp error ${res.status}`);
  await logWaSent({
    phone: digits,
    messageId: d?.messages?.[0]?.id,
    templateName: templateName ?? null,
    message: templateName ? await renderTemplate(templateName, vars.map((text) => ({ text: String(text) }))) : text,
  });
}

function varsFor(task: any, recipient: Person, people: any, ctx: { comment?: string }) {
  return {
    recipient_name: recipient?.name || "there",
    task_title: task.title,
    task_description: (task.description || "").slice(0, 600),
    due_date: fmtDate(task.dueDate),
    priority: PRIORITY_LABEL[task.priority] || task.priority,
    status: STATUS_LABEL[task.status] || task.status,
    assignee_name: task.assigneeName || "Unassigned",
    project: task.projectTitle || "",
    client_name: people.client?.name || "",
    company: process.env.COMPANY_NAME || "Pixelate Nest",
    task_link: taskLink(task),
    comment: ctx.comment || "",
  };
}

/** Sends one rule's email and/or WhatsApp for a loaded task. Returns how many messages went out. */
async function deliverRule(db: any, task: any, rule: AlertRule, ctx: { trigger?: string; comment?: string } = {}) {
  const people = await loadPeople(db, task);
  const trigger = ctx.trigger || rule.trigger;
  let sent = 0;
  if (rule.email?.enabled) {
    for (const r of resolveRecipients(people, rule.email.to).emails) {
      const v = varsFor(task, r, people, ctx);
      try {
        await sendMail(r.email!, fillVars(rule.email.subject, v), fillVars(rule.email.body, v));
        sent++;
        await logResult(db, task._id, trigger, "email", r.email!);
      } catch (e: any) {
        await logResult(db, task._id, trigger, "email", r.email!, e.message);
      }
    }
  }
  if (rule.whatsapp?.enabled) {
    for (const r of resolveRecipients(people, rule.whatsapp.to).phones) {
      const v = varsFor(task, r, people, ctx);
      try {
        await sendWhatsapp(r.phone!, fillVars(rule.whatsapp.text, v), rule.whatsapp.templateName || undefined, (rule.whatsapp.vars || []).map((k) => (v as any)[k] || "-"));
        sent++;
        await logResult(db, task._id, trigger, "whatsapp", r.phone!);
      } catch (e: any) {
        await logResult(db, task._id, trigger, "whatsapp", r.phone!, e.message);
      }
    }
  }
  return sent;
}

/** Fire every enabled rule on this task for an event. Fire-and-forget. */
export function fireTaskEvent(taskId: any, trigger: AlertTrigger, ctx: { comment?: string } = {}) {
  (async () => {
    const db = await getDb();
    const task: any = await db.collection("tasks").findOne({ _id: new ObjectId(String(taskId)) });
    if (!task) return;
    for (const rule of (task.alerts || []) as AlertRule[]) {
      if (!rule.enabled || rule.trigger !== trigger || !matchesConditions(rule.conditions, task)) continue;
      await deliverRule(db, task, rule, { ...ctx, trigger });
    }
  })().catch((e) => console.error("[task-alerts] fireTaskEvent failed", trigger, e?.message));
}

/** "Send now": runs one rule ignoring its trigger and conditions. */
export async function sendRuleNow(taskId: string, ruleId: string) {
  const db = await getDb();
  const task: any = await db.collection("tasks").findOne({ _id: new ObjectId(taskId) });
  const rule = (task?.alerts || []).find((r: AlertRule) => r.id === ruleId);
  if (!rule) throw new Error("Alert not found");
  return deliverRule(db, task, rule, { trigger: "manual" });
}

/** Cron sweep for due_soon / overdue rules. */
export async function runTaskAlerts() {
  const db = await getDb();
  const now = new Date();
  const tasks: any[] = await db.collection("tasks").find({
    status: { $nin: CLOSED }, dueDate: { $nin: [null, ""] },
    alerts: { $elemMatch: { enabled: true, trigger: { $in: ["due_soon", "overdue"] } } },
  }).limit(1000).toArray();
  let fired = 0;
  for (const t of tasks) {
    for (const rule of (t.alerts || []) as AlertRule[]) {
      if (!rule.enabled) continue;
      const key = dueKey(rule, t.dueDate, now);
      if (!key) continue;
      // Claim the key atomically: only the run that records it sends, so overlapping runs can't double-send.
      const claim = await db.collection("tasks").updateOne(
        { _id: t._id, alerts: { $elemMatch: { id: rule.id, firedKeys: { $ne: key } } } },
        { $push: { "alerts.$.firedKeys": key } } as any,
      );
      if (!claim.modifiedCount) continue;
      if (matchesConditions(rule.conditions, t)) fired += await deliverRule(db, t, rule, { trigger: rule.trigger });
    }
  }
  return { checked: tasks.length, sent: fired };
}
