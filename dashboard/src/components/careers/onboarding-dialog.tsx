"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, CheckCircle2, Circle, Copy, Download, FileText, Loader2, Send, X } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { waNumber } from "@/lib/send-flow";
import { ONBOARDING_DOCS, type JoinState, type OfferFields } from "@/lib/onboarding-docs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { WhatsAppIcon } from "@/components/nest-hr-wa/wa-icon";

type Onboarding = JoinState & { asked: string[]; url: string; email: string; sentAt: string | null; declineReason: string; linkExpired: boolean };
type Props = {
  application: { _id: string; name: string; email: string; phone: string };
  job: { title: string; type: string; location: string } | null;
  onClose: () => void;
};

const inDays = (n: number) => new Date(Date.now() + n * 864e5 + 5.5 * 36e5).toISOString().slice(0, 10);
const STATUS = { missing: "Waiting", uploaded: "Please check", approved: "Approved", rejected: "Asked again" } as const;

/** HR's side of joining: write the offer, send the link, follow the steps, check the documents. */
export function OnboardingDialog({ application: app, job, onClose }: Props) {
  const api = `/api/applications/${app._id}/onboarding`;
  const [data, setData] = useState<Onboarding | null | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const request = useCallback(async (init?: Parameters<typeof apiFetch>[1]) => {
    setError("");
    const res = await apiFetch(api, init && { ...init, headers: { "Content-Type": "application/json" } });
    if (res.status === 499) return false; // HR pressed cancel
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(res.status === 403 ? "Only admins can open onboarding." : j.error || "Please try again");
    setData(j.onboarding);
    if (j.mailError) setError(j.mailError);
    return true;
  }, [api]);

  useEffect(() => { request().catch((e) => setError(e.message)); }, [request]);

  const run = async (what: string, f: () => Promise<unknown>) => {
    setBusy(what);
    await f().catch((e) => setError(e.message));
    setBusy("");
  };
  const post = (body: object) => request({ method: "POST", body: JSON.stringify(body) });

  const download = (key: string) => run(key, async () => {
    const res = await apiFetch(`${api}/file?key=${key}`);
    if (!res.ok) throw new Error("Could not open the file");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await res.blob());
    a.download = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? key;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[calc(100vw-1.5rem)] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-black">{data && !editing ? "Onboarding" : "Send offer"}: {app.name}</DialogTitle>
          <DialogDescription>The candidate gets one private link to accept the offer, sign the NDA and upload documents.</DialogDescription>
        </DialogHeader>
        {error && <p className="border-2 border-red-600 bg-red-50 p-3 text-sm font-semibold text-red-700" role="alert">{error}</p>}
        {data === undefined ? (
          !error && <p className="flex items-center gap-2 text-sm font-bold" role="status"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</p>
        ) : data === null || editing ? (
          <OfferForm
            app={app} job={job} saved={data} busy={busy} api={api}
            onError={setError} run={run}
            onSend={(body) => run("send", async () => { if (await post(body)) setEditing(false); })}
            onCancel={data ? () => setEditing(false) : undefined}
          />
        ) : (
          <Progress data={data} app={app} busy={busy} download={download}
            onEdit={() => setEditing(true)}
            onResend={() => run("resend", () => post({ resend: true }))}
            onReview={(key, action, reason) => run(key, () => request({ method: "PATCH", body: JSON.stringify({ key, action, reason }) }))}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function OfferForm({ app, job, saved, busy, api, onError, run, onSend, onCancel }: {
  app: Props["application"]; job: Props["job"]; saved: Onboarding | null; busy: string; api: string;
  onError: (m: string) => void; run: (what: string, f: () => Promise<unknown>) => Promise<void>;
  onSend: (body: { offer: OfferFields; docs: string[] }) => void; onCancel?: () => void;
}) {
  const [offer, setOffer] = useState<OfferFields>(saved?.offer ?? {
    name: app.name, role: job?.title ?? "", type: job?.type ?? "", location: job?.location ?? "",
    startDate: inDays(10), deadline: inDays(3), salary: "", probation: "", terms: "",
  });
  const [docs, setDocs] = useState<string[]>(saved?.asked ?? ONBOARDING_DOCS.filter((d) => d.ask).map((d) => d.key));
  const field = (key: keyof OfferFields, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <label className="block space-y-1 text-sm font-bold">{label}
      <Input value={offer[key]} onChange={(e) => setOffer({ ...offer, [key]: e.target.value })} {...props} />
    </label>
  );
  const preview = () => run("preview", async () => {
    onError("");
    const tab = window.open("", "_blank"); // opened inside the click, or the browser blocks it
    const res = await apiFetch(api, { method: "POST", quiet: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ offer, docs, preview: true }) });
    if (!res.ok) {
      tab?.close();
      throw new Error((await res.json().catch(() => null))?.error || "Could not make the preview");
    }
    const url = URL.createObjectURL(await res.blob());
    if (tab) tab.location.href = url;
  });

  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSend({ offer, docs }); }}>
      <div className="grid gap-3 sm:grid-cols-2">
        {field("name", "Name on the letter", { required: true, maxLength: 80 })}
        {field("role", "Position", { required: true, maxLength: 100 })}
        {field("type", "Employment type", { maxLength: 60 })}
        {field("salary", "Salary / stipend", { required: true, maxLength: 120, placeholder: "₹25,000 per month" })}
        {field("startDate", "Joining date", { type: "date", required: true })}
        {field("deadline", "Last date to accept", { type: "date", required: true, min: inDays(0) })}
        {field("location", "Location", { maxLength: 150 })}
        {field("probation", "Probation", { maxLength: 100, placeholder: "3 months" })}
      </div>
      <label className="block space-y-1 text-sm font-bold">Other terms (one per line)
        <Textarea rows={3} maxLength={4000} value={offer.terms} onChange={(e) => setOffer({ ...offer, terms: e.target.value })} placeholder={"Working hours: 10 am to 7 pm\nNotice period: 30 days"} />
      </label>
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">Documents to ask for</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {ONBOARDING_DOCS.map((d) => (
            <label key={d.key} className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-[#024BAB]" checked={docs.includes(d.key)} onChange={(e) => setDocs(e.target.checked ? [...docs, d.key] : docs.filter((k) => k !== d.key))} />
              {d.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="text-sm text-muted-foreground">The email goes to {app.email}. Your company signature is already on the letter, so check the preview first.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={!!busy} onClick={preview}><FileText className="h-4 w-4" /> {busy === "preview" ? "Opening…" : "Preview letter"}</Button>
        <Button type="submit" disabled={!!busy}><Send className="h-4 w-4" /> Send offer</Button>
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}

function Progress({ data, app, busy, download, onEdit, onResend, onReview }: {
  data: Onboarding; app: Props["application"]; busy: string; download: (key: string) => void;
  onEdit: () => void; onResend: () => void; onReview: (key: string, action: "approve" | "reject", reason?: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [rejecting, setRejecting] = useState("");
  const [reason, setReason] = useState("");
  const text = `Hi ${data.offer.name},\n\nPlease complete your joining steps for ${data.offer.role} at Pixelate Nest here:\n${data.url}\n\nThis link is only for you.`;
  const letters = [["offer", "Offer letter", data.offerSignedAt], ["nda", "NDA", data.ndaSignedAt]] as const;

  return (
    <div className="min-w-0 space-y-4">
      {data.declined && !data.offerSignedAt && <p className="border-2 border-black bg-amber-100 p-3 text-sm font-bold">The candidate declined the offer. {data.declineReason && `Reason: ${data.declineReason}`}</p>}
      {data.complete && <p className="border-2 border-black bg-green-100 p-3 text-sm font-bold">{data.docs.some((d) => d.status === "uploaded") ? "The candidate has finished. Please check the documents." : "All steps are complete."}</p>}
      <ul className="divide-y-2 divide-black/10 border-2 border-black">
        {letters.map(([key, label, at]) => (
          <li key={key} className="flex items-center gap-3 p-3 text-sm">
            {at ? <CheckCircle2 className="h-5 w-5 shrink-0 text-green-700" /> : <Circle className="h-5 w-5 shrink-0 text-gray-400" />}
            <div className="min-w-0 flex-1"><p className="font-bold">{label}</p><p className="text-muted-foreground">{at ? `Signed ${new Date(at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : "Not signed yet"}</p></div>
            <Button size="sm" variant="outline" disabled={!!busy} aria-label={`Download ${label}`} onClick={() => download(key)}><Download className="h-4 w-4" /></Button>
          </li>
        ))}
        {data.docs.map((d) => (
          <li key={d.key} className="space-y-2 p-3 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              {d.status === "approved" ? <CheckCircle2 className="h-5 w-5 shrink-0 text-green-700" /> : <Circle className={`h-5 w-5 shrink-0 ${d.status === "uploaded" ? "text-[#024BAB]" : "text-gray-400"}`} />}
              <div className="min-w-0 flex-1"><p className="font-bold">{d.label}</p><p className="truncate text-muted-foreground">{STATUS[d.status]}{d.status === "rejected" && d.reason ? `: ${d.reason}` : ""}</p></div>
              {d.status !== "missing" && <Button size="sm" variant="outline" disabled={!!busy} aria-label={`Download ${d.label}`} onClick={() => download(d.key)}><Download className="h-4 w-4" /></Button>}
              {d.status === "uploaded" && <>
                <Button size="sm" disabled={!!busy} onClick={() => onReview(d.key, "approve")}><Check className="h-4 w-4" /> Approve</Button>
                <Button size="sm" variant="outline" disabled={!!busy} onClick={() => { setRejecting(d.key); setReason(""); }}><X className="h-4 w-4" /> Ask again</Button>
              </>}
            </div>
            {rejecting === d.key && d.status === "uploaded" && (
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); onReview(d.key, "reject", reason); setRejecting(""); }}>
                <Input autoFocus required maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} aria-label="What is wrong" placeholder="What is wrong? The candidate will see this." />
                <Button size="sm" type="submit" className="shrink-0">Send</Button>
              </form>
            )}
          </li>
        ))}
      </ul>
      {data.linkExpired && <p className="text-sm font-bold text-red-700">The link has run out. Resend the email to make it work again.</p>}
      <div className="flex flex-wrap gap-2">
        {!data.complete && <Button disabled={!!busy || (data.declined && !data.offerSignedAt)} onClick={onResend}><Send className="h-4 w-4" /> Resend email</Button>}
        <Button variant="outline" onClick={() => navigator.clipboard.writeText(data.url).then(() => setCopied(true), () => {})}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy link"}</Button>
        <Button asChild variant="outline"><a href={`https://wa.me/${waNumber(app.phone)}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><WhatsAppIcon className="h-4 w-4" /> WhatsApp</a></Button>
        {!data.offerSignedAt && <Button variant="ghost" onClick={onEdit}>Change offer</Button>}
      </div>
    </div>
  );
}
