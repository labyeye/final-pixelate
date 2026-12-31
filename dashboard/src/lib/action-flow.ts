// Every save, delete and send goes through here: ask first, show progress, then say how it went.
// apiFetch and the optimistic helpers call this, so a new page gets it without doing anything.
// The modal itself is components/ui/action-modal.tsx; where it is not on the page (login), nothing is asked.

export type ActionView =
  | { phase: "idle" }
  | { phase: "confirm"; title: string; body?: string; yes: string; danger?: boolean; input?: { label: string; mustEqual?: string; required?: boolean } }
  | { phase: "working"; title: string }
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
let lastMethod = "";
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
  lastMethod = method;
  clearTimeout(timer);
  if (view.phase !== "working") show({ phase: "working", title: method === "DELETE" ? "Deleting…" : "Working…" });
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

function finishIn(ms: number) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (pending || view.phase === "confirm") return;
    const ok = !failed;
    // add the server's own reason when the page only says that it failed
    if (message && !message.ok && error && (message.body === undefined || typeof message.body === "string") && !`${message.title} ${message.body ?? ""}`.includes(error))
      message.body = [message.body, error].filter(Boolean).join("\n");
    show({
      phase: "result",
      ...(message ?? {
        ok,
        title: ok ? (lastMethod === "DELETE" ? "Deleted successfully" : "Done successfully") : done ? "Only part of it worked" : lastMethod === "DELETE" ? "Could not delete" : "Could not complete",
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
  show({ phase: "result", ok, title, body });
}
