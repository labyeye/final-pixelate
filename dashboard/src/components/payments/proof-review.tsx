"use client";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { askText, resultSeen } from "@/lib/action-flow";

/** Screenshots clients uploaded, waiting for approve / reject. Hidden when there are none. */
export function ProofReview() {
  const [rows, setRows] = useState<any[]>([]);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");

  const load = useCallback(() => {
    apiFetch("/api/payment-proofs")
      .then((r) => (r.ok ? r.json() : []))
      .then((all: any[]) => setRows(all.filter((x) => x.status === "PENDING")))
      .catch(() => {});
  }, []);
  useEffect(load, [load]);
  if (!rows.length) return null;

  async function view(id: string) {
    const tab = window.open("", "_blank"); // opened before await so it isn't popup-blocked
    const res = await apiFetch(`/api/payment-proofs/${id}`);
    if (!res.ok || !tab) return tab?.close();
    tab.location.href = URL.createObjectURL(await res.blob());
  }

  async function review(p: any, action: "approve" | "reject") {
    const reason = action === "reject" ? await askText({ title: "Reject this payment?", body: "The client gets a WhatsApp message.", danger: true, yes: "Yes, reject", input: { label: "Reason to tell the client (optional)" } }) : "";
    if (reason === null) return;
    setBusy(p._id);
    const res = await apiFetch(`/api/payment-proofs/${p._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason, amount: amounts[p._id] }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) return toast({ title: "Failed", description: data.error, variant: "destructive" });
    toast({
      title: action === "approve" ? "Payment recorded" : "Rejected",
      description: data.notified ? "Client informed on WhatsApp." : "WhatsApp message did not go (no number, or client has not messaged in 24h).",
    });
    if (action === "approve") {
      await resultSeen();
      window.location.reload();
    } // refresh invoice totals
    else load();
  }

  return (
    <div className="border-2 border-black bg-amber-50 p-4 space-y-3">
      <h2 className="font-black">Payment screenshots to check ({rows.length})</h2>
      {rows.map((p) => (
        <div key={p._id} className="flex flex-wrap items-center gap-3 bg-white border-2 border-black p-3 text-sm">
          <span className="font-bold">{p.clientName || "Client"}</span>
          <span className="font-mono text-xs">{p.invoiceNo}</span>
          <label className="flex items-center gap-1 ml-auto">
            Rs.
            <Input type="number" className="w-28 h-8" value={amounts[p._id] ?? String(p.amount)} onChange={(e) => setAmounts((a) => ({ ...a, [p._id]: e.target.value }))} />
          </label>
          <Button size="sm" variant="outline" onClick={() => view(p._id)}>View</Button>
          <Button size="sm" disabled={busy === p._id} onClick={() => review(p, "approve")}>Approve</Button>
          <Button size="sm" variant="destructive" disabled={busy === p._id} onClick={() => review(p, "reject")}>Reject</Button>
        </div>
      ))}
    </div>
  );
}
