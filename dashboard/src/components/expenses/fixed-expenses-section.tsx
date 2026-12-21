"use client";

import { apiFetch } from "@/lib/api-fetch";
import { PhotoField } from "@/components/ui/photo-field";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  FileUp,
  FileText,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Repeat,
  Pencil,
  History,
  X,
  CalendarPlus,
  Receipt,
  CreditCard,
} from "lucide-react";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from "./add-expense-dialog";
import { buildIndexMap } from "@/lib/dsa";

const CATEGORY_MAP = buildIndexMap(EXPENSE_CATEGORIES, (c) => c.value);
const PAYMENT_METHOD_MAP = buildIndexMap(PAYMENT_METHODS, (p) => p.value);

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabelFromKey(month: string) {
  if (!/^\d{4}-\d{2}$/.test(month || "")) return month || "—";
  return new Date(`${month}-01T00:00:00`).toLocaleString("default", {
    month: "long",
    year: "numeric",
  });
}

function monthOptions(count = 36) {
  const opts: { value: string; label: string }[] = [];
  const d = new Date();
  for (let i = 0; i < count; i++) {
    const dt = new Date(d.getFullYear(), d.getMonth() - i, 1);
    const value = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const label = dt.toLocaleString("default", {
      month: "long",
      year: "numeric",
    });
    opts.push({ value, label });
  }
  return opts;
}

function paymentMethodLabel(value?: string) {
  if (!value) return "";
  return PAYMENT_METHOD_MAP.get(value)?.label || value;
}

function categoryLabel(value?: string) {
  if (!value) return "Miscellaneous";
  return CATEGORY_MAP.get(value)?.label || value;
}

function billHref(url: string) {
  if (!url) return "#";
  if (url.startsWith("http")) return url;
  if (url.startsWith("/uploads/")) return url;
  return `https://www.pixelatenest.com${url}`;
}

function FixedExpenseLogo({
  logo,
  title,
  size = "md",
}: {
  logo?: string;
  title?: string;
  size?: "sm" | "md" | "lg";
}) {
  const cls =
    size === "sm"
      ? "h-9 w-9 text-xs"
      : size === "lg"
        ? "h-14 w-14 text-xl"
        : "h-12 w-12 text-base";
  return (
    <span
      className={`flex ${cls} shrink-0 items-center justify-center overflow-hidden border-2 border-black bg-[#024BAB] font-black text-white`}
    >
      {logo ? (
        <img
          src={logo}
          alt={title || "Expense logo"}
          className="h-full w-full bg-white object-contain p-0.5"
        />
      ) : (
        (title || "?")[0].toUpperCase()
      )}
    </span>
  );
}

