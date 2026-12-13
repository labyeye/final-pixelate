"use client";

import { apiFetch } from "@/lib/api-fetch";
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { format } from "date-fns";
import {
  Loader2,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  History,
  Info,
  Receipt,
  Edit,
  Trash2,
  Download,
  ArrowDownUp,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { getStatusPresentation } from "@/lib/status-presentation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ProofReview } from "@/components/payments/proof-review";
import { pdf } from "@react-pdf/renderer";
import { PaymentReceiptPDFDocument } from "@/components/payments/payment-receipt-pdf";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function getFinancialYear(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const fyStart = month >= 4 ? year : year - 1;
  return `${String(fyStart).slice(2)}${String(fyStart + 1).slice(2)}`;
}

function getInvoiceTotal(invoice: any) {
  return Number(invoice.amount || 0) + Number(invoice.tax || 0);
}

function getInvoiceBalance(invoice: any) {
  return Math.max(0, getInvoiceTotal(invoice) - Number(invoice.paidAmount || 0));
}

interface FlatPayment {
  invoiceId: string;
  invoiceNo: string;
  projectTitle: string;
  clientName: string;
  clientPhone?: string;
  clientAddress?: string;
  paymentIndex: number;
  receiptNo: string;
  amount: number;
  date: string;
  mode: string;
  remarks?: string;
  invoiceTotal: number;
  balanceDue: number;
  invoiceStatus: string;
}

export default function PaymentsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const currentRole = String(user?.role ?? "");
  const isClient = currentRole === "client";
  const myClientId = (user as any)?.clientId ?? null;

  const [clients, setClients] = useState<any[]>([]);
  const [selectedClient, setSelectedClient] = useState<string>("all");
  const [selectedClientObj, setSelectedClientObj] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<any>(null);

  const [paymentAmount, setPaymentAmount] = useState<string>("");
  const [paymentClientId, setPaymentClientId] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [paymentMode, setPaymentMode] = useState<string>("Bank Transfer");
  const [paymentRemarks, setPaymentRemarks] = useState<string>("");
  const [activeInvoice, setActiveInvoice] = useState<any>(null);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);

  const [expandedInvoices, setExpandedInvoices] = useState<
    Record<string, boolean>
  >({});

  const [editingPayment, setEditingPayment] = useState<{
    invoice: any;
    index: number;
  } | null>(null);
  const [editAmount, setEditAmount] = useState<string>("");
  const [editDate, setEditDate] = useState<string>("");
  const [editMode, setEditMode] = useState<string>("");
  const [editRemarks, setEditRemarks] = useState<string>("");

  const [downloadingReceipt, setDownloadingReceipt] = useState<string | null>(
    null,
  );
  const [sendingWhatsApp, setSendingWhatsApp] = useState<string | null>(null);

  const toggleInvoiceExpand = (id: string) => {
    setExpandedInvoices((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const visibleInvoices = useMemo(() => {
    if (!selectedClient || selectedClient === "all") return invoices;
    return invoices.filter(
      (invoice) => String(invoice.clientId || "") === selectedClient,
    );
  }, [invoices, selectedClient]);

  const clientSummary = visibleInvoices.reduce(
    (acc, inv) => {
      const baseAmount = Number(inv.amount || 0);
      const taxAmount = Number(inv.tax || 0);
      const totalAmount = baseAmount + taxAmount;
      acc.billed += totalAmount;
      acc.received += Number(inv.paidAmount || 0);
      return acc;
    },
    { billed: 0, received: 0 },
  );
  const outstanding = visibleInvoices.reduce(
    (total, invoice) => total + getInvoiceBalance(invoice),
    0,
  );

  const allPayments = useMemo<FlatPayment[]>(() => {
    const fy = getFinancialYear();
    let globalIndex = 1;
    const payments: FlatPayment[] = [];

    visibleInvoices.forEach((inv) => {
      const baseAmount = Number(inv.amount || 0);
      const taxAmount = Number(inv.tax || 0);
      const total = baseAmount + taxAmount;
      const paid = Number(inv.paidAmount || 0);
      const balance = total - paid;
      const invoiceClient = clients.find(
        (client) => String(client._id || client.id) === String(inv.clientId || ""),
      );
      const paymentClient = selectedClientObj || invoiceClient;

      (inv.paymentHistory || []).forEach((h: any, idx: number) => {
        payments.push({
          invoiceId: String(inv._id || inv.id),
          invoiceNo: inv.invoiceNo || "—",
          projectTitle: inv.projectTitle || inv.title || "Untitled Project",
          clientName: inv.clientName || paymentClient?.name || "—",
          clientPhone: inv.clientPhone || paymentClient?.phone,
          clientAddress: inv.clientAddress
            ? [
                inv.clientAddress,
                inv.clientCity,
                inv.clientState,
                inv.clientPin,
              ]
                .filter(Boolean)
                .join(", ")
            : paymentClient
              ? [
                  paymentClient.address,
                  paymentClient.city,
                  paymentClient.state,
                  paymentClient.pin,
                ]
                  .filter(Boolean)
                  .join(", ")
              : undefined,
          paymentIndex: idx,
          receiptNo: `${settings?.receiptPrefix ?? "RCPT/"}${fy}/${String(globalIndex++).padStart(4, "0")}`,
          amount: Number(h.amount),
          date: h.date,
          mode: h.mode || "Bank Transfer",
          remarks: h.remarks,
          invoiceTotal: total,
          balanceDue: balance,
          invoiceStatus: (inv.status || "PENDING").toUpperCase(),
        });
      });
    });

    return payments.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }, [visibleInvoices, selectedClientObj, clients]);

  const now = new Date();
  const receivedThisMonth = allPayments.reduce((total, payment) => {
    const date = new Date(payment.date);
    return date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth()
      ? total + payment.amount
      : total;
  }, 0);

  const monthlyCollections = useMemo(() => {
    const currentDate = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const month = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - (5 - index),
        1,
      );
      const received = allPayments.reduce((total, payment) => {
        const date = new Date(payment.date);
        return date.getFullYear() === month.getFullYear() &&
          date.getMonth() === month.getMonth()
          ? total + payment.amount
          : total;
      }, 0);
      return { month: format(month, "MMM"), received };
    });
  }, [allPayments]);

  const paymentMethodsThisMonth = useMemo(() => {
    const currentDate = new Date();
    const totals = new Map<string, number>();
    allPayments.forEach((payment) => {
      const date = new Date(payment.date);
      if (date.getFullYear() !== currentDate.getFullYear() || date.getMonth() !== currentDate.getMonth()) return;
      totals.set(payment.mode, (totals.get(payment.mode) || 0) + payment.amount);
    });
    return Array.from(totals, ([name, value]) => ({ name, value }));
  }, [allPayments]);

  const paymentInvoiceOptions = useMemo(
    () =>
      invoices.filter(
        (invoice) =>
          String(invoice.clientId || "") === paymentClientId &&
          getInvoiceBalance(invoice) > 0,
      ),
    [invoices, paymentClientId],
  );

  useEffect(() => {
    if (!user) return;
    if (isClient) {
      if (myClientId) setSelectedClient(String(myClientId));
      return;
    }
    apiFetch("/api/clients")
      .then((res) => res.json())
      .then((data) => setClients(data))
      .catch(console.error);

    apiFetch("/api/settings")
      .then((res) => res.json())
      .then((data) => setSettings(data))
      .catch(console.error);
  }, [user, isClient, myClientId]);

  useEffect(() => {
    if (!user) return;
    const found = clients.find(
      (client) => String(client._id || client.id) === selectedClient,
    );
    setSelectedClientObj(found || null);
  }, [user, selectedClient, clients]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    apiFetch("/api/invoices", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const error = await res.json().catch(() => ({}));
          throw new Error(error.error || "Failed to load invoices");
        }
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error("Invoice response was invalid");
        setInvoices(data);
      })
      .catch((error) => {
        console.error("Failed to load payment invoices", error);
        toast({
          title: "Unable to load invoices",
          description: error.message || "Please try again.",
          variant: "destructive",
        });
      })
      .finally(() => setLoading(false));
  }, [user, toast]);

  const refreshInvoices = async () => {
    const response = await apiFetch("/api/invoices", { cache: "no-store" });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || "Failed to refresh invoices");
    }
    const data = await response.json();
    setInvoices(Array.isArray(data) ? data : []);
  };

  const handlePayClick = (invoice: any) => {
    setActiveInvoice(invoice);
    setPaymentClientId(String(invoice.clientId || ""));
    setPaymentAmount(getInvoiceBalance(invoice).toFixed(2));
    setPaymentDate(new Date().toISOString().split("T")[0]);
    setPaymentMode("Bank Transfer");
    setPaymentRemarks("");
    setPaymentDialogOpen(true);
  };

  const openReceiveDialog = () => {
    setActiveInvoice(null);
    setPaymentClientId(selectedClient === "all" ? "" : selectedClient);
    setPaymentAmount("");
    setPaymentDate(new Date().toISOString().split("T")[0]);
    setPaymentMode("Bank Transfer");
    setPaymentRemarks("");
    setPaymentDialogOpen(true);
  };

  const submitPayment = async () => {
    const amount = Number(paymentAmount);
    if (!activeInvoice || !Number.isFinite(amount) || amount <= 0) return;
    if (amount > getInvoiceBalance(activeInvoice)) {
      toast({
        title: "Amount exceeds balance",
        description: "Enter an amount no greater than the invoice balance.",
        variant: "destructive",
      });
      return;
    }
    setSavingPayment(true);
    try {
      const res = await apiFetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: String(activeInvoice._id || activeInvoice.id),
          amount,
          date: paymentDate,
          mode: paymentMode,
          remarks: paymentRemarks,
        }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Payment failed");
      }
      toast({
        title: "Payment Recorded",
        description: `Successfully recorded payment of ${formatCurrency(amount)} for invoice ${activeInvoice.invoiceNo}`,
      });
      setPaymentDialogOpen(false);
      setActiveInvoice(null);
      setPaymentAmount("");
      setPaymentRemarks("");
      try {
        await refreshInvoices();
      } catch (error: any) {
        console.error("Payment recorded but invoice refresh failed", error);
        toast({
          title: "Payment recorded",
          description: "The payment was saved, but the invoice list could not refresh.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error(error);
      toast({
        title: "Error",
        description:
          error.message || "Failed to record payment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingPayment(false);
    }
  };

  const handleEditPayment = (invoice: any, index: number) => {
    const payment = invoice.paymentHistory[index];
    setEditingPayment({ invoice, index });
    setEditAmount(payment.amount.toString());
    setEditDate(
      payment.date
        ? new Date(payment.date).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
    );
    setEditMode(payment.mode || "Bank Transfer");
    setEditRemarks(payment.remarks || "");
  };

  const submitEditPayment = async () => {
    if (!editingPayment || !editAmount) return;
    try {
      const res = await apiFetch(`/api/payments/${editingPayment.index}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: String(
            editingPayment.invoice._id || editingPayment.invoice.id,
          ),
          index: editingPayment.index,
          amount: Number(editAmount),
          date: editDate,
          mode: editMode,
          remarks: editRemarks,
        }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to update payment");
      }
      toast({
        title: "Payment Updated",
        description: "Payment details updated successfully",
      });
      await refreshInvoices();
      setEditingPayment(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update payment",
        variant: "destructive",
      });
    }
  };

  const handleDeletePayment = async (invoice: any, index: number) => {
    if (!window.confirm("Delete this payment entry? This cannot be undone."))
      return;
    try {
      const res = await apiFetch(
        `/api/payments/${index}?invoiceId=${String(invoice._id || invoice.id)}&index=${index}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to delete payment");
      }
      toast({
        title: "Payment Deleted",
        description: "Payment entry removed successfully",
      });
      await refreshInvoices();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete payment",
        variant: "destructive",
      });
    }
  };

  const handleDownloadReceipt = async (payment: FlatPayment) => {
    const key = `${payment.invoiceId}-${payment.paymentIndex}`;
    setDownloadingReceipt(key);
    try {
      const blob = await pdf(
        <PaymentReceiptPDFDocument
          data={{
            receiptNo: payment.receiptNo,
            clientName: payment.clientName,
            clientAddress: payment.clientAddress,
            clientPhone: payment.clientPhone,
            invoiceNo: payment.invoiceNo,
            projectTitle: payment.projectTitle,
            amount: payment.amount,
            paymentDate: payment.date,
            paymentMode: payment.mode,
            transactionRef: payment.remarks,
            invoiceTotal: payment.invoiceTotal,
            balanceDue: payment.balanceDue,
            invoiceStatus: payment.invoiceStatus,
          }}
        />,
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Receipt-${payment.invoiceNo}-${payment.clientName}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({
        title: "Receipt Downloaded",
        description: `Receipt for ${payment.invoiceNo} downloaded.`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Could not generate receipt",
        variant: "destructive",
      });
    } finally {
      setDownloadingReceipt(null);
    }
  };

  const handleWhatsAppReceipt = async (payment: FlatPayment) => {
    const phone = payment.clientPhone?.replace(/\D/g, "") || "";
    if (!phone) {
      toast({
        title: "No Phone Number",
        description: "This client has no phone number saved.",
        variant: "destructive",
      });
      return;
    }

    const key = `${payment.invoiceId}-${payment.paymentIndex}`;
    setSendingWhatsApp(key);

    try {
      const pdfBlob = await pdf(
        <PaymentReceiptPDFDocument
          data={{
            receiptNo: payment.receiptNo,
            clientName: payment.clientName,
            clientAddress: payment.clientAddress,
            clientPhone: payment.clientPhone,
            invoiceNo: payment.invoiceNo,
            projectTitle: payment.projectTitle,
            amount: payment.amount,
            paymentDate: payment.date,
            paymentMode: payment.mode,
            transactionRef: payment.remarks,
            invoiceTotal: payment.invoiceTotal,
            balanceDue: payment.balanceDue,
            invoiceStatus: payment.invoiceStatus,
          }}
        />,
      ).toBlob();
      const safeFilename = `Receipt-${payment.invoiceNo.replace(/[/\\]/g, "-")}-${payment.clientName.replace(/[^a-zA-Z0-9]/g, "-")}.pdf`;

      const formData = new FormData();
      formData.append(
        "file",
        new File([pdfBlob], safeFilename, { type: "application/pdf" }),
      );

      const uploadRes = await apiFetch("/api/upload-whatsapp-media", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) {
        throw new Error("Failed to upload receipt to WhatsApp");
      }

      const { mediaId } = await uploadRes.json();

      const digits = phone.length === 10 ? "91" + phone : phone;
      const amountFormatted = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
      }).format(payment.amount);

      const sendRes = await apiFetch("/api/send-payment-receipt-whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: digits,
          clientName: payment.clientName,
          receiptNo: payment.receiptNo,
          amount: amountFormatted,
          filename: safeFilename,
          mediaId,
          paymentDate: new Date(payment.date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          paymentMode: payment.mode,
          transactionRef: payment.remarks || "—",
        }),
      });

      const sendData = await sendRes.json().catch(() => ({}));

      if (!sendRes.ok && sendRes.status !== 207) {
        throw new Error(sendData.error || "WhatsApp delivery failed");
      }

      toast({
        title: "Receipt Sent via WhatsApp",
        description: `Payment receipt sent to ${payment.clientName} (${digits})`,
      });
    } catch (error: any) {
      toast({
        title: "WhatsApp Error",
        description: error.message || "Could not send receipt via WhatsApp",
        variant: "destructive",
      });
    } finally {
      setSendingWhatsApp(null);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);

  const canRecordPayments = currentRole === "admin" || currentRole === "finance";
  const paidInvoiceCount = visibleInvoices.filter(
    (invoice) => getInvoiceBalance(invoice) === 0,
  ).length;

  if (!["admin", "finance", "client"].includes(currentRole)) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
          <p className="text-muted-foreground">
            Only admins and finance users can manage received payments.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {!isClient && <ProofReview />}
      <div className="flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isClient ? "My Payments" : "Receive Payments"}
          </h1>
          <p className="text-muted-foreground font-medium">
            {isClient
              ? "Track your invoices and payment history"
              : "Manage incoming cash flow and reconcile client accounts"}
          </p>
        </div>
        {canRecordPayments && (
          <Button
            onClick={openReceiveDialog}
            className="border-2 border-black bg-black font-bold text-white hover:bg-neutral-800"
          >
            <Plus className="mr-2 h-4 w-4" />
            Receive Payment
          </Button>
        )}
      </div>

      {!isClient && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard icon={Receipt} label="Total Billed" value={formatCurrency(clientSummary.billed)} sub={`${visibleInvoices.length} invoices`} iconVariant="primary" />
          <StatCard icon={CheckCircle2} label="Received This Month" value={formatCurrency(receivedThisMonth)} sub="recorded this month" iconVariant="secondary" />
          <StatCard icon={AlertCircle} label="Outstanding" value={formatCurrency(outstanding)} sub="balance still due" iconVariant="primary" />
          <StatCard icon={DollarSign} label="Received to Date" value={formatCurrency(clientSummary.received)} sub={`${paidInvoiceCount} paid invoices`} iconVariant="secondary" />
        </div>
      )}

      {!isClient && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <CardHeader>
              <CardTitle className="text-base font-black">Collections</CardTitle>
              <CardDescription>Payments received over the last six months</CardDescription>
            </CardHeader>
            <CardContent>
              {allPayments.length === 0 ? (
                <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                  No payment history to chart yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={monthlyCollections} margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `₹${Number(value).toLocaleString("en-IN")}`}
                    />
                    <Tooltip formatter={(value: any) => formatCurrency(Number(value))} />
                    <Bar dataKey="received" name="Received" fill="#16a34a" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <CardHeader>
              <CardTitle className="text-base font-black">Payment Methods</CardTitle>
              <CardDescription>Received amounts by method this month</CardDescription>
            </CardHeader>
            <CardContent>
              {paymentMethodsThisMonth.length === 0 ? (
                <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                  No payments received this month.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={paymentMethodsThisMonth}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {paymentMethodsThisMonth.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={["#2563eb", "#16a34a", "#f97316", "#9333ea", "#64748b"][index % 5]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: any) => formatCurrency(Number(value))} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {}
        <div className="lg:col-span-1 space-y-6">
          {!isClient && (
            <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              <CardHeader className="bg-neutral-50 border-b-2 border-black">
                <CardTitle className="text-xs font-black tracking-wide text-neutral-500 flex items-center gap-2">
                  <Receipt className="w-4 h-4" /> Filter by Client
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <Select
                  value={selectedClient}
                  onValueChange={setSelectedClient}
                >
                  <SelectTrigger className="w-full border-2 border-black font-black h-12 bg-white">
                    <SelectValue placeholder="Select a client..." />
                  </SelectTrigger>
                  <SelectContent className="border-2 border-black font-bold">
                    <SelectItem value="all">All clients</SelectItem>
                    {clients.map((c) => (
                      <SelectItem key={String(c._id || c.id)} value={String(c._id || c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
          )}

          {selectedClient !== "all" && (
            <div className="space-y-4">
              <Card className="border-2 border-neutral-200 shadow-sm bg-neutral-50/50 overflow-hidden">
                <div className="p-4 space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-neutral-400 tracking-wide">
                      Total Billed
                    </p>
                    <p className="text-2xl font-black">
                      {formatCurrency(clientSummary.billed)}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-neutral-400 tracking-wide">
                      Total Received
                    </p>
                    <p className="text-2xl font-black text-green-600">
                      {formatCurrency(clientSummary.received)}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-neutral-300">
                    <p className="text-xs font-bold text-red-500 tracking-wide mb-1">
                      Total Outstanding
                    </p>
                    <p className="text-3xl font-black text-red-600 underline decoration-4 underline-offset-4">
                      {formatCurrency(outstanding)}
                    </p>
                  </div>
                  <div className="pt-1 border-t border-neutral-200">
                    <p className="text-xs font-bold text-neutral-400 tracking-wide mb-1">
                      Total Payments
                    </p>
                    <p className="text-xl font-black text-neutral-700">
                      {allPayments.length} transaction
                      {allPayments.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>

        {}
        <div className="lg:col-span-3 space-y-6">
          {!selectedClient ? (
            <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-neutral-300 rounded-xl bg-neutral-50/50 opacity-60">
              <Info className="w-12 h-12 text-neutral-400 mb-4" />
              <h3 className="text-lg font-black text-neutral-400">
                No client selected
              </h3>
              <p className="text-neutral-400 font-medium text-sm">
                Select a client account to view invoices and record payments
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {}
              <div className="bg-white border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
                  <div className="flex items-center justify-between p-4 border-b-2 border-black bg-green-50">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-600 rounded flex items-center justify-center">
                        <ArrowDownUp className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h2 className="font-black text-lg tracking-tight">
                          Recent Payments
                        </h2>
                        <p className="text-xs text-neutral-500 font-medium">
                          {allPayments.length} transactions • Download or send
                          receipt via WhatsApp
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b-2 border-black bg-neutral-50">
                          <th className="text-left px-4 py-3 text-xs font-bold tracking-wide text-neutral-500">
                            Date
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-bold tracking-wide text-neutral-500">
                            Receipt No.
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-bold tracking-wide text-neutral-500">
                            Client
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-bold tracking-wide text-neutral-500">
                            Invoice
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-bold tracking-wide text-neutral-500 hidden md:table-cell">
                            Project
                          </th>
                          <th className="text-left px-4 py-3 text-xs font-bold tracking-wide text-neutral-500">
                            Mode
                          </th>
                          <th className="text-right px-4 py-3 text-xs font-bold tracking-wide text-neutral-500">
                            Amount
                          </th>
                          <th className="min-w-[150px] text-center px-4 py-3 text-xs font-bold tracking-wide text-neutral-500">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {allPayments.length === 0 && (
                          <tr>
                            <td colSpan={8} className="px-4 py-10 text-center text-sm text-neutral-500">
                              No payments have been recorded for this selection yet.
                            </td>
                          </tr>
                        )}
                        {allPayments.map((payment, rowIdx) => {
                          const key = `${payment.invoiceId}-${payment.paymentIndex}`;
                          const isDownloading = downloadingReceipt === key;
                          const isSendingWA = sendingWhatsApp === key;

                          return (
                            <tr
                              key={key}
                              className={cn(
                                "border-b border-neutral-100 hover:bg-neutral-50 transition-colors",
                                rowIdx % 2 === 0
                                  ? "bg-white"
                                  : "bg-neutral-50/40",
                              )}
                            >
                              <td className="px-4 py-3">
                                <p className="font-bold text-sm text-neutral-800">
                                  {format(new Date(payment.date), "dd MMM yy")}
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <span className="font-black text-xs text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded">
                                  {payment.receiptNo}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <p className="max-w-[160px] truncate text-sm font-semibold">
                                  {payment.clientName}
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-black text-sm">
                                  {payment.invoiceNo}
                                </p>
                                <p className="text-xs text-neutral-400 font-medium">
                                  {getStatusPresentation(payment.invoiceStatus).label}
                                </p>
                              </td>
                              <td className="px-4 py-3 hidden md:table-cell">
                                <p className="text-sm font-bold text-neutral-700 truncate max-w-[140px]">
                                  {payment.projectTitle}
                                </p>
                                {payment.remarks && (
                                  <p className="text-[10px] text-neutral-400 italic truncate max-w-[140px]">
                                    {payment.remarks}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <span className="text-xs font-semibold bg-neutral-100 border border-neutral-200 px-2 py-0.5 rounded">
                                  {payment.mode}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <p className="font-black text-base text-green-700">
                                  {formatCurrency(payment.amount)}
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                                  <button
                                    onClick={() =>
                                      handleDownloadReceipt(payment)
                                    }
                                    disabled={isDownloading}
                                    aria-label={`Download receipt for ${payment.invoiceNo}`}
                                    title="Download Payment Receipt (PDF)"
                                    className="inline-flex h-9 items-center gap-2 rounded-md border border-black bg-black px-3 text-xs font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-neutral-800 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {isDownloading ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Download className="h-4 w-4" />
                                    )}
                                    <span>Receipt</span>
                                  </button>

                                  <button
                                    onClick={() =>
                                      handleWhatsAppReceipt(payment)
                                    }
                                    disabled={
                                      isSendingWA || !payment.clientPhone
                                    }
                                    title={
                                      !payment.clientPhone
                                        ? "No phone number for this client"
                                        : "Send receipt via WhatsApp"
                                    }
                                    aria-label={
                                      !payment.clientPhone
                                        ? `No phone number for ${payment.clientName}`
                                        : `Send receipt to ${payment.clientName} via WhatsApp`
                                    }
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#25D366] text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#1ebe5a] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    {isSendingWA ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <FontAwesomeIcon icon={faWhatsapp} className="text-lg" />
                                    )}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

              {}
              <div className="flex justify-between items-center bg-white p-5 border-2 border-black rounded-lg shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                <h2 className="text-2xl font-black flex items-center gap-3">
                  <Receipt className="w-6 h-6" /> Invoice Ledger
                </h2>
                <div className="text-xs font-semibold bg-neutral-100 px-3 py-1 rounded-full border border-neutral-200">
                  {visibleInvoices.length} Active Items
                </div>
              </div>

              {loading ? (
                <div className="flex justify-center p-12">
                  <Loader2 className="animate-spin w-10 h-10 text-neutral-400" />
                </div>
              ) : visibleInvoices.length === 0 ? (
                <div className="p-12 text-center border-2 border-dashed border-neutral-300 rounded-xl">
                  <p className="text-neutral-400 font-semibold">
                    No invoices found for this account
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleInvoices.map((inv) => {
                    const baseAmount = Number(inv.amount || 0);
                    const taxAmount = Number(inv.tax || 0);
                    const total = baseAmount + taxAmount;
                    const paid = Number(inv.paidAmount || 0);
                    const balance = total - paid;
                    const status = (inv.status || "PENDING").toUpperCase();
                    const isPaid = status === "PAID" || balance <= 0;
                    const isExpanded = expandedInvoices[inv._id || inv.id];

                    return (
                      <div
                        key={inv._id || inv.id}
                        className={cn(
                          "bg-white border-2 border-black rounded-xl transition-all overflow-hidden",
                          isPaid
                            ? "bg-neutral-50 border-neutral-300"
                            : "shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]",
                        )}
                      >
                        <div className="p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                          <div className="space-y-2 flex-grow">
                            <div className="flex items-center gap-3">
                              <span className="font-black text-xl tracking-tighter">
                                {inv.invoiceNo}
                              </span>
                              <span
                                className={cn(
                                  "px-2 py-0.5 rounded text-xs font-semibold tracking-wide border-2",
                                  isPaid
                                    ? "bg-green-50 text-green-700 border-green-700"
                                    : "bg-yellow-50 text-yellow-700 border-yellow-700",
                                )}
                              >
                                {getStatusPresentation(status).label}
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-neutral-600 tracking-tight">
                              {inv.projectTitle ||
                                inv.title ||
                                "Untitled Project"}
                            </p>
                            <div className="flex items-center gap-6 text-xs text-neutral-400 font-medium pt-1">
                              <span className="flex items-center gap-1.5">
                                <History className="w-3 h-3" /> Issued:{" "}
                                {format(new Date(inv.createdAt), "dd MMM yy")}
                              </span>
                              {inv.dueDate && (
                                <span
                                  className={cn(
                                    "flex items-center gap-1.5",
                                    new Date(inv.dueDate) < new Date() &&
                                      !isPaid
                                      ? "text-red-500"
                                      : "",
                                  )}
                                >
                                  <AlertCircle className="w-3 h-3" /> Due:{" "}
                                  {format(new Date(inv.dueDate), "dd MMM yy")}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-10 md:text-right w-full md:w-auto">
                            <div className="space-y-1">
                              <p className="text-xs font-bold text-neutral-400 tracking-wide">
                                Outstanding
                              </p>
                              <p
                                className={cn(
                                  "text-2xl font-black",
                                  balance > 0
                                    ? "text-red-600"
                                    : "text-green-600",
                                )}
                              >
                                {formatCurrency(balance)}
                              </p>
                              <p className="text-[10px] font-bold text-neutral-400 italic">
                                Total: {formatCurrency(total)}
                              </p>
                            </div>
                            <div className="flex flex-col gap-2 min-w-[120px]">
                              {!isPaid && !isClient && (
                                <Button
                                  size="sm"
                                  className="bg-black hover:bg-neutral-800 text-white font-bold text-xs h-10 border-2 border-black"
                                  onClick={() => handlePayClick(inv)}
                                >
                                  Record Pay
                                </Button>
                              )}
                              <button
                                onClick={() =>
                                  toggleInvoiceExpand(inv._id || inv.id)
                                }
                                className="text-xs font-semibold tracking-wide text-neutral-500 hover:text-black flex items-center justify-center gap-1"
                              >
                                {isExpanded ? (
                                  <>
                                    <ChevronUp className="w-3 h-3" /> Less
                                    Detail
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="w-3 h-3" /> Full
                                    Detail
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="border-t-2 border-black bg-neutral-50/80 p-6 animate-in slide-in-from-top-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                              <div className="space-y-4">
                                <h4 className="text-xs font-bold tracking-wide text-neutral-500 border-b-2 border-neutral-200 pb-2">
                                  Business Details
                                </h4>
                                <div className="space-y-3 text-sm">
                                  <div className="grid grid-cols-3">
                                    <span className="font-semibold text-neutral-400 text-xs">
                                      Client
                                    </span>
                                    <span className="col-span-2 font-bold">
                                      {inv.clientName}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-3">
                                    <span className="font-semibold text-neutral-400 text-xs">
                                      Project
                                    </span>
                                    <span className="col-span-2 font-bold">
                                      {inv.projectTitle || "-"}
                                    </span>
                                  </div>
                                  {inv.description && (
                                    <div className="pt-2 italic text-neutral-500 text-xs border-t border-dashed border-neutral-300">
                                      "{inv.description}"
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="space-y-4">
                                <h4 className="text-xs font-bold tracking-wide text-neutral-500 border-b-2 border-neutral-200 pb-2 flex items-center justify-between">
                                  <span>Payment History</span>
                                  <History className="w-3 h-3" />
                                </h4>
                                <div className="space-y-3">
                                  {inv.paymentHistory &&
                                  inv.paymentHistory.length > 0 ? (
                                    inv.paymentHistory.map(
                                      (h: any, idx: number) => (
                                        <div
                                          key={idx}
                                          className="flex justify-between items-center p-3 bg-white border-2 border-neutral-200 rounded-lg shadow-sm hover:border-neutral-300 transition-colors"
                                        >
                                          <div className="space-y-0.5 flex-1">
                                            <div className="flex items-center gap-2">
                                              <p className="font-black text-sm text-green-700">
                                                {formatCurrency(h.amount)}
                                              </p>
                                              <span className="text-xs font-semibold py-0.5 px-1.5 bg-neutral-100 text-neutral-600 rounded">
                                                {h.mode}
                                              </span>
                                            </div>
                                            <p className="text-xs text-neutral-400 font-medium">
                                              {format(
                                                new Date(h.date),
                                                "dd MMM yyyy",
                                              )}
                                            </p>
                                            {h.remarks && (
                                              <p className="text-[10px] font-medium text-neutral-400 italic">
                                                {h.remarks}
                                              </p>
                                            )}
                                          </div>
                                          <div className="flex items-center gap-1 ml-2">
                                            {!isClient && (
                                              <>
                                                <button
                                                  onClick={() =>
                                                    handleEditPayment(inv, idx)
                                                  }
                                                  className="p-1.5 hover:bg-blue-50 rounded border border-transparent hover:border-blue-200 transition-colors"
                                                  title="Edit payment"
                                                >
                                                  <Edit className="w-3.5 h-3.5 text-blue-600" />
                                                </button>
                                                <button
                                                  onClick={() =>
                                                    handleDeletePayment(
                                                      inv,
                                                      idx,
                                                    )
                                                  }
                                                  className="p-1.5 hover:bg-red-50 rounded border border-transparent hover:border-red-200 transition-colors"
                                                  title="Delete payment"
                                                >
                                                  <Trash2 className="w-3.5 h-3.5 text-red-600" />
                                                </button>
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      ),
                                    )
                                  ) : (
                                    <div className="py-6 text-center border-2 border-dashed border-neutral-200 rounded-lg bg-white/50">
                                      <p className="text-xs text-neutral-400 font-medium">
                                        No payments detected
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Dialog
        open={paymentDialogOpen}
        onOpenChange={(open) => {
          setPaymentDialogOpen(open);
          if (!open) {
            setActiveInvoice(null);
            setPaymentAmount("");
          }
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto border-2 border-black">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">Receive Payment</DialogTitle>
            <DialogDescription>
              Record a received amount against an outstanding invoice.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              void submitPayment();
            }}
          >
            {!isClient && (
              <div className="space-y-2">
                <Label htmlFor="payment-client">Client</Label>
                <Select
                  value={paymentClientId}
                  onValueChange={(clientId) => {
                    setPaymentClientId(clientId);
                    setActiveInvoice(null);
                    setPaymentAmount("");
                  }}
                >
                  <SelectTrigger id="payment-client">
                    <SelectValue placeholder="Select a client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem
                        key={String(client._id || client.id)}
                        value={String(client._id || client.id)}
                      >
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="payment-invoice">Invoice</Label>
              <Select
                value={activeInvoice ? String(activeInvoice._id || activeInvoice.id) : ""}
                onValueChange={(invoiceId) => {
                  const invoice = paymentInvoiceOptions.find(
                    (item) => String(item._id || item.id) === invoiceId,
                  );
                  setActiveInvoice(invoice || null);
                  setPaymentAmount(invoice ? getInvoiceBalance(invoice).toFixed(2) : "");
                }}
                disabled={!paymentClientId}
              >
                <SelectTrigger id="payment-invoice">
                  <SelectValue placeholder={paymentClientId ? "Select an outstanding invoice" : "Select a client first"} />
                </SelectTrigger>
                <SelectContent>
                  {paymentInvoiceOptions.map((invoice) => (
                    <SelectItem
                      key={String(invoice._id || invoice.id)}
                      value={String(invoice._id || invoice.id)}
                    >
                      {invoice.invoiceNo || "Invoice"} — {invoice.projectTitle || invoice.title || "Project"} ({formatCurrency(getInvoiceBalance(invoice))} due)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {paymentClientId && paymentInvoiceOptions.length === 0 && (
                <p className="text-xs text-muted-foreground">This client has no outstanding invoices.</p>
              )}
            </div>

            {activeInvoice && (
              <>
                <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/40 p-4 text-sm">
                  <span className="text-muted-foreground">Invoice total</span>
                  <span className="text-right font-semibold">{formatCurrency(getInvoiceTotal(activeInvoice))}</span>
                  <span className="text-muted-foreground">Received so far</span>
                  <span className="text-right font-semibold">{formatCurrency(Number(activeInvoice.paidAmount || 0))}</span>
                  <span className="border-t pt-2 font-semibold">Balance left</span>
                  <span className="border-t pt-2 text-right font-bold text-red-600">{formatCurrency(getInvoiceBalance(activeInvoice))}</span>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="payment-amount">Amount received (INR)</Label>
                  <Input
                    id="payment-amount"
                    type="number"
                    min="0.01"
                    max={getInvoiceBalance(activeInvoice)}
                    step="0.01"
                    required
                    className="h-12 border-2 border-black text-lg font-bold"
                    value={paymentAmount}
                    onChange={(event) => setPaymentAmount(event.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="payment-date">Received date</Label>
                    <Input
                      id="payment-date"
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(event) => setPaymentDate(event.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Payment method</Label>
                    <Select value={paymentMode} onValueChange={setPaymentMode}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Bank Transfer">Bank transfer</SelectItem>
                        <SelectItem value="UPI">UPI</SelectItem>
                        <SelectItem value="Cheque">Cheque</SelectItem>
                        <SelectItem value="Cash">Cash</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="payment-reference">Reference / remarks</Label>
                  <Input
                    id="payment-reference"
                    placeholder="Transaction ID or note"
                    value={paymentRemarks}
                    onChange={(event) => setPaymentRemarks(event.target.value)}
                  />
                </div>
              </>
            )}

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setPaymentDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!activeInvoice || !paymentAmount || savingPayment}
                className="bg-black font-bold text-white hover:bg-neutral-800"
              >
                {savingPayment && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Receive Payment
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {}
      {editingPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="max-w-md w-full border-4 border-black shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] bg-white animate-in zoom-in-95 duration-300">
            <CardHeader className="bg-blue-50 border-b-2 border-black pb-4 relative">
              <CardTitle className="text-2xl font-black tracking-tight">
                Edit Payment
              </CardTitle>
              <CardDescription className="font-bold text-black opacity-60">
                Updating payment for Invoice #{" "}
                {editingPayment.invoice.invoiceNo}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 pt-6 pb-8 px-8">
              <div className="space-y-2">
                <Label className="font-bold text-xs tracking-wide text-neutral-500">
                  Amount Received
                </Label>
                <Input
                  type="number"
                  placeholder="0.00"
                  className="border-2 border-black font-black text-2xl h-16 text-center"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-bold text-xs tracking-wide text-neutral-500">
                    Payment Date
                  </Label>
                  <Input
                    type="date"
                    className="border-2 border-black font-bold h-12"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold text-xs tracking-wide text-neutral-500">
                    Payment Mode
                  </Label>
                  <Select value={editMode} onValueChange={setEditMode}>
                    <SelectTrigger className="border-2 border-black font-bold h-12 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-2 border-black font-bold">
                      <SelectItem value="Bank Transfer">NEFT/IMPS</SelectItem>
                      <SelectItem value="UPI">UPI / QR</SelectItem>
                      <SelectItem value="Cheque">Cheque</SelectItem>
                      <SelectItem value="Cash">Cash</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="font-bold text-xs tracking-wide text-neutral-500">
                  Transaction Ref / Remarks
                </Label>
                <Input
                  placeholder="e.g. TXN-9876543210"
                  className="border-2 border-black font-bold h-12"
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                />
              </div>

              <div className="pt-4 flex flex-col gap-3">
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white h-14 font-bold text-lg transition-all hover:scale-[1.02] active:scale-95"
                  onClick={submitEditPayment}
                >
                  <CheckCircle2 className="mr-2 h-6 w-6" />
                  Update Payment
                </Button>
                <button
                  className="w-full font-semibold text-xs tracking-wide text-neutral-400 hover:text-black transition-colors py-2"
                  onClick={() => setEditingPayment(null)}
                >
                  Cancel
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
