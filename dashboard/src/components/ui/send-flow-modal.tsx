"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Download, ExternalLink, FileText, Loader2, Send, X } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { closeSendFlow, sendFlow, waNumber, type SendFlow } from "@/lib/send-flow";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WhatsAppIcon } from "@/components/nest-hr-wa/wa-icon";
import { cn } from "@/lib/utils";

type Step = "pdf" | "message" | "sending" | "sent" | "failed";

async function post(url: string, body: BodyInit) {
  const res = await apiFetch(url, {
    quiet: true, // this modal is the confirm, the progress and the result
    method: "POST",
    ...(typeof body === "string" && { headers: { "Content-Type": "application/json" } }),
    body,
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw Object.assign(new Error(j.error || `Request failed (${res.status})`), { code: j.code });
  return j;
}
const reason = (e: any) => (e instanceof TypeError ? "Could not reach the server. Check your internet and try again." : e?.message || "Something went wrong.");

/** WhatsApp shows *text* in bold. */
const bold = (text: string) => text.split(/(\*[^*\n]+\*)/).map((t, i) => (/^\*[^*\n]+\*$/.test(t) ? <b key={i}>{t.slice(1, -1)}</b> : t));

/** Placed once, in the dashboard layout. Opened with openSendFlow. */
export function SendFlowModal() {
  const flow = useSyncExternalStore(sendFlow.subscribe, sendFlow.get, sendFlow.server);
  useEffect(() => closeSendFlow, []); // logging out must not leave a client's document open
  return flow && <Flow key={flow.id} flow={flow} />;
}

function Flow({ flow }: { flow: SendFlow }) {
  const [step, setStep] = useState<Step>("pdf");
  const [file, setFile] = useState<{ blob: Blob; filename: string; url: string } | null>(null);
  const [pdfError, setPdfError] = useState("");
  const [phone, setPhone] = useState(flow.client.phone ?? "");
  const [text, setText] = useState("");
  const [textError, setTextError] = useState<{ message: string; code?: string } | null>(null);
  const [allowing, setAllowing] = useState(false);
  const [percent, setPercent] = useState(0);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const mediaId = useRef<string | undefined>(undefined);
  const url = useRef("");

  const makePdf = useCallback(async () => {
    setPdfError("");
    try {
      const made = await flow.makePdf();
      URL.revokeObjectURL(url.current);
      url.current = URL.createObjectURL(new Blob([made.blob], { type: "application/pdf" }));
      setFile({ ...made, url: url.current });
    } catch (e) {
      setPdfError(reason(e));
    }
  }, [flow]);

  const loadText = useCallback(async () => {
    setTextError(null);
    try {
      setText((await post(flow.api, JSON.stringify({ ...flow.body, clientName: flow.client.name, preview: true }))).message);
    } catch (e: any) {
      setTextError({ message: reason(e), code: e?.code });
    }
  }, [flow]);

  useEffect(() => {
    makePdf();
    loadText();
    return () => URL.revokeObjectURL(url.current);
  }, [makePdf, loadText]);

  const allow = async () => {
    setAllowing(true);
    try {
      await post("/api/whatsapp-optin", JSON.stringify({ clientId: flow.client.id, source: "send_flow" }));
      flow.onOptIn?.();
      await loadText();
    } catch (e) {
      setTextError({ message: reason(e), code: "OPT_IN_REQUIRED" });
    }
    setAllowing(false);
  };

  const to = waNumber(phone);
  const send = async () => {
    if (!file) return;
    setStep("sending");
    setPercent(5);
    // The browser gives no real percentage here, so the bar creeps towards the end of the running stage.
    const creep = setTimeout(() => setPercent(60), 50);
    try {
      if (!flow.serverSide && !mediaId.current) {
        let body: BodyInit;
        if (flow.storedPdf) body = JSON.stringify({ pdfUrl: flow.storedPdf, filename: file.filename });
        else {
          body = new FormData();
          body.append("file", new File([file.blob], file.filename, { type: "application/pdf" }));
        }
        mediaId.current = (await post("/api/upload-whatsapp-media", body)).mediaId;
        if (!mediaId.current) throw new Error("WhatsApp did not accept the PDF.");
      }
      clearTimeout(creep);
      setPercent(92);
      const j = await post(
        flow.api,
        JSON.stringify({ ...flow.body, clientName: flow.client.name, ...(!flow.serverSide && { phone: to, mediaId: mediaId.current, filename: file.filename }) }),
      );
      setWarning(j.warning || "");
      setPercent(100);
      await new Promise((r) => setTimeout(r, 500)); // let the bar reach the end
      setStep("sent");
      flow.onSent?.();
    } catch (e) {
      clearTimeout(creep);
      setError(reason(e));
      setStep("failed");
    }
  };

  const busy = step === "sending";
  const title = [flow.what, flow.no].filter(Boolean).join(" ");
  const steps = [...(flow.saved ? ["Saved"] : []), "PDF", "Message", "Send"];
  const at = (flow.saved ? 1 : 0) + (step === "pdf" ? 0 : step === "message" ? 1 : step === "sent" ? 3 : 2);

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && closeSendFlow()}>
      <DialogContent className="max-w-[calc(100vw-1.5rem)] sm:max-w-2xl" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-8 font-black"><WhatsAppIcon className="h-5 w-5 shrink-0 text-[#128C4B]" /> <span className="break-words">{title}</span></DialogTitle>
          <DialogDescription>{flow.saved ? `${flow.saved}. Now send it to ${flow.client.name}.` : `Send to ${flow.client.name} on WhatsApp`}</DialogDescription>
        </DialogHeader>

        <ol className="flex items-center gap-2" aria-label="Steps">
          {steps.map((label, i) => (
            <li key={label} aria-current={i === at ? "step" : undefined} className={cn("flex items-center gap-2", i > 0 && "flex-1")}>
              {i > 0 && <span className={cn("h-0.5 flex-1 transition-colors duration-500", i <= at ? "bg-green-600" : "bg-gray-300")} />}
              <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-black transition-colors duration-300", i < at ? "border-green-600 bg-green-600 text-white" : i === at ? "border-black bg-[#024BAB] text-white" : "border-gray-300 text-gray-500")}>
                {i < at ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <span className={cn("text-xs font-bold", i === at ? "" : "hidden text-muted-foreground sm:inline")}>{label}</span>
            </li>
          ))}
        </ol>

        {step === "pdf" && (
          <div className="min-w-0 space-y-4">
            <div className="flex h-[52vh] items-center justify-center border-2 border-black bg-gray-100">
              {file ? (
                <iframe src={`${file.url}#toolbar=0&navpanes=0&view=FitH`} title={`${title} PDF`} className="h-full w-full bg-white" />
              ) : pdfError ? (
                <div className="space-y-3 p-6 text-center" role="alert">
                  <p className="font-bold">The PDF could not be made</p>
                  <p className="text-sm text-muted-foreground">{pdfError}</p>
                  <Button variant="outline" onClick={makePdf}>Try again</Button>
                </div>
              ) : (
                <p className="flex items-center gap-2 text-sm font-bold" role="status"><Loader2 className="h-5 w-5 animate-spin" /> Making the PDF…</p>
              )}
            </div>
            {file && (
              <div className="flex flex-wrap gap-4 text-sm font-bold text-[#024BAB]">
                <a href={file.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:underline"><ExternalLink className="h-4 w-4" /> Open full size</a>
                <a href={file.url} download={file.filename} className="flex items-center gap-1.5 hover:underline"><Download className="h-4 w-4" /> Download</a>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" onClick={closeSendFlow}>Not now</Button>
              <Button disabled={!file} onClick={() => setStep("message")}>Next: message</Button>
            </div>
          </div>
        )}

        {step === "message" && file && (
          <form className="min-w-0 space-y-4" onSubmit={(e) => { e.preventDefault(); if (text && !textError && (to || flow.serverSide)) send(); }}>
            <label className="block space-y-1 text-sm font-bold">
              WhatsApp number
              <Input type="tel" value={phone} disabled={flow.serverSide} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" />
              {!to && <span className="block text-xs font-semibold text-red-600">{phone ? "This number is not complete." : `No number is saved for ${flow.client.name}.`}</span>}
            </label>
            <div className="border-2 border-black bg-[#ECE5DD] p-4">
              <div className="ml-auto max-w-md rounded-lg bg-[#DCF8C6] p-2 text-sm shadow">
                <div className="flex items-center gap-2 rounded bg-black/5 p-2.5">
                  <FileText className="h-6 w-6 shrink-0 text-red-600" />
                  <span className="min-w-0 truncate font-semibold">{file.filename}</span>
                </div>
                <div className="max-h-[30vh] overflow-y-auto whitespace-pre-wrap break-words p-2">
                  {textError ? <span className="text-muted-foreground">Message not available</span> : text ? bold(text) : <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Loading message…</span>}
                </div>
              </div>
            </div>
            {textError && (
              <div className="space-y-2 border-2 border-red-600 bg-red-50 p-3 text-sm" role="alert">
                <p className="font-semibold text-red-700">{textError.code === "OPT_IN_REQUIRED" ? `${flow.client.name} has not agreed to WhatsApp messages yet.` : textError.message}</p>
                {textError.code === "OPT_IN_REQUIRED" && flow.client.id
                  ? <Button type="button" size="sm" variant="outline" disabled={allowing} onClick={allow}>{allowing && <Loader2 className="h-4 w-4 animate-spin" />} Client has agreed, allow it</Button>
                  : <Button type="button" size="sm" variant="outline" onClick={loadText}>Try again</Button>}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Button type="button" variant="outline" onClick={() => setStep("pdf")}>Back to PDF</Button>
              <Button type="submit" disabled={!text || !!textError || (!to && !flow.serverSide)} className="bg-[#128C4B] px-2 text-white hover:bg-[#0e733d]"><Send className="h-4 w-4" /> <span>Confirm<span className="hidden sm:inline"> and send</span></span></Button>
            </div>
          </form>
        )}

        {(busy || step === "failed") && (
          <div className="min-w-0 space-y-5 py-4 text-center">
            <div className="relative mx-auto h-28 w-full max-w-sm overflow-hidden" aria-hidden>
              {busy ? (
                <>
                  <FileText className="absolute left-3 top-9 h-10 w-10 text-[#024BAB]" />
                  <WhatsAppIcon className="absolute right-3 top-9 h-10 w-10 text-[#25D366]" />
                  <Send className="send-plane absolute left-1/2 top-10 h-8 w-8 text-[#FA731C]" />
                </>
              ) : (
                <span className="nb-badge mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-full border-2 border-black bg-red-600 text-white"><X className="h-9 w-9" /></span>
              )}
            </div>
            <div role="progressbar" aria-label="Sending" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-5 w-full overflow-hidden border-2 border-black bg-white">
              <div className={cn("h-full ease-out", step === "failed" ? "bg-red-600" : "send-bar bg-[#25D366]")} style={{ width: `${percent}%`, transition: `width ${percent === 100 ? 0.4 : percent <= 5 ? 0 : 5}s ease-out` }} />
            </div>
            {busy ? (
              <p className="font-bold" role="status">{percent === 100 ? "Done" : percent > 60 ? `Sending to ${flow.client.name}…` : flow.serverSide ? "Sending…" : "Uploading the PDF…"}</p>
            ) : (
              <>
                <div role="alert"><p className="font-black">Not sent</p><p className="text-sm text-red-700">{error}</p></div>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" onClick={() => setStep("message")}>Back to message</Button>
                  <Button onClick={send}>Try again</Button>
                </div>
              </>
            )}
          </div>
        )}

        {step === "sent" && (
          <div className="min-w-0 space-y-5 py-4 text-center" role="status">
            <span className="nb-badge mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-black bg-[#25D366] text-white"><Check className="h-11 w-11" strokeWidth={3} /></span>
            <div>
              <p className="text-xl font-black">{flow.what} sent</p>
              <p className="text-sm text-muted-foreground">{flow.client.name}{to && ` · +${to}`}. You can see when it is delivered in WhatsApp › Webhook Log.</p>
              {warning && <p className="mt-2 text-sm font-semibold text-amber-700">{warning}</p>}
            </div>
            <Button className="w-full" onClick={closeSendFlow}>Done</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
