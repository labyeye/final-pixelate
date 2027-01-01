// Every save, delete and send goes through here: ask first, show progress, then say how it went.
// apiFetch and the optimistic helpers call this, so a new page gets it without doing anything.
// The modal itself is components/ui/action-modal.tsx; where it is not on the page (login), nothing is asked.

/** What the action is doing: picks the words and the flying icon in the modal. */
export type ActionKind = "create" | "update" | "save" | "send" | "delete" | "download" | "other";
const WORDS: Record<ActionKind, { working: string; done: string; failed: string }> = {
  create: { working: "Creating…", done: "Created successfully", failed: "Could not create" },
  update: { working: "Updating…", done: "Updated successfully", failed: "Could not update" },
  save: { working: "Saving…", done: "Saved successfully", failed: "Could not save" },
  send: { working: "Sending…", done: "Sent successfully", failed: "Could not send" },
  delete: { working: "Deleting…", done: "Deleted successfully", failed: "Could not delete" },
  download: { working: "Preparing your download…", done: "Download started", failed: "Could not download" },
  other: { working: "Working…", done: "Done successfully", failed: "Could not complete" },
};
/** The button's own word decides first; a button that says neither goes by the request method. */
function kindOf(method: string, label: string): ActionKind {
  if (method === "DELETE") return "delete";
  if (/\b(re)?send\b/i.test(label)) return "send";
  if (/^(create|add|new)\b/i.test(label)) return "create";
  if (method === "PUT" || method === "PATCH" || /^(update|edit|change)\b/i.test(label)) return "update";
  if (/^(save|submit|record)\b/i.test(label)) return "save";
  return "other";
}

export type ActionView =
  | { phase: "idle" }
  | { phase: "confirm"; title: string; body?: string; yes: string; danger?: boolean; input?: { label: string; mustEqual?: string; required?: boolean } }
  | { phase: "working"; kind: ActionKind; title: string; full?: boolean }
  | { phase: "result"; ok: boolean; title: React.ReactNode; body?: React.ReactNode };

export type Question = { title: string; body?: string; yes?: string; danger?: boolean; input?: { label: string; mustEqual?: string; required?: boolean } };

const IDLE: ActionView = { phase: "idle" };
let view: ActionView = IDLE;
const listeners = new Set<() => void>();
const show = (next: ActionView) => { view = next; listeners.forEach((l) => l()); };
export const actionView = { get: () => view, server: () => IDLE, subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; } };

let mounted = false;
export function mountActionModal() {
  mounted = true;
  return () => { mounted = false; show(IDLE); };
}

// One "yes" covers everything a single click sets off, such as an upload followed by a save.
let click = { id: 0, label: "", about: "" };
let approved = -1;
let cancelled = -1;

export function noteClick(label: string, about: string, alreadyAsked: boolean) {
  click = { id: click.id + 1, label, about };
  if (alreadyAsked) approve();
}

let pending = 0;
let done = 0;
let failed = 0;
let error = "";
let lastKind: ActionKind = "other";
let endedAt = 0;
let message: { ok: boolean; title: React.ReactNode; body?: React.ReactNode } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function approve() {
  approved = click.id;
  done = failed = endedAt = 0;
  error = "";
  message = null;
  clearTimeout(timer);
}

let answerWith: ((text: string | null) => void) | null = null;
let asking: Promise<string | null> | null = null;

function ask(q: Question): Promise<string | null> {
  if (asking) return asking;
  asking = new Promise<string | null>((resolve) => {
    answerWith = resolve;
    // lets a menu that was just clicked finish closing before the modal takes the focus
    setTimeout(() => show({ phase: "confirm", yes: "Yes, continue", ...q }), 30);
  }).finally(() => { asking = null; });
  return asking;
}

/** The modal's buttons: text (may be empty) for yes, null for cancel. */
export function answer(text: string | null) {
  if (text === null) cancelled = click.id;
  else approve();
  show(IDLE);
  answerWith?.(text);
  answerWith = null;
}

let seen: (() => void)[] = [];
export function closeResult() {
  show(IDLE);
  seen.forEach((f) => f());
  seen = [];
}
/** The next step of this action has its own modal, so do not show a result here. A toast after this is a normal toast. */
export function handOff() {
  clearTimeout(timer);
  message = null;
  endedAt = 0;
  if (view.phase !== "idle") closeResult();
}
/** Waits until the person has closed the result of this action. For pages that reload afterwards. */
export const resultSeen = () => (mounted && (view.phase !== "idle" || pending) ? new Promise<void>((resolve) => { seen.push(resolve); }) : Promise.resolve());

/** Replaces window.confirm, for a question that needs its own words. */
export async function askConfirm(q: string | Question): Promise<boolean> {
  const question = typeof q === "string" ? { title: q, danger: /delete|remove|trash/i.test(q) } : q;
  if (!mounted) return window.confirm(question.title);
  return (await ask({ yes: question.danger ? "Yes, delete" : undefined, ...question } as Question)) !== null;
}

/** Replaces window.prompt. Null when cancelled. */
export async function askText(q: Question): Promise<string | null> {
  if (!mounted) return window.prompt(q.title);
  return ask({ input: { label: "" }, ...q });
}

