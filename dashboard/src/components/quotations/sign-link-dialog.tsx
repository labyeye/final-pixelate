"use client";

import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { waNumber } from "@/lib/send-flow";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WhatsAppIcon } from "@/components/nest-hr-wa/wa-icon";

/** The private link where the client signs, ready to copy or send. */
export function SignLinkDialog({ quote, client, onClose }: { quote: any; client?: any; onClose: () => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiFetch(`/api/quotations/${quote._id || quote.id}/sign-link`, { method: "POST", quiet: true })
      .then(async (res) => {
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(j.error || "Could not make the link");
        setUrl(window.location.origin + j.path);
      })
      .catch((e) => setError(e.message));
  }, [quote]);

  const name = client?.name || quote.clientName || "there";
  const text = `Hi ${name},\n\nPlease read and sign quotation ${quote.quoteId || ""} (${quote.title || "your project"}) here:\n${url}\n\n- Pixelate Nest`;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[calc(100vw-1.5rem)] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-black">Get the client&apos;s signature</DialogTitle>
          <DialogDescription>Send this private link to {name}. Anyone who has it can sign, so send it only to them. It works for at least 7 days.</DialogDescription>
        </DialogHeader>
        {error ? <p className="border-2 border-red-600 bg-red-50 p-3 text-sm font-semibold text-red-700" role="alert">{error}</p>
          : !url ? <p className="flex items-center gap-2 text-sm font-bold" role="status"><Loader2 className="h-4 w-4 animate-spin" /> Making the link…</p>
          : (
            <div className="min-w-0 space-y-4">
              <Input readOnly value={url} aria-label="Sign link" onFocus={(e) => e.target.select()} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Button variant="outline" onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true), () => setError("Could not copy. Select the link and copy it."))}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy link"}</Button>
                <Button asChild className="bg-[#128C4B] text-white hover:bg-[#0e733d]"><a href={`https://wa.me/${waNumber(client?.phone || client?.whatsapp)}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><WhatsAppIcon className="h-4 w-4" /> Open in WhatsApp</a></Button>
              </div>
              <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm font-bold text-[#024BAB] hover:underline"><ExternalLink className="h-4 w-4" /> See the sign page</a>
            </div>
          )}
      </DialogContent>
    </Dialog>
  );
}
