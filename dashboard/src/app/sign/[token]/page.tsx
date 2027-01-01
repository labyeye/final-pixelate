import type { Metadata } from "next";
import { CheckCircle2, FileText } from "lucide-react";
import * as svc from "@/lib/services";
import { extraInfo, priceRows, quotationTotal } from "@/lib/quotation-total";
import { cannotSign, openSignLink, versionOf } from "@/lib/quotation-sign";
import { SignForm } from "./sign-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign your quotation | Pixelate Nest", robots: "noindex, nofollow", referrer: "no-referrer" };

const rs = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => String(x ?? "").trim()).filter(Boolean) : []);

/** Public page: the client reads the quotation and signs it. No login; the link is private. */
export default async function SignPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const quote = await openSignLink(token);
  if (!quote) return <Shell><p className="text-lg font-bold">This link is no longer valid.</p><p className="text-muted-foreground">Please ask Pixelate Nest to send you a new one.</p></Shell>;

  const client: any = quote.clientId ? await svc.findById("clients", String(quote.clientId)) : null;
  const clientName = client?.businessName || client?.name || quote.clientName || "";
  const problem = cannotSign(quote);
  const pdf = `/api/sign/${token}/pdf`;
  const sections: [string, string[]][] = [
    ["Scope", list(quote.scope)],
    ["Deliverables", list(quote.deliverables)],
    ["Services", list((quote.services || []).map((s: any) => s.serviceName))],
    ["Timeline", list((quote.timeline || []).map((t: any) => [t?.phase, t?.duration].filter(Boolean).join(": ")))],
  ];

  return (
    <Shell>
      <div>
        <p className="text-sm font-bold text-[#F36F21]">{quote.quoteId}</p>
        <h1 className="break-words text-2xl font-black tracking-tight sm:text-3xl">{quote.title || "Quotation"}</h1>
        {clientName && <p className="text-muted-foreground">Prepared for {clientName}</p>}
      </div>

      <table className="w-full border-2 border-black bg-white text-sm">
        <tbody>
          {priceRows(quote).map((r, i) => (
            <tr key={i} className="border-b border-black/15"><td className="px-3 py-2">{r.name}</td><td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{rs(r.amount)}</td></tr>
          ))}
          <tr className="text-base font-black"><td className="px-3 py-2.5">Total</td><td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{rs(quotationTotal(quote))}</td></tr>
        </tbody>
      </table>

      {sections.filter(([, items]) => items.length).map(([label, items]) => (
        <section key={label}><h2 className="font-black">{label}</h2><ul className="list-disc space-y-0.5 pl-5 text-sm text-muted-foreground">{items.map((x, i) => <li key={i}>{x}</li>)}</ul></section>
      ))}
      {extraInfo(quote).map((b) => (
        <section key={b.label}><h2 className="font-black">{b.label}</h2><p className="whitespace-pre-line text-sm text-muted-foreground">{b.text}</p></section>
      ))}

      <a href={pdf} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 border-2 border-black bg-white p-3 font-bold hover:bg-gray-50"><FileText className="h-5 w-5" /> Read the full quotation (PDF)</a>

      {quote.clientSignature ? (
        <div className="flex items-start gap-3 border-2 border-black bg-green-100 p-4" role="status">
          <CheckCircle2 className="h-6 w-6 shrink-0 text-green-700" />
          <div><p className="font-black">Signed by {quote.clientSignature.name}</p><a href={`${pdf}?download`} className="text-sm font-bold text-[#024BAB] underline">Download the signed copy</a></div>
        </div>
      ) : problem ? (
        <p className="border-2 border-black bg-amber-100 p-4 font-bold" role="alert">{problem}</p>
      ) : (
        <SignForm token={token} version={versionOf(quote)} />
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background px-4 py-6 font-headline sm:py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/images/Logo_Color_Name_Large.png" alt="Pixelate Nest" className="h-14 w-auto object-contain" />
        {children}
      </div>
    </div>
  );
}