function FixedExpenseFormDialog({
  editItem,
  open,
  onOpenChange,
  onSaved,
}: {
  editItem?: any | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved: () => void;
}) {
  const isEdit = Boolean(editItem);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("office");
  const [vendor, setVendor] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [note, setNote] = useState("");
  const [logo, setLogo] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editItem) {
      setTitle(editItem.title || "");
      setAmount(editItem.amount !== undefined ? String(editItem.amount) : "");
      setCategory(editItem.category || "office");
      setVendor(editItem.vendor || "");
      setPaymentMethod(editItem.paymentMethod || "");
      setNote(editItem.note || "");
      setLogo(editItem.logo || "");
    } else {
      setTitle("");
      setAmount("");
      setCategory("office");
      setVendor("");
      setPaymentMethod("");
      setNote("");
      setLogo("");
    }
  }, [open, editItem]);

  const handleSave = async () => {
    if (!title.trim() || !amount) return;
    setSaving(true);
    try {
      const id = editItem?._id ?? editItem?.id;
      const url = isEdit ? `/api/fixed-expenses/${id}` : "/api/fixed-expenses";
      const res = await apiFetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          amount: Number(amount),
          category,
          vendor: vendor.trim(),
          paymentMethod,
          note: note.trim(),
          logo,
        }),
      });
      if (!res.ok) throw new Error("Failed to save fixed expense");
      onOpenChange(false);
      onSaved();
    } catch (e) {
      console.error(e);
      alert("Failed to save fixed expense");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black">
            {isEdit ? "Edit Fixed Expense" : "New Fixed (Recurring) Expense"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <PhotoField
            title="Expense / Brand Logo"
            value={logo}
            onChange={setLogo}
            name={title}
            max={400}
          />
          <div className="space-y-1.5">
            <label className="text-sm font-bold">Title *</label>
            <Input
              placeholder="e.g. Office Rent, Server Hosting, Meta Ads..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-bold">Monthly Amount (₹) *</label>
              <Input
                placeholder="0"
                type="number"
                min={0}
                step={0.01}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold">Category</label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      <span className="flex items-center gap-2">
                        <c.icon className="h-4 w-4" />
                        {c.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-bold">Vendor / Paid To</label>
              <Input
                placeholder="e.g. AWS, Landlord, Google..."
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold">Default Payment Method</label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue placeholder="Select method" />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-bold">Notes</label>
            <Textarea
              placeholder="Billing cycle, account info, renewal date..."
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter className="pt-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving || !title.trim() || !amount}>
            {saving ? "Saving..." : isEdit ? "Update Expense" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RecordPaymentDialog({
  fixedExpense,
  initialMonth,
  initialPayment,
  allowMonthEdit,
  open,
  onOpenChange,
  onSaved,
}: {
  fixedExpense: any;
  initialMonth: string;
  initialPayment?: any | null;
  allowMonthEdit?: boolean;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved: (updated: any) => void;
}) {
  const [month, setMonth] = useState(initialMonth);
  const [amount, setAmount] = useState("");
  const [paidDate, setPaidDate] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceUrl, setInvoiceUrl] = useState("");
  const [invoiceName, setInvoiceName] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentAccount, setPaymentAccount] = useState("");
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const m = initialPayment?.month || initialMonth || currentMonth();
    setMonth(m);
    setAmount(String(initialPayment?.amount ?? fixedExpense.amount ?? ""));
    setPaidDate(
      initialPayment?.paidDate
        ? String(initialPayment.paidDate).slice(0, 10)
        : m === currentMonth()
          ? new Date().toISOString().slice(0, 10)
          : `${m}-01`,
    );
    setInvoiceNumber(initialPayment?.invoiceNumber || "");
    setInvoiceUrl(initialPayment?.invoiceUrl || "");
    setInvoiceName(
      initialPayment?.invoiceName ||
        (initialPayment?.invoiceUrl
          ? String(initialPayment.invoiceUrl).split("/").pop() || "Invoice"
          : ""),
    );
    setTransactionId(initialPayment?.transactionId || "");
    setPaymentMethod(
      initialPayment?.paymentMethod || fixedExpense.paymentMethod || "",
    );
    setPaymentAccount(initialPayment?.paymentAccount || "");
    setNote(initialPayment?.note || "");
  }, [open, initialMonth, initialPayment, fixedExpense]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/webp",
    ];
    if (!allowed.includes(file.type)) {
      alert("Only PDF, PNG, JPG, or WEBP files are allowed");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("File size must be less than 10MB");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await apiFetch("/api/upload-expense-bill", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Upload failed");
      setInvoiceUrl(data.url);
      setInvoiceName(file.name);
    } catch (err: any) {
      alert(err?.message || "Failed to upload invoice");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleConfirm = async () => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      alert("Please pick a valid month.");
      return;
    }
    if (!amount || Number(amount) <= 0) {
      alert("Please enter a valid amount.");
      return;
    }
    setSaving(true);
    try {
      const id = fixedExpense._id ?? fixedExpense.id;
      const res = await apiFetch(`/api/fixed-expenses/${id}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          status: "paid",
          amount: Number(amount),
          paidDate: paidDate || `${month}-01`,
          invoiceNumber: invoiceNumber.trim(),
          invoiceUrl: invoiceUrl || null,
          invoiceName: invoiceName || "",
          transactionId: transactionId.trim(),
          paymentMethod,
          paymentAccount: paymentAccount.trim(),
          note: note.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Failed to save payment");
      onSaved(data);
      onOpenChange(false);
    } catch (e: any) {
      console.error(e);
      alert(e?.message || "Failed to save payment details");
    } finally {
      setSaving(false);
    }
  };

  const isEditingExisting = Boolean(initialPayment?.status === "paid");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <FixedExpenseLogo
              logo={fixedExpense.logo}
              title={fixedExpense.title}
              size="sm"
            />
            <div>
              <DialogTitle className="text-xl font-black">
                {isEditingExisting
                  ? `Edit Payment — ${monthLabelFromKey(month)}`
                  : allowMonthEdit
                    ? "Add Monthly Expense Entry"
                    : `Mark Paid — ${monthLabelFromKey(month)}`}
              </DialogTitle>
              <p className="text-xs text-muted-foreground">
                {fixedExpense.title} · Saved to your Expenses & Analytics automatically.
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wide">
                Billing Month *
              </label>
              <Input
                type="month"
                value={month}
                disabled={!allowMonthEdit}
                onChange={(e) => {
                  const next = e.target.value;
                  setMonth(next);
                  if (/^\d{4}-\d{2}$/.test(next) && !initialPayment?.paidDate) {
                    setPaidDate(
                      next === currentMonth()
                        ? new Date().toISOString().slice(0, 10)
                        : `${next}-01`,
                    );
                  }
                }}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wide">
                Amount Paid (₹) *
              </label>
              <Input
                type="number"
                min={0}
                step={0.01}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wide">
                Payment Date
              </label>
              <Input
                type="date"
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
              />
            </div>
          </div>

          {/* Invoice Section */}
          <div className="border-2 border-black bg-[#F8FAFF] p-3.5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#024BAB]">
              <Receipt className="h-4 w-4" />
              Invoice Details
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">Invoice Number / Ref</label>
              <Input
                placeholder="e.g. INV-2026-0412"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="bg-white"
              />
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleFile}
            />
            {!invoiceUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="w-full border-2 border-dashed border-blue-300 bg-white p-4 flex flex-col items-center gap-1.5 text-blue-700 hover:border-blue-600 hover:bg-blue-50 transition-colors"
              >
                <FileUp className="h-5 w-5" />
                <span className="text-sm font-bold">
                  {uploading
                    ? "Uploading invoice..."
                    : "Upload Invoice / Receipt (PDF, PNG, JPG, WEBP)"}
                </span>
                <span className="text-xs text-muted-foreground">
                  Max size: 10MB
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-3 p-3 bg-white border-2 border-black">
                <FileText className="h-7 w-7 text-[#024BAB] shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">
                    {invoiceName || "Uploaded invoice"}
                  </p>
                  <a
                    href={billHref(invoiceUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#024BAB] hover:underline"
                  >
                    View invoice
                  </a>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-red-600 hover:bg-red-50"
                  title="Remove invoice"
                  onClick={() => {
                    setInvoiceUrl("");
                    setInvoiceName("");
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* Transaction Details Section */}
          <div className="border-2 border-black bg-[#FFF9F5] p-3.5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-orange-700">
              <CreditCard className="h-4 w-4" />
              Transaction Details
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold">
                  Transaction ID / UTR
                </label>
                <Input
                  placeholder="e.g. 432198765432 / TXN..."
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  className="bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold">Payment Method</label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger className="bg-white">
                    <SelectValue placeholder="Select method" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">
                Paid From Account / Card
              </label>
              <Input
                placeholder="e.g. HDFC Current A/c, ICICI Credit Card, Company UPI"
                value={paymentAccount}
                onChange={(e) => setPaymentAccount(e.target.value)}
                className="bg-white"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold">Monthly Note (optional)</label>
            <Textarea
              rows={2}
              placeholder="Any remarks about this month's bill or payment..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter className="pt-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving || uploading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={saving || uploading || !amount || !month}
          >
            {saving
              ? "Saving..."
              : isEditingExisting
                ? "Save Changes"
                : "Save Payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function HistoryDialog({
  fixedExpense,
  open,
  onOpenChange,
  onAddMonth,
  onEditPayment,
  onDeletePayment,
}: {
  fixedExpense: any;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAddMonth: () => void;
  onEditPayment: (payment: any) => void;
  onDeletePayment: (month: string) => void;
}) {
  const payments = useMemo(() => {
    const list = Array.isArray(fixedExpense?.payments)
      ? [...fixedExpense.payments]
      : [];
    return list.sort((a, b) => String(b.month).localeCompare(String(a.month)));
  }, [fixedExpense]);

  const paidPayments = payments.filter((p) => p.status === "paid");
  const totalPaid = paidPayments.reduce(
    (s, p) => s + Number(p.amount ?? fixedExpense.amount ?? 0),
    0,
  );
  const avgMonthly = paidPayments.length
    ? Math.round(totalPaid / paidPayments.length)
    : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
            <div className="flex items-center gap-3">
              <FixedExpenseLogo
                logo={fixedExpense.logo}
                title={fixedExpense.title}
                size="lg"
              />
              <div>
                <DialogTitle className="text-2xl font-black">
                  {fixedExpense.title}
                </DialogTitle>
                <p className="text-sm text-muted-foreground">
                  {categoryLabel(fixedExpense.category)}
                  {fixedExpense.vendor ? ` · ${fixedExpense.vendor}` : ""} ·
                  Baseline: ₹{Number(fixedExpense.amount || 0).toLocaleString()}
                  /mo
                </p>
              </div>
            </div>
            <Button size="sm" className="gap-1.5" onClick={onAddMonth}>
              <CalendarPlus className="h-4 w-4" />
              Add Previous Month
            </Button>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-3">
          <div className="border-2 border-black bg-[#F8FAFF] p-3">
            <p className="text-[11px] font-bold uppercase text-muted-foreground">
              Total Paid
            </p>
            <p className="text-xl font-black">
              ₹{totalPaid.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="border-2 border-black bg-[#F8FAFF] p-3">
            <p className="text-[11px] font-bold uppercase text-muted-foreground">
              Avg / Month
            </p>
            <p className="text-xl font-black">
              ₹{avgMonthly.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="border-2 border-black bg-[#F8FAFF] p-3">
            <p className="text-[11px] font-bold uppercase text-muted-foreground">
              Months Recorded
            </p>
            <p className="text-xl font-black">{paidPayments.length}</p>
          </div>
        </div>

        {payments.length === 0 ? (
          <div className="border-2 border-dashed border-black/30 p-8 text-center space-y-2">
            <p className="font-bold">No monthly payment history yet</p>
            <p className="text-sm text-muted-foreground">
              Click &quot;Add Previous Month&quot; to record past invoices and
              transaction details.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border-2 border-black">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 border-b-2 border-black">
                <tr>
                  <th className="p-2.5 text-left font-black">Month</th>
                  <th className="p-2.5 text-left font-black">Amount</th>
                  <th className="p-2.5 text-left font-black">Invoice</th>
                  <th className="p-2.5 text-left font-black">
                    Transaction Details
                  </th>
                  <th className="p-2.5 text-left font-black">Paid Date</th>
                  <th className="p-2.5 text-right font-black">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {payments.map((p) => {
                  const isPaid = p.status === "paid";
                  return (
                    <tr key={p.month} className="hover:bg-muted/20 align-top">
                      <td className="p-2.5 whitespace-nowrap">
                        <div className="font-bold">
                          {monthLabelFromKey(p.month)}
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                            isPaid ? "text-green-700" : "text-orange-700"
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <AlertCircle className="h-3 w-3" />
                          )}
                          {isPaid ? "Paid" : "Pending"}
                        </span>
                      </td>
                      <td className="p-2.5 font-black whitespace-nowrap">
                        ₹
                        {Number(
                          p.amount ?? fixedExpense.amount ?? 0,
                        ).toLocaleString("en-IN")}
                      </td>
                      <td className="p-2.5">
                        {p.invoiceNumber && (
                          <div className="font-semibold text-xs">
                            {p.invoiceNumber}
                          </div>
                        )}
                        {p.invoiceUrl ? (
                          <a
                            href={billHref(p.invoiceUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#024BAB] hover:underline mt-0.5"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            View Invoice
                          </a>
                        ) : (
                          !p.invoiceNumber && (
                            <span className="text-xs text-muted-foreground">
                              Not attached
                            </span>
                          )
                        )}
                      </td>
                      <td className="p-2.5">
                        {p.transactionId ? (
                          <div className="font-mono text-xs font-semibold">
                            {p.transactionId}
                          </div>
                        ) : (
                          <div className="text-xs text-muted-foreground">
                            No Txn ID
                          </div>
                        )}
                        <div className="text-xs text-muted-foreground">
                          {[
                            paymentMethodLabel(
                              p.paymentMethod || fixedExpense.paymentMethod,
                            ),
                            p.paymentAccount,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </div>
                        {p.note && (
                          <div className="text-[11px] italic text-muted-foreground mt-0.5 max-w-[220px] truncate">
                            {p.note}
                          </div>
                        )}
                      </td>
                      <td className="p-2.5 text-xs whitespace-nowrap text-muted-foreground">
                        {p.paidDate
                          ? new Date(
                              String(p.paidDate).slice(0, 10) + "T00:00:00",
                            ).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                      <td className="p-2.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Edit payment details"
                            onClick={() => onEditPayment(p)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:bg-destructive/10"
                            title="Delete month entry"
                            onClick={() => onDeletePayment(p.month)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function FixedExpensesSection({
  onChanged,
}: {
  onChanged?: () => void;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(currentMonth());
  const [addOpen, setAddOpen] = useState(false);
  const [editItem, setEditItem] = useState<any | null>(null);
  const [paymentModal, setPaymentModal] = useState<{
    item: any;
    month: string;
    payment?: any | null;
    allowMonthEdit?: boolean;
  } | null>(null);
  const [historyItemId, setHistoryItemId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiFetch("/api/fixed-expenses");
      if (!res.ok) throw new Error("Failed to fetch fixed expenses");
      const json = await res.json();
      setItems(Array.isArray(json) ? json : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const months = useMemo(() => monthOptions(36), []);

  // O(1) lookup of payment record by (itemId -> month -> payment)
  const paymentMaps = useMemo(() => {
    const outer = new Map<string, Map<string, any>>();
    for (const item of items) {
      const id = String(item._id ?? item.id);
      outer.set(id, buildIndexMap(item.payments || [], (p: any) => String(p.month || "")));
    }
    return outer;
  }, [items]);

  const getPayment = (item: any, m: string) =>
    paymentMaps.get(String(item._id ?? item.id))?.get(m);

  const summary = useMemo(() => {
    let baseline = 0;
    let paidAmt = 0;
    let paidCount = 0;
    let pendingAmt = 0;
    let pendingCount = 0;
    for (const item of items) {
      const base = Number(item.amount || 0);
      baseline += base;
      const p = paymentMaps.get(String(item._id ?? item.id))?.get(month);
      if (p?.status === "paid") {
        paidAmt += Number(p.amount ?? base);
        paidCount += 1;
      } else {
        pendingAmt += base;
        pendingCount += 1;
      }
    }
    return { baseline, paidAmt, paidCount, pendingAmt, pendingCount };
  }, [items, month]);

  const replaceItem = (updated: any) => {
    const uid = updated._id ?? updated.id;
    setItems((prev) => prev.map((i) => ((i._id ?? i.id) === uid ? updated : i)));
    onChanged?.();
  };

  const handleDeletePayment = async (item: any, targetMonth: string) => {
    if (
      !window.confirm(
        `Delete ${monthLabelFromKey(targetMonth)} entry for "${item.title}"? This will also remove its linked expense record.`,
      )
    )
      return;
    try {
      const id = item._id ?? item.id;
      const res = await apiFetch(
        `/api/fixed-expenses/${id}/payment?month=${encodeURIComponent(targetMonth)}`,
        { method: "DELETE" },
      );
      if (!res.ok) throw new Error("Failed");
      const updated = await res.json();
      replaceItem(updated);
    } catch (e) {
      console.error(e);
      alert("Failed to remove monthly entry");
    }
  };

  const handleDelete = async (item: any) => {
    try {
      const id = item._id ?? item.id;
      const res = await apiFetch(`/api/fixed-expenses/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed");
      setItems((prev) => prev.filter((i) => (i._id ?? i.id) !== id));
      onChanged?.();
    } catch (e) {
      console.error(e);
      alert("Failed to delete");
    }
  };

  const historyItem = historyItemId
    ? items.find((i) => String(i._id ?? i.id) === historyItemId) || null
    : null;

  const monthLabel = monthLabelFromKey(month);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Repeat className="h-5 w-5" />
          <div>
            <h2 className="text-lg font-black">Fixed / Recurring Expenses</h2>
            <p className="text-sm text-muted-foreground">
              Upload brand logos, log previous monthly bills with invoices &
              transaction IDs, and track recurring spend.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-[180px] border-2 border-black font-semibold">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="lg"
            className="gap-2"
            onClick={() => setAddOpen(true)}
          >
            <Plus className="h-5 w-5" />
            New Fixed Expense
          </Button>
        </div>
      </div>

      {/* Monthly Fixed Summary Strip */}
      {items.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="border-2 border-black bg-[#F8FAFF] p-3">
            <p className="text-xs font-bold uppercase text-muted-foreground">
              Monthly Fixed Baseline
            </p>
            <p className="text-2xl font-black">
              ₹{summary.baseline.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-muted-foreground">
              {items.length} recurring expenses
            </p>
          </div>
          <div className="border-2 border-black bg-green-50 p-3">
            <p className="text-xs font-bold uppercase text-green-800">
              Paid — {monthLabel}
            </p>
            <p className="text-2xl font-black text-green-800">
              ₹{summary.paidAmt.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-green-700">
              {summary.paidCount} of {items.length} paid
            </p>
          </div>
          <div className="border-2 border-black bg-orange-50 p-3">
            <p className="text-xs font-bold uppercase text-orange-800">
              Pending — {monthLabel}
            </p>
            <p className="text-2xl font-black text-orange-800">
              ₹{summary.pendingAmt.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-orange-700">
              {summary.pendingCount} pending this month
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-32 text-muted-foreground">
          Loading...
        </div>
      ) : items.length === 0 ? (
        <div className="border-2 border-black p-8 text-center text-muted-foreground font-bold">
          No fixed expenses yet. Add rent, hosting, subscriptions, etc. with
          their logos and monthly bills.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const id = String(item._id ?? item.id);
            const payment = getPayment(item, month);
            const isPaid = payment?.status === "paid";
            const paidHistoryCount = (item.payments || []).filter(
              (p: any) => p.status === "paid",
            ).length;
            const displayAmount = isPaid
              ? Number(payment?.amount ?? item.amount ?? 0)
              : Number(item.amount || 0);

            return (
              <div
                key={id}
                className="border-2 border-black bg-white p-4 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-[210px]">
                    <FixedExpenseLogo logo={item.logo} title={item.title} />
                    <div>
                      <div className="font-black text-base">{item.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {categoryLabel(item.category)}
                        {item.vendor ? ` · ${item.vendor}` : ""}
                        {item.paymentMethod
                          ? ` · ${paymentMethodLabel(item.paymentMethod)}`
                          : ""}
                      </div>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="font-black text-lg">
                      ₹{displayAmount.toLocaleString("en-IN")}
                    </div>
                    {isPaid &&
                      Number(payment?.amount ?? item.amount) !==
                        Number(item.amount) && (
                        <div className="text-[11px] text-muted-foreground">
                          Base: ₹{Number(item.amount || 0).toLocaleString("en-IN")}
                        </div>
                      )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isPaid ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold bg-green-50 text-green-800 border-green-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Paid — {monthLabel}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold bg-orange-50 text-orange-800 border-orange-300">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Pending — {monthLabel}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {isPaid ? (
                      <>
                        {payment?.invoiceUrl && (
                          <a
                            href={billHref(payment.invoiceUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1 text-[#024BAB]"
                              title="View invoice"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Invoice
                            </Button>
                          </a>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() =>
                            setPaymentModal({
                              item,
                              month,
                              payment,
                              allowMonthEdit: false,
                            })
                          }
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit Bill
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        className="gap-1"
                        onClick={() =>
                          setPaymentModal({
                            item,
                            month,
                            payment: null,
                            allowMonthEdit: false,
                          })
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Paid
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1"
                      onClick={() =>
                        setPaymentModal({
                          item,
                          month: currentMonth(),
                          payment: null,
                          allowMonthEdit: true,
                        })
                      }
                      title="Add previous monthly expense"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Add Month
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1"
                      onClick={() => setHistoryItemId(id)}
                    >
                      <History className="h-3.5 w-3.5" />
                      History ({paidHistoryCount})
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                      title="Edit fixed expense & logo"
                      onClick={() => setEditItem(item)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                          title="Delete fixed expense"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Delete Fixed Expense?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            This removes the recurring template &quot;
                            {item.title}&quot;. Past linked expense records will
                            remain.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                            onClick={() => handleDelete(item)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>

                {/* Inline Invoice & Transaction summary for selected month when paid */}
                {isPaid &&
                  (payment?.invoiceNumber ||
                    payment?.transactionId ||
                    payment?.paymentAccount ||
                    payment?.paidDate) && (
                    <div className="border-t border-dashed border-black/20 pt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
                      {payment?.invoiceNumber && (
                        <span>
                          <strong className="text-black">Invoice #:</strong>{" "}
                          {payment.invoiceNumber}
                        </span>
                      )}
                      {payment?.transactionId && (
                        <span>
                          <strong className="text-black">Txn ID:</strong>{" "}
                          <span className="font-mono">
                            {payment.transactionId}
                          </span>
                        </span>
                      )}
                      {(payment?.paymentMethod || payment?.paymentAccount) && (
                        <span>
                          <strong className="text-black">Via:</strong>{" "}
                          {[
                            paymentMethodLabel(payment.paymentMethod),
                            payment.paymentAccount,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      )}
                      {payment?.paidDate && (
                        <span>
                          <strong className="text-black">Paid:</strong>{" "}
                          {new Date(
                            String(payment.paidDate).slice(0, 10) + "T00:00:00",
                          ).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                  )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Fixed Expense Dialog */}
      <FixedExpenseFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onSaved={() => {
          load();
          onChanged?.();
        }}
      />

      {/* Edit Fixed Expense Dialog (with Logo upload) */}
      <FixedExpenseFormDialog
        editItem={editItem}
        open={Boolean(editItem)}
        onOpenChange={(v) => {
          if (!v) setEditItem(null);
        }}
        onSaved={() => {
          load();
          onChanged?.();
        }}
      />

      {/* Record / Edit Monthly Payment Dialog */}
      {paymentModal && (
        <RecordPaymentDialog
          fixedExpense={paymentModal.item}
          initialMonth={paymentModal.month}
          initialPayment={paymentModal.payment}
          allowMonthEdit={paymentModal.allowMonthEdit}
          open={Boolean(paymentModal)}
          onOpenChange={(v) => {
            if (!v) setPaymentModal(null);
          }}
          onSaved={(updated) => {
            replaceItem(updated);
          }}
        />
      )}

      {/* Monthly History Dialog */}
      {historyItem && (
        <HistoryDialog
          fixedExpense={historyItem}
          open={Boolean(historyItem)}
          onOpenChange={(v) => {
            if (!v) setHistoryItemId(null);
          }}
          onAddMonth={() => {
            setPaymentModal({
              item: historyItem,
              month: currentMonth(),
              payment: null,
              allowMonthEdit: true,
            });
          }}
          onEditPayment={(p) => {
            setPaymentModal({
              item: historyItem,
              month: p.month,
              payment: p,
              allowMonthEdit: false,
            });
          }}
          onDeletePayment={(m) => handleDeletePayment(historyItem, m)}
        />
      )}
    </div>
  );
}

export default FixedExpensesSection;
