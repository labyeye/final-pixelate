"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { toast } from "@/hooks/use-toast";

/** "Upload payment screenshot" control on a client's invoice row. */
export function ProofUpload({ invoice }: { invoice: any }) {
  const invoiceId = String(invoice._id ?? invoice.id);
  const [state, setState] = useState<{ status?: string; reason?: string }>({});
  const [busy, setBusy] = useState(false);
  const balance = Math.max(0, Number(invoice.amount || 0) + Number(invoice.tax || 0) - Number(invoice.paidAmount || 0));

  useEffect(() => {
    apiFetch("/api/payment-proofs")
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: any[]) => setState(rows.find((x) => x.invoiceId === invoiceId) || {}))
      .catch(() => {});
  }, [invoiceId]);

  if (String(invoice.status).toUpperCase() === "PAID" || !balance) return null;
  if (state.status === "PENDING") return <span className="text-xs font-bold text-amber-700">Screenshot under checking</span>;

  async function upload(file: File) {
    setBusy(true);
    const form = new FormData();
    form.append("file", file);
    form.append("invoiceId", invoiceId);
    form.append("amount", String(balance));
    const res = await apiFetch("/api/payment-proofs", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return toast({ title: "Upload failed", description: data.error, variant: "destructive" });
    setState({ status: "PENDING" });
    toast({ title: "Screenshot sent", description: "We will check it and confirm." });
  }

  return (
    <span className="flex items-center gap-2">
      {state.status === "REJECTED" && <span className="text-xs font-bold text-red-700">Not verified{state.reason ? `: ${state.reason}` : ""}</span>}
      <label className="cursor-pointer border-2 border-black px-3 py-1.5 text-xs font-bold">
        {busy ? "Uploading..." : "Upload payment screenshot"}
        <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
    </span>
  );
}
