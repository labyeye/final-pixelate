"use client";

import React from "react";
import { apiFetch } from "@/lib/api-fetch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileSpreadsheet } from "lucide-react";
import { readExpenseFile, type ImportedExpense } from "@/lib/expense-import";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from "@/components/expenses/add-expense-dialog";

type Row = ImportedExpense & { pick: boolean; duplicate: boolean; kind?: "expense" | "inventory"; gstNumber?: string };
const cell = "w-full border border-black/30 rounded-sm px-1.5 py-1 text-xs bg-white";

export function ImportExpenseDialog({ existing, onImported }: { existing: any[]; onImported: () => void }) {
  const [open, setOpen] = React.useState(false);
  const [rows, setRows] = React.useState<Row[]>([]);
  const [message, setMessage] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const read = async (file: File) => {
    setMessage("");
    try {
      const found = file.name.toLowerCase().endsWith(".pdf") ? await readPdf(file) : await readExpenseFile(file);
      const key = (e: any) => `${String(e.date).slice(0, 10)}|${Number(e.amount)}|${String(e.title).toLowerCase()}`;
      const seen = new Set(existing.map(key));
      setRows(found.map((e) => ({ ...e, duplicate: seen.has(key(e)), pick: !seen.has(key(e)) })));
      if (!found.length) setMessage("No expenses found. The sheet needs a heading row with an Amount / Total column and a Description / Item column.");
    } catch {
      setMessage("Could not read this file.");
    }
  };

  // PDF bill -> python reader decides what it is (Meta bill = marketing, Amazon goods = inventory ...)
  const readPdf = async (file: File): Promise<Row[]> => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await apiFetch("/api/bills/analyze", { method: "POST", body: fd });
    const b = await res.json();
    if (!res.ok) throw new Error(b.error || "failed");
    return [{ ...b, status: "paid", note: "Read from PDF bill", pick: true, duplicate: false }];
  };

  const patch = (i: number, p: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const chosen = rows.filter((r) => r.pick);

  const save = async () => {
    setSaving(true);
    const left: Row[] = rows.filter((r) => !r.pick);
    let done = 0;
    for (const row of chosen) {
      const { pick, duplicate, kind, gstNumber, ...body } = row;
      try {
        if (!body.title || !(body.amount > 0)) throw new Error("incomplete");
        const res = await apiFetch("/api/expenses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error("failed");
        if (kind === "inventory") {
          // goods bought: every line item goes to stock too (whole bill as one item if no lines were read)
          const lines = body.items?.length ? body.items : [{ name: body.title, qty: 1, amount: body.amount }];
          for (const it of lines) {
            const qty = it.qty || 1;
            await apiFetch("/api/inventory", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                itemName: it.name,
                quantityAvailable: qty,
                price: it.amount / qty,
                vendorName: body.vendor,
                vendorGstNumber: gstNumber || null,
              }),
            });
          }
        }
        done++;
      } catch {
        left.push(row); // stays on screen so it can be fixed and saved again
      }
    }
    setSaving(false);
    const failed = chosen.length - done;
    setRows(failed ? left : []);
    setMessage(`${done} expense(s) saved.${failed ? ` ${failed} could not be saved: check title and amount.` : ""}`);
    onImported();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (saving) return;
        setOpen(v);
        setRows([]);
        setMessage("");
      }}
    >
      <DialogTrigger asChild>
        <Button size="lg" variant="outline" className="gap-2 border-2 border-black">
          <FileSpreadsheet className="h-5 w-5" /> Import Bill
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black">Import bill (PDF / Excel)</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Upload a PDF bill and it is identified automatically (Meta bill = Marketing, Claude bill = Software, goods from Amazon or any shop = also added to Inventory). Or upload one bill (items and total) or an expense register (one row per expense, with a Date column). Details are filled
          automatically; check them before saving.
        </p>
        <input
          type="file"
          accept=".xlsx,.xls,.csv,.pdf"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) read(file);
          }}
        />
        {message && <p className="text-sm font-semibold">{message}</p>}
        {rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-xs">
              <thead>
                <tr className="text-left font-black">
                  {["", "Date", "What for", "Category", "Paid to", "Ref no.", "Payment", "Status", "Amount"].map((h, i) => (
                    <th key={i} className="p-1">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t align-top">
                    <td className="p-1">
                      <input type="checkbox" checked={r.pick} onChange={(e) => patch(i, { pick: e.target.checked })} />
                    </td>
                    <td className="p-1"><input type="date" className={cell} value={r.date} onChange={(e) => patch(i, { date: e.target.value })} /></td>
                    <td className="p-1 min-w-[200px]">
                      <input className={cell} value={r.title} onChange={(e) => patch(i, { title: e.target.value })} />
                      {r.duplicate && <span className="text-amber-700">Already in expenses</span>}
                      {!!r.items?.length && <span className="text-muted-foreground">{r.items.length} items (shown in the PDF)</span>}
                    </td>
                    <td className="p-1">
                      <select className={cell} value={r.category} onChange={(e) => patch(i, { category: e.target.value, kind: e.target.value === "inventory" ? "inventory" : "expense" })}>
                        {EXPENSE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                      </select>
                      {r.kind === "inventory" && <span className="text-emerald-700">Also added to Inventory</span>}
                    </td>
                    <td className="p-1"><input className={cell} value={r.vendor} onChange={(e) => patch(i, { vendor: e.target.value })} /></td>
                    <td className="p-1"><input className={cell} value={r.reference} onChange={(e) => patch(i, { reference: e.target.value })} /></td>
                    <td className="p-1">
                      <select className={cell} value={r.paymentMethod} onChange={(e) => patch(i, { paymentMethod: e.target.value })}>
                        {PAYMENT_METHODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                      </select>
                    </td>
                    <td className="p-1">
                      <select className={cell} value={r.status} onChange={(e) => patch(i, { status: e.target.value })}>
                        <option value="paid">Paid</option>
                        <option value="pending">Pending</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="p-1 w-28">
                      <input type="number" min={0} step="0.01" className={cell} value={r.amount} onChange={(e) => patch(i, { amount: Number(e.target.value) })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && (
          <DialogFooter>
            <Button size="lg" disabled={saving || !chosen.length} onClick={save}>
              {saving ? "Saving..." : `Save ${chosen.length} expense(s)`}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
