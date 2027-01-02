"use client";

import { useState } from "react";
import { Download, FileText, Loader2, Lock, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmtLong } from "@/lib/agreement-templates";
import { MAX_DOC_BYTES, type DocState, type JoinState } from "@/lib/onboarding-docs";
import { SignForm } from "../../sign/[token]/sign-form";

const received = (d: DocState) => d.status === "uploaded" || d.status === "approved";

async function call(url: string, init: RequestInit): Promise<JoinState> {
  const res = await fetch(url, { method: "POST", ...init }).catch(() => {
    throw new Error("Could not reach the server. Check your internet and try again.");
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || "Something went wrong. Please try again.");
  return j;
}

/** Circle that fills and a tick that draws itself. `order` staggers the ticks when the page opens. */
export function Tick({ done, label, order = 0, small }: { done: boolean; label: React.ReactNode; order?: number; small?: boolean }) {
  const size = small ? "h-7 w-7 text-xs" : "h-10 w-10 text-base";
  return (
    <span aria-hidden className={`relative flex shrink-0 items-center justify-center rounded-full border-2 border-black bg-white font-black ${size}`}>
      {label}
      {done && (
        <svg viewBox="0 0 40 40" className="join-tick absolute -inset-0.5" style={{ "--d": `${order * 180}ms` } as React.CSSProperties}>
          <circle cx="20" cy="20" r="19" fill="#15803d" stroke="#000" strokeWidth="2" />
          <path d="M11.5 20.5l6 6 11.5-12.5" pathLength={1} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

export function Step({ n, title, note, done, locked, last, children }: {
  n: number; title: string; note: string; done: boolean; locked?: boolean; last?: boolean; children?: React.ReactNode;
}) {
  return (
    <li className="relative flex gap-3 sm:gap-4">
      {!last && (
        <span aria-hidden className="absolute bottom-0 left-[19px] top-10 w-0.5 bg-black/15">
          <span className="block h-full origin-top bg-green-700 transition-transform duration-700 motion-reduce:transition-none" style={{ transform: `scaleY(${done ? 1 : 0})` }} />
        </span>
      )}
      <Tick done={done} order={n - 1} label={locked ? <Lock className="h-4 w-4 text-gray-500" /> : n} />
      <div className="min-w-0 flex-1 space-y-3 pb-8">
        <div>
          <h2 className={`text-lg font-black leading-tight ${locked ? "text-gray-500" : ""}`}>{title}</h2>
          <p className="text-sm text-muted-foreground">{note}</p>
        </div>
        {children}
      </div>
    </li>
  );
}

function DocRow({ doc, order, upload }: { doc: DocState; order: number; upload: (key: string, file: File) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ok = received(doc);

  const pick = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = ""; // so the same file can be chosen again after an error
    if (!file) return;
    if (file.size > MAX_DOC_BYTES) return setError("This file is larger than 8 MB. Please choose a smaller one.");
    setBusy(true);
    setError("");
    await upload(doc.key, file).catch((e) => setError(e.message));
    setBusy(false);
  };

  return (
    <li className="space-y-2 p-3">
      <div className="flex items-center gap-3">
        <Tick small done={ok} order={order} label="" />
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-tight">{doc.label}</p>
          <p className={`text-xs text-muted-foreground ${ok ? "truncate" : ""}`}>{doc.status === "approved" ? "Approved" : ok ? `Received: ${doc.filename}` : doc.hint}</p>
        </div>
        {doc.status !== "approved" && (
          <label className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 border-2 border-black px-3 text-sm font-bold focus-within:ring-2 focus-within:ring-[#024BAB] focus-within:ring-offset-2 ${ok ? "bg-white" : "bg-[#024BAB] text-white"} ${busy ? "pointer-events-none opacity-70" : ""}`}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {busy ? "Uploading…" : ok ? "Replace" : "Upload"}
            <span className="sr-only"> {doc.label}</span>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" disabled={busy} className="sr-only" onChange={(e) => pick(e.currentTarget)} />
          </label>
        )}
      </div>
      {doc.status === "rejected" && <p className="border-2 border-amber-600 bg-amber-50 p-2 text-sm font-semibold text-amber-900">Please upload this again. {doc.reason}</p>}
      {error && <p className="border-2 border-red-600 bg-red-50 p-2 text-sm font-semibold text-red-700" role="alert">{error}</p>}
    </li>
  );
}

export function JoinFlow({ token, initial }: { token: string; initial: JoinState }) {
  const [s, setState] = useState(initial);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const api = `/api/join/${token}`;
  const post = (body: object) => call(api, { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(setState);
  const upload = (key: string, file: File) => {
    const body = new FormData();
    body.append("key", key);
    body.append("file", file);
    return call(`${api}/document`, { body }).then(setState);
  };
  const decline = async () => {
    setBusy(true);
    setError("");
    await post({ step: "decline", reason }).catch((e) => setError(e.message));
    setBusy(false);
  };

  const o = s.offer;
  const accepted = !!s.offerSignedAt;
  const have = s.docs.filter(received).length;
  const total = 2 + s.docs.length;
  const done = Number(accepted) + Number(!!s.ndaSignedAt) + have;
  const facts = ([["Position", o.role], ["Type", o.type], ["Joining date", fmtLong(o.startDate)], ["Salary / stipend", o.salary], ["Location", o.location], ["Probation", o.probation]] as const).filter(([, v]) => v);

  const letter = (doc: "offer" | "nda", name: string, signed: boolean) => (
    <a href={`${api}/pdf?doc=${doc}${signed ? "&download" : ""}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 border-2 border-black bg-white p-3 font-bold hover:bg-gray-50">
      {signed ? <Download className="h-5 w-5" /> : <FileText className="h-5 w-5" />} {signed ? `Download the signed ${name}` : `Read the full ${name} (PDF)`}
    </a>
  );

  if (s.declined && !accepted)
    return (
      <div className="border-2 border-black bg-white p-6" role="status">
        <h1 className="text-xl font-black">You declined this offer</h1>
        <p className="text-muted-foreground">Thank you for telling us, {o.name}. If you change your mind, please contact our HR team.</p>
      </div>
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="break-words text-2xl font-black tracking-tight sm:text-3xl">{s.complete ? `You are all set, ${o.name}!` : `Welcome, ${o.name}`}</h1>
        <p className="text-muted-foreground">{s.complete ? `We have everything we need. See you on ${fmtLong(o.startDate)}.` : `Complete these steps to join us as ${o.role}.`}</p>
      </div>

      <div className="space-y-2">
        <div className="h-4 overflow-hidden border-2 border-black bg-white" role="progressbar" aria-label="Joining steps" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          <div className="h-full origin-left bg-green-700 transition-transform duration-700 ease-out motion-reduce:transition-none" style={{ transform: `scaleX(${done / total})` }} />
        </div>
        <p className="text-sm font-bold" role="status">{done} of {total} done</p>
      </div>

      <ol>
        <Step n={1} title="Accept your offer" note={accepted ? "Accepted and signed" : `Please accept by ${fmtLong(o.deadline)}`} done={accepted}>
          <dl className="grid border-2 border-black bg-white text-sm sm:grid-cols-2">
            {facts.map(([label, value]) => <div key={label} className="px-3 py-2"><dt className="text-muted-foreground">{label}</dt><dd className="break-words font-bold">{value}</dd></div>)}
          </dl>
          {letter("offer", "offer letter", accepted)}
          {!accepted && (s.deadlinePassed ? (
            <p className="border-2 border-black bg-amber-100 p-4 font-bold" role="alert">The last date to accept this offer has passed. Please contact our HR team.</p>
          ) : (
            <>
              <SignForm key="offer" token={token} version={s.version} heading="Accept the offer" terms="I have read the offer letter and accept it." send={(x) => post({ step: "offer", ...x })} />
              {declining ? (
                <div className="space-y-3 border-2 border-black bg-white p-4">
                  <label className="block space-y-1 text-sm font-bold">Why are you declining? (optional)
                    <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={2} className="block w-full border-2 border-black p-2 font-normal" />
                  </label>
                  {error && <p className="text-sm font-semibold text-red-700" role="alert">{error}</p>}
                  <div className="flex flex-wrap gap-2">
                    <Button variant="destructive" disabled={busy} onClick={decline}>{busy ? "Sending…" : "Decline the offer"}</Button>
                    <Button variant="outline" disabled={busy} onClick={() => setDeclining(false)}>Go back</Button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setDeclining(true)} className="py-2 text-sm font-bold text-gray-600 underline">I do not want to accept this offer</button>
              )}
            </>
          ))}
        </Step>

        <Step n={2} title="Sign the NDA" note={s.ndaSignedAt ? "Signed" : accepted ? "It keeps company and client information private" : "Opens after you accept the offer"} done={!!s.ndaSignedAt} locked={!accepted} last={!s.docs.length}>
          {accepted && letter("nda", "NDA", !!s.ndaSignedAt)}
          {accepted && !s.ndaSignedAt && <SignForm key="nda" token={token} version={s.version} heading="Sign the NDA" terms="I have read the non-disclosure agreement and accept it." send={(x) => post({ step: "nda", ...x })} />}
        </Step>

        {!!s.docs.length && (
          <Step n={3} title="Upload your documents" note={accepted ? `${have} of ${s.docs.length} received. PDF, JPG or PNG, up to 8 MB each. Only our HR admins can open them.` : "Opens after you accept the offer"} done={have === s.docs.length} locked={!accepted} last>
            {accepted && <ul className="divide-y-2 divide-black/10 border-2 border-black bg-white">{s.docs.map((d, i) => <DocRow key={d.key} doc={d} order={i} upload={upload} />)}</ul>}
          </Step>
        )}
      </ol>
    </div>
  );
}
