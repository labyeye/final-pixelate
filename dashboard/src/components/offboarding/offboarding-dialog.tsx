"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, CheckCircle2, Circle, Copy, Download, FileText, Loader2, Lock, Send, Unlock, X } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { askConfirm } from "@/lib/action-flow";
import { waNumber } from "@/lib/send-flow";
import { fmtLong } from "@/lib/agreement-templates";
import {
  GROUPS, GROUP_KEYS, REASONS, groupsFor, itemReady, planFor,
  type ExitPerson, type ExitState, type GroupKey, type ItemState, type Reason,
} from "@/lib/offboarding-questions";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { WhatsAppIcon } from "@/components/nest-hr-wa/wa-icon";

type Exit = ExitState & {
  _id: string; email: string; phone: string; reason: Reason; joinDate: string; groups: GroupKey[]; skipped: string[];
  extraQuestions: string[]; extraItems: string[]; userId?: string; applicationId?: string;
  url: string; sentAt: string | null; linkExpired: boolean; login: "open" | "closed" | null; work: { tasks: number; projects: number } | null;
};
type Form = Pick<Exit, "name" | "email" | "phone" | "role" | "reason" | "joinDate" | "lastDay" | "groups" | "skipped" | "userId" | "applicationId"> & { extraQuestions: string; extraItems: string };

const inDays = (n: number) => new Date(Date.now() + n * 864e5 + 5.5 * 36e5).toISOString().slice(0, 10);
const lines = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean);
const STATUS = { open: "Waiting", done: "Marked as done. Please check", na: "Says it does not apply. Please check", approved: "Confirmed", rejected: "Asked again" } as const;

