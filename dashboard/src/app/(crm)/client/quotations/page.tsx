"use client";

import { CardListSkeleton } from "@/components/ui/skeletons";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { priceRows, quotationTotal } from "@/lib/quotation-total";

const rs = (n: number) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const STATUS_STYLE: Record<string, string> = {
  APPROVED: "bg-green-500 text-white",
  ACCEPTED: "bg-green-500 text-white",
  REJECTED: "bg-red-500 text-white",
  SENT: "bg-amber-300",
};

/** Quotations sent to this client, with the price breakdown and terms. Read-only. */
export default function ClientQuotationsPage() {
  const [quotes, setQuotes] = useState<any[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    apiFetch("/api/quotations")
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => setQuotes(Array.isArray(rows) ? rows : []))
      .catch(() => setQuotes([]));
  }, []);

  return (
    <div className="max-w-4xl space-y-6 font-headline">
      <div>
        <h1 className="text-4xl font-black tracking-tighter">Quotations</h1>
        <p className="text-muted-foreground mt-1">Price breakdown and terms for each quotation we've sent you.</p>
      </div>

      {quotes === null ? (
        <CardListSkeleton />
      ) : quotes.length === 0 ? (
        <div className="border-2 border-black bg-white p-8 text-center text-muted-foreground">No quotations yet.</div>
      ) : (
        <div className="space-y-3">
          {quotes.map((q) => {
            const id = String(q._id);
            const isOpen = open === id;
            const status = String(q.status || "DRAFT").toUpperCase();
            const rows = priceRows(q);
            const detail: [string, any][] = [
              ["Objective", q.objective],
              ["Scope", q.scope],
              ["Deliverables", q.deliverables],
              ["Timeline", q.timeline],
              ["Payment terms", q.paymentTerms],
              ["Notes", q.notes],
            ];
            return (
              <div key={id} className="border-2 border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                <button
                  onClick={() => setOpen(isOpen ? null : id)}
                  aria-expanded={isOpen}
                  className="w-full flex flex-wrap items-center gap-3 p-4 text-left"
                >
                  <div className="flex-1 min-w-[12rem]">
                    <p className="font-black">{q.title || "Quotation"}</p>
                    <p className="text-sm text-muted-foreground">
                      {[q.quoteId, (q.date || q.createdAt) && new Date(q.date || q.createdAt).toLocaleDateString("en-IN")]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <span className="font-black tabular-nums">{rs(quotationTotal(q))}</span>
                  <span className={`text-xs font-bold border-2 border-black px-2 py-0.5 ${STATUS_STYLE[status] ?? "bg-white"}`}>
                    {status}
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>

                {isOpen && (
                  <div className="border-t-2 border-black p-4 space-y-4 text-sm">
                    {rows.length > 0 && (
                      <table className="w-full">
                        <tbody>
                          {rows.map((r, i) => (
                            <tr key={i} className="border-b border-black/10">
                              <td className="py-1.5">{r.name}</td>
                              <td className="py-1.5 text-right tabular-nums">{rs(r.amount)}</td>
                            </tr>
                          ))}
                          <tr className="font-black">
                            <td className="pt-2">Total</td>
                            <td className="pt-2 text-right tabular-nums">{rs(quotationTotal(q))}</td>
                          </tr>
                        </tbody>
                      </table>
                    )}
                    {detail
                      .filter(([, v]) => (Array.isArray(v) ? v.length > 0 : typeof v === "string" && v.trim()))
                      .map(([label, v]) => (
                        <div key={label}>
                          <p className="font-black">{label}</p>
                          {Array.isArray(v) ? (
                            <ul className="list-disc pl-5 text-muted-foreground space-y-0.5">
                              {v.map((item: any, i: number) => (
                                <li key={i}>
                                  {typeof item === "string" ? (
                                    item
                                  ) : (
                                    <>
                                      <span className="font-bold text-foreground">{item?.phase}</span>
                                      {item?.phase && item?.description ? ": " : ""}
                                      {item?.description}
                                    </>
                                  )}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="whitespace-pre-line text-muted-foreground">{v}</p>
                          )}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