/** Asks before a change unless this click was already confirmed. False when the person cancels. */
export async function allowWrite(method: string): Promise<boolean> {
  if (!mounted || click.id === 0 || approved === click.id || view.phase === "working") return true;
  if (cancelled === click.id) return false;
  const danger = method === "DELETE" || /^(delete|remove)/i.test(click.label);
  const fallback = method === "DELETE" ? "Delete this" : "Do you want to continue";
  const label = click.label || fallback;
  const text = await ask({
    title: /[?…]$/.test(label) ? label : `${label}?`,
    body: click.about || (danger ? "Please check before you delete." : "Nothing changes until you confirm."),
    yes: danger ? "Yes, delete" : "Yes, continue",
    danger,
  });
  return text !== null;
}

export class ActionCancelled extends Error {
  constructor() { super("Cancelled"); }
}
/** What apiFetch returns when the person pressed Cancel. */
export const cancelledResponse = () => new Response(JSON.stringify({ error: "Cancelled" }), { status: 499, headers: { "Content-Type": "application/json" } });
export const wasCancelled = (res: Response) => res.status === 499;

/** Shows progress around one request. `more`: another request of the same action follows, so do not report yet. */
export async function trackWrite(method: string, more: boolean, send: () => Promise<Response>): Promise<Response> {
  if (!mounted || click.id === 0) return send();
  pending++;
  lastKind = kindOf(method, click.label);
  clearTimeout(timer);
  if (view.phase !== "working" || view.full) show({ phase: "working", kind: lastKind, title: WORDS[lastKind].working });
  let ok = false;
  try {
    const res = await send();
    ok = res.ok;
    if (!ok) error = (await res.clone().json().catch(() => null))?.error || `Request failed (${res.status})`;
    return res;
  } catch (e) {
    error = "Could not reach the server. Check your internet and try again.";
    throw e;
  } finally {
    pending--;
    endedAt = Date.now();
    if (ok) done++;
    else failed++;
    // the page usually reports in its own words right after; wait a moment for that
    finishIn(more && ok ? 120_000 : 700);
  }
}

/** A success first lets the progress bar reach the end, like the WhatsApp send modal. */
function showOutcome(result: Extract<ActionView, { phase: "result" }>) {
  if (view.phase !== "working" || !result.ok) return show(result);
  const full: ActionView = { ...view, full: true };
  show(full);
  setTimeout(() => { if (view === full && !pending) show(result); }, 500);
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Shows the same progress and result around making a file. `make` builds and saves it, and throws when it cannot. */
export async function trackDownload(make: () => unknown): Promise<void> {
  // "Save & download": the save already has its own result, shown once the file is ready too
  const afterSave = approved === click.id && !!endedAt && Date.now() - endedAt < 15_000;
  pending++;
  clearTimeout(timer);
  let problem: string | null = null;
  try {
    await wait(30); // lets the export menu finish closing before the modal takes the focus
    if (mounted) show({ phase: "working", kind: "download", title: WORDS.download.working });
    // building a PDF blocks the page, so let the modal appear first; a quick CSV stays long enough to be seen
    const [made] = await Promise.allSettled([wait(50).then(make), wait(900)]);
    if (made.status === "rejected") {
      console.error("Download failed", made.reason);
      problem = (made.reason as Error)?.message || "Please try again.";
    }
  } finally {
    pending--;
  }
  if (problem !== null) {
    message = null;
    return showResult(false, afterSave ? "Saved, but the file could not be downloaded" : WORDS.download.failed, problem);
  }
  if (!mounted) return;
  if (afterSave) return finishIn(50);
  const result = { phase: "result" as const, ok: true, title: WORDS.download.done, body: "Check your downloads folder." };
  showOutcome(result);
  // nothing to decide here, so it closes by itself
  setTimeout(() => { if (view === result) closeResult(); }, 3000);
}

function finishIn(ms: number) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (pending || view.phase === "confirm") return;
    const ok = !failed;
    // add the server's own reason when the page only says that it failed
    if (message && !message.ok && error && (message.body === undefined || typeof message.body === "string") && !`${message.title} ${message.body ?? ""}`.includes(error))
      message.body = [message.body, error].filter(Boolean).join("\n");
    showOutcome({
      phase: "result",
      ...(message ?? {
        ok,
        title: ok ? WORDS[lastKind].done : done ? "Only part of it worked" : WORDS[lastKind].failed,
        body: ok ? undefined : error,
      }),
    });
    message = null;
  }, ms);
}

/** A toast that belongs to a confirmed action becomes the result modal. False: show it as a normal toast. */
export function reportToast(t: { title?: React.ReactNode; description?: React.ReactNode; variant?: string | null }): boolean {
  if (!mounted) return false;
  if (cancelled === click.id) return true; // the "failed" message of something the person cancelled
  if (approved !== click.id || !(pending || (endedAt && Date.now() - endedAt < 15_000))) return false;
  message = { ok: t.variant !== "destructive" && !(failed && !done), title: t.title ?? t.description, body: t.title ? t.description : undefined };
  if (!pending) finishIn(50);
  return true;
}

/** Success or failure in the modal, for pages that report without a toast. */
export function showResult(ok: boolean, title: React.ReactNode, body?: React.ReactNode) {
  if (cancelled === click.id) return;
  if (!mounted) return window.alert(String(title));
  if (!ok && approved === click.id && failed) body ??= error; // the server's own reason
  if (pending) { message = { ok, title, body }; return; }
  clearTimeout(timer);
  showOutcome({ phase: "result", ok, title, body });
}