/** HR's side of leaving. `id` opens one that is running; `person` ("user:…" or "application:…") starts one with the details filled in. */
export function OffboardingDialog({ id: openId, person, onClose }: { id?: string; person?: string; onClose: () => void }) {
  const [id, setId] = useState(openId);
  const [data, setData] = useState<Exit | null>(null);
  const [people, setPeople] = useState<ExitPerson[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const request = useCallback(async (url: string, init?: Parameters<typeof apiFetch>[1]) => {
    setError("");
    const res = await apiFetch(url, init && { ...init, headers: { "Content-Type": "application/json" } });
    if (res.status === 499) return null; // HR pressed cancel
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(res.status === 403 ? "Only admins can open offboarding." : j.error || "Please try again");
    if (j.mailError) setError(j.mailError);
    return j;
  }, []);

  useEffect(() => {
    (openId ? request(`/api/offboarding/${openId}`).then((j) => setData(j.exit)) : request("/api/offboarding?people").then(setPeople)).catch((e) => setError(e.message));
  }, [openId, request]);

  const run = async (what: string, f: () => Promise<unknown>) => {
    setBusy(what);
    await f().catch((e) => setError(e.message));
    setBusy("");
  };
  const patch = (what: string, body: object) => run(what, async () => {
    const j = await request(`/api/offboarding/${id}`, { method: "PATCH", body: JSON.stringify(body) });
    if (j) setData(j.exit);
  });
  const send = (body: object) => run("send", async () => {
    const j = await request(id ? `/api/offboarding/${id}` : "/api/offboarding", { method: id ? "PUT" : "POST", body: JSON.stringify(body) });
    if (!j) return;
    setId(j.exit._id);
    setData(j.exit);
    setEditing(false);
  });
  const cancel = () => run("cancel", async () => {
    if (!(await askConfirm({ title: "Cancel this offboarding?", body: "The link stops working and the answers are deleted. A closed login opens again.", yes: "Yes, cancel it", danger: true }))) return;
    if (await request(`/api/offboarding/${id}`, { method: "DELETE" })) onClose();
  });
  const file = (key: "declaration" | "letter", view: boolean, praise = "") => run(key, async () => {
    const tab = view ? window.open("", "_blank") : null; // opened inside the click, or the browser blocks it
    const res = await apiFetch(`/api/offboarding/${id}/file?key=${key}&praise=${encodeURIComponent(praise)}`);
    if (!res.ok) {
      tab?.close();
      throw new Error("Could not open the file");
    }
    const url = URL.createObjectURL(await res.blob());
    if (tab) tab.location.href = url;
    else {
      const a = document.createElement("a");
      a.href = url;
      a.download = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? `${key}.pdf`;
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  });

  const form = data ? editing : !openId && !!people;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[calc(100vw-1.5rem)] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-black">{data ? `Offboarding: ${data.name}` : "Start offboarding"}</DialogTitle>
          <DialogDescription>The person gets one private link to answer the questions for their role, hand things over and sign.</DialogDescription>
        </DialogHeader>
        {error && <p className="border-2 border-red-600 bg-red-50 p-3 text-sm font-semibold text-red-700" role="alert">{error}</p>}
        {form ? (
          <ExitForm saved={data} people={people ?? []} person={person} busy={!!busy} onSend={send} onCancel={data ? () => setEditing(false) : undefined} />
        ) : data ? (
          <Progress data={data} busy={!!busy} file={file} patch={patch} onEdit={() => setEditing(true)} onCancel={cancel} />
        ) : (
          !error && <p className="flex items-center gap-2 text-sm font-bold" role="status"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</p>
        )}
      </DialogContent>
    </Dialog>
  );
}

const fromPerson = (p?: ExitPerson): Form => ({
  name: p?.name ?? "", email: p?.email ?? "", phone: p?.phone ?? "", role: p?.role ?? "", joinDate: p?.joinDate ?? "", userId: p?.userId, applicationId: p?.applicationId,
  reason: "resigned", lastDay: inDays(15), groups: groupsFor(p?.role ?? ""), skipped: [], extraQuestions: "", extraItems: "",
});

function ExitForm({ saved, people, person, busy, onSend, onCancel }: {
  saved: Exit | null; people: ExitPerson[]; person?: string; busy: boolean; onSend: (body: object) => void; onCancel?: () => void;
}) {
  const given = people.find((p) => p.key === person || (p.applicationId && person === `application:${p.applicationId}`));
  const [picked, setPicked] = useState(given?.key ?? "");
  const [f, setForm] = useState<Form>(() => (saved ? { ...saved, extraQuestions: saved.extraQuestions.join("\n"), extraItems: saved.extraItems.join("\n") } : fromPerson(given)));
  const set = (change: Partial<Form>) => setForm((old) => ({ ...old, ...change }));
  const plan = planFor(f.groups, f.reason);
  const count = (list: { key: string }[]) => list.filter((x) => !f.skipped.includes(x.key)).length;

  const field = (key: "name" | "email" | "phone" | "role" | "joinDate" | "lastDay", label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <label className="block space-y-1 text-sm font-bold">{label}
      <Input value={f[key]} onChange={(e) => set(key === "role" ? { role: e.target.value, groups: groupsFor(e.target.value) } : { [key]: e.target.value })} {...props} />
    </label>
  );
  const checks = (title: string, list: { key: string; label: string }[], extra: "extraQuestions" | "extraItems", hint: string) => (
    <fieldset className="space-y-2 border-2 border-black p-3">
      <legend className="px-1 text-sm font-bold">{title} ({count(list) + lines(f[extra]).length})</legend>
      {list.map((x) => (
        <label key={x.key} className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#024BAB]" checked={!f.skipped.includes(x.key)} onChange={(e) => set({ skipped: e.target.checked ? f.skipped.filter((k) => k !== x.key) : [...f.skipped, x.key] })} />
          {x.label}
        </label>
      ))}
      <label className="block space-y-1 text-sm font-bold">Add your own (one per line)
        <Textarea rows={2} value={f[extra]} onChange={(e) => set({ [extra]: e.target.value })} placeholder={hint} />
      </label>
    </fieldset>
  );

  return (
    <form className="min-w-0 space-y-4" onSubmit={(e) => { e.preventDefault(); onSend({ ...f, extraQuestions: lines(f.extraQuestions), extraItems: lines(f.extraItems) }); }}>
      {!saved && (
        <label className="block space-y-1 text-sm font-bold">Who is leaving?
          <select value={picked} onChange={(e) => { setPicked(e.target.value); setForm(fromPerson(people.find((p) => p.key === e.target.value))); }} className="block h-10 w-full border-2 border-black bg-white px-3 font-normal">
            <option value="">Someone who is not in this list</option>
            {people.map((p) => <option key={p.key} value={p.key}>{p.name || p.email}{p.role ? ` (${p.role})` : ""}{p.userId ? "" : " - no login"}</option>)}
          </select>
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {field("name", "Full name", { required: true, minLength: 2, maxLength: 80 })}
        {field("role", "Role", { required: true, minLength: 2, maxLength: 100, placeholder: "Video Editor" })}
        {field("email", "Personal email (the link goes here)", { type: "email", required: true, maxLength: 150 })}
        {field("phone", "Phone", { maxLength: 20 })}
        {field("joinDate", "Joining date (for the letter)", { type: "date", max: f.lastDay })}
        {field("lastDay", "Last working day", { type: "date", required: true })}
        <label className="block space-y-1 text-sm font-bold">Why are they leaving?
          <select value={f.reason} onChange={(e) => set({ reason: e.target.value as Reason })} className="block h-10 w-full border-2 border-black bg-white px-3 font-normal">
            {Object.entries(REASONS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </label>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">Ask questions for this kind of work</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {GROUP_KEYS.map((g) => (
            <label key={g} className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-[#024BAB]" checked={f.groups.includes(g)} onChange={(e) => set({ groups: e.target.checked ? [...f.groups, g] : f.groups.filter((k) => k !== g) })} />
              {GROUPS[g].label}
            </label>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{f.groups.length ? "Chosen from the role. Change it if the work was different." : "No match for this role yet, so only the common questions are asked. Tick the work they did."}</p>
      </fieldset>
      {checks("Questions", plan.questions, "extraQuestions", "Who has the key of the editing room?")}
      {checks("Handover list", plan.items, "extraItems", "Return the company bike")}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}><Send className="h-4 w-4" /> {saved ? "Save changes" : "Start and send link"}</Button>
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Go back</Button>}
      </div>
    </form>
  );
}

function Progress({ data, busy, file, patch, onEdit, onCancel }: {
  data: Exit; busy: boolean; file: (key: "declaration" | "letter", view: boolean, praise?: string) => void;
  patch: (what: string, body: object) => void; onEdit: () => void; onCancel: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [rejecting, setRejecting] = useState("");
  const [reason, setReason] = useState("");
  const [letter, setLetter] = useState(true);
  const [praise, setPraise] = useState("");
  const signed = !!data.signedAt;
  const locked = signed || data.finished;
  const unchecked = data.items.filter((i) => i.status !== "approved").length;
  const text = `Hi ${data.name},\n\nPlease complete your exit steps for Pixelate Nest here:\n${data.url}\n\nThis link is only for you.`;
  const mark = (i: ItemState) => (i.status === "approved" ? <CheckCircle2 className="h-5 w-5 shrink-0 text-green-700" /> : <Circle className={`h-5 w-5 shrink-0 ${itemReady(i) ? "text-[#024BAB]" : "text-gray-400"}`} />);

  return (
    <div className="min-w-0 space-y-4">
      <p className="text-sm">{data.role}. Last working day: <b>{fmtLong(data.lastDay)}</b>. {REASONS[data.reason]}.</p>
      {data.finished ? <p className="border-2 border-black bg-green-100 p-3 text-sm font-bold">Offboarding is complete.{data.letter ? " The relieving letter is stored here." : " No relieving letter was sent."}</p>
        : signed && <p className="border-2 border-black bg-green-100 p-3 text-sm font-bold">{data.name} has finished. Please check the handover.</p>}

      {data.login && (
        <div className="flex flex-wrap items-center gap-3 border-2 border-black p-3 text-sm">
          {data.login === "closed" ? <Lock className="h-5 w-5 shrink-0" /> : <Unlock className="h-5 w-5 shrink-0" />}
          <div className="min-w-0 flex-1">
            <p className="font-bold">Dashboard login is {data.login}</p>
            {data.work && !!(data.work.tasks || data.work.projects) && <p className="text-amber-800">Still assigned to them: {data.work.tasks} open tasks, {data.work.projects} open projects. Please give these to someone else.</p>}
          </div>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => patch("access", { access: data.login === "open" ? "close" : "open" })}>{data.login === "open" ? "Close login now" : "Open login again"}</Button>
        </div>
      )}

      <details className="border-2 border-black p-3 text-sm" open={!!data.answeredAt && !data.finished}>
        <summary className="cursor-pointer font-bold">Answers: {data.answeredAt ? "received" : `${data.questions.filter((q) => data.answers[q.key]).length} of ${data.questions.length} written, not sent yet`}</summary>
        <dl className="mt-3 space-y-3">
          {data.questions.map((q) => <div key={q.key}><dt className="font-bold">{q.label}</dt><dd className="whitespace-pre-wrap break-words text-muted-foreground">{data.answers[q.key] || "-"}</dd></div>)}
        </dl>
      </details>

      <ul className="divide-y-2 divide-black/10 border-2 border-black">
        {data.items.map((i) => (
          <li key={i.key} className="space-y-2 p-3 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              {mark(i)}
              <div className="min-w-0 flex-1 basis-40"><p className="font-bold">{i.label}</p><p className="break-words text-muted-foreground">{STATUS[i.status]}{i.status === "rejected" && i.reason ? `: ${i.reason}` : ""}{i.note ? `. Note: ${i.note}` : ""}</p></div>
              {i.status !== "approved" && !data.finished && <Button size="sm" disabled={busy} aria-label={`Confirm: ${i.label}`} onClick={() => patch(i.key, { key: i.key, action: "approve" })}><Check className="h-4 w-4" /> Confirm</Button>}
              {itemReady(i) && i.status !== "approved" && !locked && <Button size="sm" variant="outline" disabled={busy} aria-label={`Ask again: ${i.label}`} onClick={() => { setRejecting(i.key); setReason(""); }}><X className="h-4 w-4" /> Ask again</Button>}
            </div>
            {rejecting === i.key && itemReady(i) && !locked && (
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); patch(i.key, { key: i.key, action: "reject", reason }); setRejecting(""); }}>
                <Input autoFocus required maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} aria-label="What is missing" placeholder="What is missing? They will see this." />
                <Button size="sm" type="submit" className="shrink-0">Send</Button>
              </form>
            )}
          </li>
        ))}
        <li className="flex items-center gap-3 p-3 text-sm">
          {signed ? <CheckCircle2 className="h-5 w-5 shrink-0 text-green-700" /> : <Circle className="h-5 w-5 shrink-0 text-gray-400" />}
          <div className="min-w-0 flex-1"><p className="font-bold">Exit declaration</p><p className="text-muted-foreground">{data.signedAt ? `Signed ${new Date(data.signedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : "Not signed yet"}</p></div>
          <Button size="sm" variant="outline" disabled={busy} aria-label="Download exit declaration" onClick={() => file("declaration", false)}><Download className="h-4 w-4" /></Button>
        </li>
        {data.letter && (
          <li className="flex items-center gap-3 p-3 text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-green-700" />
            <p className="min-w-0 flex-1 font-bold">Relieving letter</p>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => patch("resend", { resend: true })}><Send className="h-4 w-4" /> Email again</Button>
            <Button size="sm" variant="outline" disabled={busy} aria-label="Download relieving letter" onClick={() => file("letter", false)}><Download className="h-4 w-4" /></Button>
          </li>
        )}
      </ul>

      {!locked && (
        <>
          {data.linkExpired && <p className="text-sm font-bold text-red-700">The link has run out. Resend the email to make it work again.</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={busy} onClick={() => patch("resend", { resend: true })}><Send className="h-4 w-4" /> Resend email</Button>
            <Button variant="outline" onClick={() => navigator.clipboard.writeText(data.url).then(() => setCopied(true), () => {})}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy link"}</Button>
            {data.phone && <Button asChild variant="outline"><a href={`https://wa.me/${waNumber(data.phone)}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><WhatsAppIcon className="h-4 w-4" /> WhatsApp</a></Button>}
            <Button variant="ghost" disabled={busy} onClick={onEdit}>Change details</Button>
            <Button variant="ghost" disabled={busy} className="text-red-700" onClick={onCancel}>Cancel offboarding</Button>
          </div>
        </>
      )}

      {!(data.finished && data.letter) && (
        <div className="space-y-3 border-2 border-black bg-gray-50 p-3 text-sm">
          <p className="font-black">{data.finished ? "Send the relieving letter" : "Finish offboarding"}</p>
          {!data.finished && !signed && <p className="text-amber-800">The declaration is not signed yet. Finish now only if this person will not complete the steps.</p>}
          {!data.finished && !!unchecked && <p className="text-amber-800">{unchecked} handover {unchecked === 1 ? "step is" : "steps are"} not confirmed yet.</p>}
          {!data.finished && data.lastDay > inDays(0) && <p className="text-amber-800">The last working day is still ahead. Finishing closes the login today.</p>}
          {!data.finished && (
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" className="h-4 w-4 accent-[#024BAB]" checked={letter} onChange={(e) => setLetter(e.target.checked)} /> Email the relieving and experience letter</label>
          )}
          {(letter || data.finished) && (
            <label className="block space-y-1 font-bold">A line about their work (optional, goes in the letter)
              <Textarea rows={2} maxLength={600} value={praise} onChange={(e) => setPraise(e.target.value)} placeholder="Your work on our client videos was careful and always on time." />
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            {(letter || data.finished) && <Button variant="outline" disabled={busy} onClick={() => file("letter", true, praise)}><FileText className="h-4 w-4" /> Preview letter</Button>}
            <Button disabled={busy} onClick={() => patch("finish", { finish: true, letter: letter || data.finished, praise })}>{data.finished ? "Send letter" : data.login === "open" ? "Close login and finish" : "Finish offboarding"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
