"use client";

import { CardListSkeleton } from "@/components/ui/skeletons";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { ProofUpload } from "@/components/payments/proof-upload";
import { InvoicePdfButton } from "@/components/client/invoice-pdf-button";
import { HourLedger } from "@/components/clients/hour-ledger";
import { hoursText, type HourAccount } from "@/lib/hour-packs";

const rs = (n: number) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const totalOf = (i: any) => Number(i.amount || 0) + Number(i.tax || 0);
const isPaid = (i: any) => String(i.status).toUpperCase() === "PAID";
const isCancelled = (i: any) => ["CANCELLED", "CANCELED"].includes(String(i.status).toUpperCase());
const paidOf = (i: any) => (isPaid(i) ? totalOf(i) : Number(i.paidAmount || 0));

const STATUS_STYLE: Record<string, string> = {
  PAID: "bg-green-500 text-white",
  OVERDUE: "bg-red-500 text-white",
  PARTIAL: "bg-amber-300",
};

/** All invoices for this client: what's due, PDF download, and payment-proof upload. */
export default function ClientInvoicesPage() {
  const [invoices, setInvoices] = useState<any[] | null>(null);
  const [hours, setHours] = useState<HourAccount | null>(null);

  useEffect(() => {
    apiFetch("/api/invoices")
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => setInvoices(Array.isArray(rows) ? rows : []))
      .catch(() => setInvoices([]));
    apiFetch("/api/hour-packs")
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => setHours(rows[0] ?? null))
      .catch(() => {});
  }, []);

  const list = (invoices ?? []).filter((i) => !isCancelled(i));
  const billed = list.reduce((s, i) => s + totalOf(i), 0);
  const paid = list.reduce((s, i) => s + paidOf(i), 0);
  const due = Math.max(0, billed - paid);

  return (
    <div className="max-w-4xl space-y-6 font-headline">
      <div>
        <h1 className="text-4xl font-black tracking-tighter">Invoices & Payments</h1>
        <p className="text-muted-foreground mt-1">
          Paid by bank transfer or UPI? Upload the screenshot on the invoice and we'll confirm it.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: "Total billed", value: billed },
          { label: "Paid", value: paid },
          { label: "Due", value: due, accent: due > 0 },
        ].map((s) => (
          <div
            key={s.label}
            className={`border-2 border-black p-4 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] ${s.accent ? "bg-amber-100" : "bg-white"}`}
          >
            <p className="text-xs font-bold text-muted-foreground">{s.label}</p>
            <p className="text-2xl font-black tabular-nums">{invoices === null ? "—" : rs(s.value)}</p>
          </div>
        ))}
      </div>

      {hours && (
        <section className="border-2 border-black bg-white">
          <div className="flex items-center justify-between gap-3 p-4">
            <h2 className="text-lg font-black">Prepaid hours</h2>
            <p className="font-black tabular-nums">{hoursText(hours.balance)} left</p>
          </div>
          <HourLedger entries={hours.entries} />
        </section>
      )}

      {invoices === null ? (
        <CardListSkeleton />
      ) : invoices.length === 0 ? (
        <div className="border-2 border-black bg-white p-8 text-center text-muted-foreground">No invoices yet.</div>
      ) : (
        <div className="border-2 border-black bg-white divide-y-2 divide-black">
          {invoices.map((inv) => {
            const status = String(inv.status || "DRAFT").toUpperCase();
            return (
              <div key={String(inv._id ?? inv.id)} className="flex flex-wrap items-center gap-3 p-4">
                <div className="flex-1 min-w-[12rem]">
                  <p className="font-black">{inv.title || inv.invoiceNo || "Invoice"}</p>
                  <p className="text-sm text-muted-foreground">
                    {[
                      inv.title && inv.invoiceNo,
                      inv.issueDate && `Issued ${new Date(inv.issueDate).toLocaleDateString("en-IN")}`,
                      inv.dueDate && !isPaid(inv) && !isCancelled(inv) && `Due ${new Date(inv.dueDate).toLocaleDateString("en-IN")}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span className="font-black tabular-nums">{rs(totalOf(inv))}</span>
                <span className={`text-xs font-bold border-2 border-black px-2 py-0.5 ${STATUS_STYLE[status] ?? "bg-white"}`}>
                  {status}
                </span>
                {!isPaid(inv) && !isCancelled(inv) && <ProofUpload invoice={inv} />}
                <InvoicePdfButton invoice={inv} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
