"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fmtLong } from "@/lib/agreement-templates";
import { MAX_ANSWER, MAX_NOTE, itemReady, type ExitState, type ItemState } from "@/lib/offboarding-questions";
import { Step, Tick } from "../../join/[token]/join-flow";
import { SignForm } from "../../sign/[token]/sign-form";

const Problem = ({ text }: { text: string }) => (text ? <p className="border-2 border-red-600 bg-red-50 p-3 text-sm font-semibold text-red-700" role="alert">{text}</p> : null);

function ItemRow({ item, order, locked, mark }: { item: ItemState; order: number; locked: boolean; mark: (key: string, status: string, note: string) => Promise<void> }) {
  const [note, setNote] = useState(item.note ?? "");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const ready = itemReady(item);
  const set = async (status: string) => {
    setBusy(status);
    setError("");
    await mark(item.key, status, note.trim()).catch((e) => setError(e.message));
    setBusy("");
  };
  const label = item.status === "approved" ? "Confirmed by HR" : item.status === "na" ? "You marked: does not apply to me" : item.status === "done" ? "You marked: done" : "";

  return (
    <li className="space-y-2 p-3">
      <div className="flex items-start gap-3">
        <Tick small done={ready} order={order} label="" />
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-tight">{item.label}</p>
          {label && <p className="text-xs text-muted-foreground">{label}</p>}
          {ready && item.note && <p className="break-words text-sm">{item.note}</p>}
        </div>
        {ready && item.status !== "approved" && !locked && <button type="button" disabled={!!busy} onClick={() => set("open")} className="px-2 py-1 text-sm font-bold text-[#024BAB] underline">Change</button>}
      </div>
      {item.status === "rejected" && <p className="border-2 border-amber-600 bg-amber-50 p-2 text-sm font-semibold text-amber-900">HR says this is still open. {item.reason}</p>}
      {!ready && !locked && (
        <div className="space-y-2 sm:pl-10">
          <Input value={note} maxLength={MAX_NOTE} onChange={(e) => setNote(e.target.value)} aria-label={`Note for: ${item.label}`} placeholder="Note, for example where it is or who has it (optional)" />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={!!busy} onClick={() => set("done")}>{busy === "done" ? "Saving…" : "Done"}</Button>
            <Button type="button" size="sm" variant="outline" disabled={!!busy} onClick={() => set("na")}>{busy === "na" ? "Saving…" : "Does not apply to me"}</Button>
          </div>
        </div>
      )}
      <Problem text={error} />
    </li>
  );
}

export function ExitFlow({ token, initial }: { token: string; initial: ExitState }) {
  const [s, setState] = useState(initial);
  const [answers, setAnswers] = useState(initial.answers);
  const [editing, setEditing] = useState(!initial.answeredAt);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const api = `/api/exit/${token}`;
  const post = async (body: object) => {
    const res = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => {
      throw new Error("Could not reach the server. Check your internet and try again.");
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || "Something went wrong. Please try again.");
    setState(j);
  };
  const save = async (submit: boolean) => {
    setBusy(submit ? "submit" : "save");
    setError("");
    try {
      await post({ step: "answers", answers, submit });
      setDirty(false);
      setSaved(!submit);
      if (submit) setEditing(false);
    } catch (e: any) {
      setError(e.message);
    }
    setBusy("");
  };
  const answer = (key: string, value: string) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    setDirty(true);
    setSaved(false);
  };

  const signed = !!s.signedAt;
  const locked = signed || s.finished;
  const answered = !!s.answeredAt;
  const ready = s.items.filter(itemReady).length;
  const allReady = ready === s.items.length;
  const total = 2 + s.items.length;
  const done = Number(answered) + ready + Number(signed);
  const written = s.questions.filter((q) => answers[q.key]?.trim()).length;
  const first = answered ? 1 : 0;

  const paper = (doc: "declaration" | "letter", label: string, download: boolean) => (
    <a href={`${api}/pdf?doc=${doc}${download ? "&download" : ""}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 border-2 border-black bg-white p-3 font-bold hover:bg-gray-50">
      {download ? <Download className="h-5 w-5" /> : <FileText className="h-5 w-5" />} {label}
    </a>
  );

  if (s.finished)
    return (
      <div className="space-y-4">
        <div>
          <h1 className="break-words text-2xl font-black tracking-tight sm:text-3xl">All done, {s.name}</h1>
          <p className="text-muted-foreground">Your offboarding is complete. Thank you for your work with us. We wish you the best.</p>
        </div>
        {s.letter && paper("letter", "Download your relieving letter", true)}
        {signed && paper("declaration", "Download your signed declaration", true)}
      </div>
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="break-words text-2xl font-black tracking-tight sm:text-3xl">{signed ? `Thank you, ${s.name}` : `Hi ${s.name}`}</h1>
        <p className="text-muted-foreground">{signed ? "We have everything from you. HR will check the handover and contact you if something is missing." : `Your last working day as ${s.role} is ${fmtLong(s.lastDay)}. Please complete these steps before then.`}</p>
      </div>

      <div className="space-y-2">
        <div className="h-4 overflow-hidden border-2 border-black bg-white" role="progressbar" aria-label="Exit steps" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          <div className="h-full origin-left bg-green-700 transition-transform duration-700 ease-out motion-reduce:transition-none" style={{ transform: `scaleX(${done / total})` }} />
        </div>
        <p className="text-sm font-bold" role="status">{done} of {total} done</p>
      </div>

      <ol>
        <Step n={1} title="Answer the questions" note={answered && !editing ? "Your answers are with HR" : `${written} of ${s.questions.length} answered. Only our HR admins can read them.`} done={answered && !editing}>
          {editing && !locked ? (
            <form className="space-y-4 border-2 border-black bg-white p-4" onSubmit={(e) => { e.preventDefault(); save(true); }}>
              <p className="border-2 border-amber-600 bg-amber-50 p-2 text-sm font-semibold text-amber-900">Never write a password here. Only say which account it is and who should get access.</p>
              {s.questions.map((q, i) => q.options ? (
                <fieldset key={q.key} className="space-y-2">
                  <legend className="text-sm font-bold">{i + 1}. {q.label}</legend>
                  <div className="flex flex-wrap gap-4">
                    {q.options.map((o) => (
                      <label key={o} className="flex min-h-10 items-center gap-2 text-sm">
                        <input type="radio" name={q.key} required checked={answers[q.key] === o} onChange={() => answer(q.key, o)} className="h-5 w-5 accent-[#024BAB]" /> {o}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <label key={q.key} className="block space-y-1 text-sm font-bold">{i + 1}. {q.label}
                  <Textarea rows={3} required maxLength={MAX_ANSWER} value={answers[q.key] ?? ""} onChange={(e) => answer(q.key, e.target.value)} className="font-normal" />
                </label>
              ))}
              <p className="text-sm text-muted-foreground">Write &quot;None&quot; if there is nothing to say.</p>
              <Problem text={error} />
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={!!busy}>{busy === "submit" ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending…</> : "Send answers"}</Button>
                <Button type="button" variant="outline" disabled={!!busy} onClick={() => save(false)}>{busy === "save" ? "Saving…" : "Save and finish later"}</Button>
                {saved && <span className="text-sm font-bold text-green-700" role="status">Saved. Open the same link to continue.</span>}
              </div>
            </form>
          ) : (
            <details className="border-2 border-black bg-white p-3">
              <summary className="cursor-pointer text-sm font-bold">See your answers</summary>
              <dl className="mt-3 space-y-3 text-sm">
                {s.questions.map((q) => <div key={q.key}><dt className="font-bold">{q.label}</dt><dd className="whitespace-pre-wrap break-words">{s.answers[q.key] || "-"}</dd></div>)}
              </dl>
              {!locked && <Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => setEditing(true)}>Change answers</Button>}
            </details>
          )}
        </Step>

        <Step n={2} title="Hand things over" note={`${ready} of ${s.items.length} done`} done={allReady}>
          {!!s.items.length && <ul className="divide-y-2 divide-black/10 border-2 border-black bg-white">{s.items.map((i, n) => <ItemRow key={`${i.key}:${i.status}`} item={i} order={s === initial ? n + first : 0} locked={locked} mark={(key, status, note) => post({ step: "item", key, status, note })} />)}</ul>}
        </Step>

        <Step n={3} title="Sign the exit declaration" note={signed ? "Signed" : answered && !editing && allReady ? "Please read it before you sign" : "Opens when steps 1 and 2 are done"} done={signed} locked={!signed && !(answered && !editing && allReady)} last>
          {signed && paper("declaration", "Download the signed declaration", true)}
          {!signed && answered && !editing && allReady && (
            <>
              {paper("declaration", "Read the full declaration (PDF)", false)}
              <SignForm token={token} version={s.version} heading="Sign the declaration" terms="I have read the exit declaration and confirm that it is true." send={(x) => post({ step: "sign", ...x })} />
            </>
          )}
        </Step>
      </ol>
    </div>
  );
}
