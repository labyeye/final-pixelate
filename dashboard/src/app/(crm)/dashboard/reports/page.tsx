"use client";

import { DashboardSkeleton } from "@/components/ui/skeletons";
import { ClientAvatar } from "@/components/ui/client-avatar";
import { apiFetch } from "@/lib/api-fetch";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { format } from "date-fns";
import { Loader2, Download, Printer, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { formatCurrencyWeb } from "@/lib/currency";
import { getStatusPresentation } from "@/lib/status-presentation";
import html2canvas from "html2canvas";
import { PDFDocument } from "pdf-lib";
import logo from "@/assets/images/logo-transparent.png";
import { showResult } from "@/lib/action-flow";

type ReportType =
  | "income"
  | "expense"
  | "staff"
  | "client"
  | "task"
  | "dues"
  | "project";

const REPORT_LABELS: Record<ReportType, string> = {
  income: "Income Statement",
  expense: "Expense Report",
  client: "Client Report",
  dues: "Dues Report",
  staff: "Staff Report",
  task: "Task Report",
  project: "Project Report",
};

const DEFAULT_AGENCY = {
  name: "Pixelate Nest",
  legalName: "Kalahanu Tech Studios LLP",
  address: "Kala Bhawan, Akharaghat Road, Muzaffarpur, Bihar - 842001",
  email: "support@pixelatenest.com",
  phone: "+91 84069 12345",
  website: "www.pixelatenest.com",
  gstin: "10ABFFK0650E1Z2",
};

function parseLocalDateInput(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

function formatSentenceLabel(value?: string | null): string {
  if (!value) return "—";
  const cleaned = String(value).replace(/[_-]+/g, " ").trim();
  if (!cleaned) return "—";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function StatusPill({ status }: { status?: string | null }) {
  const pres = getStatusPresentation(status);
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full border",
        pres.className,
      )}
    >
      {pres.label}
    </span>
  );
}

function SummaryBox({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: string | number;
  valueClassName?: string;
}) {
  return (
    <div className="border-2 border-black bg-neutral-50/70 rounded-lg p-3.5">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className={cn("text-xl font-bold mt-1 tabular-nums", valueClassName)}>
        {value}
      </p>
    </div>
  );
}

export default function ReportsPage() {
  const { user } = useAuth();
  const isClient = user?.role === "client";
  const myClientId = (user as any)?.clientId ?? null;

  const [reportType, setReportType] = useState<ReportType>("income");
  const [date, setDate] = useState<{ from: Date; to: Date }>({
    from: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    to: new Date(),
  });
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clients, setClients] = useState<any[]>([]);
  const [clientId, setClientId] = useState<string>("all");
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [staffMemberId, setStaffMemberId] = useState<string>("all");
  const [agency, setAgency] = useState(DEFAULT_AGENCY);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isClient && myClientId) {
      setReportType("client");
      setClientId(String(myClientId));
    }
  }, [isClient, myClientId]);

  useEffect(() => {
    apiFetch("/api/clients")
      .then((res) => res.json())
      .then((data) => setClients(Array.isArray(data) ? data : []))
      .catch(console.error);
  }, []);

  useEffect(() => {
    apiFetch("/api/team-members")
      .then((res) => res.json())
      .then((data) => setTeamMembers(Array.isArray(data) ? data : []))
      .catch(console.error);
  }, []);

  useEffect(() => {
    apiFetch("/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || typeof data !== "object") return;
        const cleanWebsite =
          typeof data.website === "string" && data.website.trim()
            ? data.website.replace(/^https?:\/\//i, "").replace(/\/$/, "")
            : DEFAULT_AGENCY.website;
        const hasRealAddress =
          typeof data.address === "string" &&
          data.address.trim() &&
          data.address.trim() !== "Bihar, India" &&
          !data.address.includes("Creative Avenue");
        const hasRealPhone =
          typeof data.phone === "string" &&
          data.phone.trim() &&
          !data.phone.includes("XXXX") &&
          !data.phone.includes("98765 43210");
        const hasRealEmail =
          typeof data.email === "string" &&
          data.email.trim() &&
          !data.email.includes("kalahanu.com");

        setAgency({
          name:
            typeof data.name === "string" && data.name.trim()
              ? data.name.trim()
              : DEFAULT_AGENCY.name,
          legalName: DEFAULT_AGENCY.legalName,
          address: hasRealAddress ? data.address.trim() : DEFAULT_AGENCY.address,
          email: hasRealEmail ? data.email.trim() : DEFAULT_AGENCY.email,
          phone: hasRealPhone ? data.phone.trim() : DEFAULT_AGENCY.phone,
          website: cleanWebsite,
          gstin:
            typeof data.gstin === "string" && data.gstin.trim()
              ? data.gstin.trim()
              : DEFAULT_AGENCY.gstin,
        });
      })
      .catch(() => {});
  }, []);

  const formatMoney = (amount: number) =>
    formatCurrencyWeb(Number(amount || 0), "accounting");

  const fetchReport = async () => {
    if (!date?.from || !date?.to) return;
    setLoading(true);
    setError(null);
    try {
      const fromDate = new Date(date.from);
      fromDate.setHours(0, 0, 0, 0);
      const toDate = new Date(date.to);
      toDate.setHours(23, 59, 59, 999);

      const query = new URLSearchParams({
        type: reportType,
        from: fromDate.toISOString(),
        to: toDate.toISOString(),
        clientId,
        staffMemberId,
      });
      const res = await apiFetch(`/api/reports?${query}`);
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.error || "Failed to fetch report");
      }
      const data = await res.json();
      setReportData(data);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to generate report. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!reportRef.current) return;
    setDownloadingPdf(true);
    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        allowTaint: true,
      });

      const pdfDoc = await PDFDocument.create();
      const pageWidth = 595.28; // A4 pt
      const pageHeight = 841.89;
      const margin = 24;
      const usableWidth = pageWidth - margin * 2;
      const usableHeight = pageHeight - margin * 2;

      const pxPerPt = canvas.width / usableWidth;
      const sliceHeightPx = Math.floor(usableHeight * pxPerPt);

      let offsetY = 0;
      while (offsetY < canvas.height) {
        const currentSliceHeight = Math.min(
          sliceHeightPx,
          canvas.height - offsetY,
        );
        const sliceCanvas = document.createElement("canvas");
        sliceCanvas.width = canvas.width;
        sliceCanvas.height = currentSliceHeight;
        const ctx = sliceCanvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
          ctx.drawImage(
            canvas,
            0,
            offsetY,
            canvas.width,
            currentSliceHeight,
            0,
            0,
            canvas.width,
            currentSliceHeight,
          );
        }

        const pngDataUrl = sliceCanvas.toDataURL("image/png");
        const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
        const pngImage = await pdfDoc.embedPng(pngBytes);
        const drawHeight = currentSliceHeight / pxPerPt;

        const page = pdfDoc.addPage([pageWidth, pageHeight]);
        page.drawImage(pngImage, {
          x: margin,
          y: pageHeight - margin - drawHeight,
          width: usableWidth,
          height: drawHeight,
        });

        offsetY += currentSliceHeight;
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], {
        type: "application/pdf",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `report-${reportType}-${format(new Date(), "yyyy-MM-dd")}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to generate PDF:", err);
      showResult(false, "Failed to generate PDF. Please try again.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (user && user.role !== "admin" && user.role !== "client") {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
          <p className="text-muted-foreground">Only admins can view reports.</p>
        </div>
      </div>
    );
  }

  const selectedClientName =
    clientId !== "all"
      ? clients.find((c) => String(c._id || c.id) === clientId)?.name
      : null;
  const selectedStaffName =
    staffMemberId !== "all"
      ? teamMembers.find((m) => String(m._id || m.id) === staffMemberId)?.name
      : null;

  const duesTotals =
    reportType === "dues" && Array.isArray(reportData?.details)
      ? reportData.details.reduce(
          (acc: any, row: any) => {
            acc.totalBilled += Number(row.totalBilled || 0);
            acc.received += Number(row.received || 0);
            acc.pending += Number(row.pending || 0);
            return acc;
          },
          { totalBilled: 0, received: 0, pending: 0 },
        )
      : null;

  const allClientsTotals =
    reportType === "client" &&
    !reportData?.isSingleClient &&
    Array.isArray(reportData?.details)
      ? reportData.details.reduce(
          (acc: any, row: any) => {
            acc.totalBilled += Number(row.totalBilled || 0);
            acc.received += Number(row.received || 0);
            acc.pending += Number(row.pending || 0);
            return acc;
          },
          { totalBilled: 0, received: 0, pending: 0 },
        )
      : null;

  const logoSrc = typeof logo === "string" ? logo : (logo as any).src;

  return (
    <div className="space-y-6 container mx-auto print:p-0 print:max-w-none">
      <div className="print:hidden">
        <PageHeader
          title="Reports"
          description={
            isClient
              ? "View your account statement and payment history."
              : "Generate financial and operational reports."
          }
          actions={
            <>
              <Button variant="outline" onClick={handlePrint} disabled={!reportData}>
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
              <Button
                onClick={handleDownloadPDF}
                disabled={!reportData || downloadingPdf}
              >
                {downloadingPdf ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 mr-2" />
                )}
                {downloadingPdf ? "Generating..." : "Download PDF"}
              </Button>
            </>
          }
        />
      </div>

      <Card className="print:hidden border-2 border-black">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            {!isClient ? (
              <div className="space-y-2 flex-1 w-full">
                <label className="text-sm font-medium">Report Type</label>
                <Select
                  value={reportType}
                  onValueChange={(v) => {
                    setReportType(v as ReportType);
                    setReportData(null);
                    setError(null);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select report type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Income Statement</SelectItem>
                    <SelectItem value="expense">Expense Statement</SelectItem>
                    <SelectItem value="client">Client Report</SelectItem>
                    <SelectItem value="dues">Dues Report</SelectItem>
                    <SelectItem value="staff">Staff Report</SelectItem>
                    <SelectItem value="task">Task Report</SelectItem>
                    <SelectItem value="project">Project Report</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-2 flex-1 w-full">
                <label className="text-sm font-medium">Report Type</label>
                <div className="flex h-10 w-full items-center rounded-md border border-input bg-muted px-3 py-2 text-sm font-medium">
                  My Account Statement
                </div>
              </div>
            )}

            {reportType === "client" && !isClient && (
              <div className="space-y-2 flex-1 w-full">
                <label className="text-sm font-medium">Client (Optional)</label>
                <Select value={clientId} onValueChange={setClientId}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Clients" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Clients</SelectItem>
                    {clients.map((c) => (
                      <SelectItem
                        key={c._id || c.id}
                        value={String(c._id || c.id)}
                      >
                        <ClientAvatar src={((c) as any).logo} name={c.name} />{c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {reportType === "staff" && !isClient && (
              <div className="space-y-2 flex-1 w-full">
                <label className="text-sm font-medium">Staff Member</label>
                <Select value={staffMemberId} onValueChange={setStaffMemberId}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Staff" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Staff</SelectItem>
                    {teamMembers.map((m) => (
                      <SelectItem
                        key={m._id || m.id}
                        value={String(m._id || m.id)}
                      >
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2 flex-1 w-full">
              <label className="text-sm font-medium">Date Range</label>
              <div className="flex gap-2">
                <div className="grid gap-1 flex-1">
                  <span className="text-xs text-muted-foreground">From</span>
                  <input
                    type="date"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={date?.from ? format(date.from, "yyyy-MM-dd") : ""}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setDate((prev) => ({
                        ...prev,
                        from: parseLocalDateInput(e.target.value),
                      }));
                    }}
                  />
                </div>
                <div className="grid gap-1 flex-1">
                  <span className="text-xs text-muted-foreground">To</span>
                  <input
                    type="date"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={date?.to ? format(date.to, "yyyy-MM-dd") : ""}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setDate((prev) => ({
                        ...prev,
                        to: parseLocalDateInput(e.target.value),
                      }));
                    }}
                  />
                </div>
              </div>
            </div>

            <Button onClick={fetchReport} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                "Generate Report"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Card className="border-2 border-black bg-red-50">
          <CardContent className="flex items-center justify-between gap-4 p-4">
            <p className="text-sm text-red-700">{error}</p>
            <Button variant="outline" size="sm" onClick={fetchReport}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && !reportData && <DashboardSkeleton charts={false} />}

      {!reportData && !loading && !error && (
        <Card className="border-2 border-black print:hidden">
          <CardContent className="py-12 text-center space-y-2">
            <FileText className="w-8 h-8 mx-auto text-muted-foreground" />
            <p className="text-base font-semibold">No report generated yet</p>
            <p className="text-sm text-muted-foreground">
              Choose a report type and date range above, then click Generate Report.
            </p>
          </CardContent>
        </Card>
      )}

      {reportData && (
        <Card
          ref={reportRef}
          className="no-nb mt-6 border-2 border-black rounded-lg bg-white shadow-[4px_4px_0px_#0a0a0a] print:shadow-none print:border print:border-neutral-300"
        >
          <CardHeader className="p-6 pb-4 space-y-5">
            {/* Brand & Report Metadata Header */}
            <div className="flex flex-col md:flex-row justify-between items-start gap-6 border-b-2 border-dashed border-black pb-5">
              <div className="flex items-start gap-3.5">
                <img
                  src={logoSrc}
                  alt={agency.name}
                  className="w-12 h-12 object-contain shrink-0 mt-0.5"
                />
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[#044bab]">
                    {agency.name}
                  </h2>
                  <p className="text-sm font-medium text-neutral-800">
                    {agency.legalName}
                  </p>
                  <div className="mt-1.5 text-xs text-neutral-600 space-y-0.5">
                    <p>{agency.address}</p>
                    <p>
                      {agency.email} · {agency.phone} · {agency.website}
                    </p>
                    <p>GSTIN: {agency.gstin}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-start md:items-end text-left md:text-right gap-1.5">
                <span className="inline-block px-3.5 py-1 rounded-full bg-black text-white text-sm font-semibold">
                  {REPORT_LABELS[reportType]}
                </span>
                {selectedClientName && (
                  <p className="text-xs font-medium text-neutral-700">
                    Client: <span className="font-semibold">{selectedClientName}</span>
                  </p>
                )}
                {selectedStaffName && (
                  <p className="text-xs font-medium text-neutral-700">
                    Staff: <span className="font-semibold">{selectedStaffName}</span>
                  </p>
                )}
                <div className="text-xs border border-black px-3 py-1 rounded-md bg-neutral-50 tabular-nums">
                  <span className="text-neutral-500 mr-1.5">Period:</span>
                  {format(new Date(reportData.period.from), "dd MMM yyyy")} –{" "}
                  {format(new Date(reportData.period.to), "dd MMM yyyy")}
                </div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Generated on: {format(new Date(), "dd MMM yyyy, h:mm a")}
                </p>
              </div>
            </div>

            {/* Top Summary Strip */}
            {reportType === "income" && reportData.summary && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <SummaryBox
                  label="Total Revenue"
                  value={formatMoney(reportData.summary.totalRevenue)}
                  valueClassName="text-green-700"
                />
                <SummaryBox
                  label="Total Expenses"
                  value={formatMoney(reportData.summary.totalExpenses)}
                  valueClassName="text-red-600"
                />
                <SummaryBox
                  label="Net Income"
                  value={formatMoney(reportData.summary.netIncome)}
                  valueClassName={
                    reportData.summary.netIncome >= 0
                      ? "text-green-700"
                      : "text-red-600"
                  }
                />
              </div>
            )}

            {reportType === "expense" && reportData.summary && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <SummaryBox
                  label="Total Expenses"
                  value={formatMoney(reportData.summary.totalExpenses)}
                  valueClassName="text-red-600"
                />
                <SummaryBox
                  label="Expense Entries"
                  value={reportData.details?.length ?? 0}
                />
              </div>
            )}

            {reportType === "client" &&
              reportData.isSingleClient &&
              reportData.summary && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <SummaryBox
                    label="Invoices"
                    value={reportData.summary.invoiceCount ?? 0}
                  />
                  <SummaryBox
                    label="Total Billed"
                    value={formatMoney(reportData.summary.totalBilled)}
                  />
                  <SummaryBox
                    label="Received"
                    value={formatMoney(reportData.summary.received)}
                    valueClassName="text-green-700"
                  />
                  <SummaryBox
                    label="Pending"
                    value={formatMoney(reportData.summary.pending)}
                    valueClassName="text-red-600"
                  />
                </div>
              )}

            {reportType === "client" &&
              !reportData.isSingleClient &&
              allClientsTotals && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <SummaryBox
                    label="Total Billed"
                    value={formatMoney(allClientsTotals.totalBilled)}
                  />
                  <SummaryBox
                    label="Received"
                    value={formatMoney(allClientsTotals.received)}
                    valueClassName="text-green-700"
                  />
                  <SummaryBox
                    label="Pending"
                    value={formatMoney(allClientsTotals.pending)}
                    valueClassName="text-red-600"
                  />
                </div>
              )}

            {reportType === "dues" && duesTotals && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <SummaryBox
                  label="Total Billed"
                  value={formatMoney(duesTotals.totalBilled)}
                />
                <SummaryBox
                  label="Received"
                  value={formatMoney(duesTotals.received)}
                  valueClassName="text-green-700"
                />
                <SummaryBox
                  label="Pending Dues"
                  value={formatMoney(duesTotals.pending)}
                  valueClassName="text-red-600"
                />
              </div>
            )}

            {reportType === "staff" &&
              reportData.isSingleStaff &&
              reportData.summary && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <SummaryBox
                    label="Total Tasks"
                    value={reportData.summary.total}
                  />
                  <SummaryBox
                    label="Completed"
                    value={reportData.summary.completed}
                    valueClassName="text-green-700"
                  />
                  <SummaryBox
                    label="Pending"
                    value={reportData.summary.pending}
                    valueClassName="text-amber-700"
                  />
                </div>
              )}

            {reportType === "task" && reportData.summary && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <SummaryBox
                  label="Total Tasks"
                  value={reportData.summary.totalTasks}
                />
                {Array.isArray(reportData.summary.byStatus) &&
                  reportData.summary.byStatus.length > 0 && (
                    <div className="border-2 border-black bg-neutral-50/70 rounded-lg p-3.5 flex flex-wrap items-center gap-2">
                      {reportData.summary.byStatus.map((s: any) => (
                        <span
                          key={s.status}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-full border border-neutral-300 bg-white"
                        >
                          <span>{getStatusPresentation(s.status).label}:</span>
                          <span className="font-bold tabular-nums">{s.count}</span>
                        </span>
                      ))}
                    </div>
                  )}
              </div>
            )}

            {reportType === "project" && reportData.summary && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <SummaryBox
                    label="Total Projects"
                    value={reportData.summary.totalProjects}
                  />
                  <SummaryBox
                    label="Avg Progress"
                    value={`${reportData.summary.avgProgress}%`}
                    valueClassName="text-[#044bab]"
                  />
                  <SummaryBox
                    label="Total Value"
                    value={formatMoney(reportData.summary.totalAmount)}
                    valueClassName="text-green-700"
                  />
                  <SummaryBox
                    label="Completed Value"
                    value={formatMoney(reportData.summary.completedAmount)}
                    valueClassName="text-green-600"
                  />
                </div>
                {Array.isArray(reportData.summary.byStatus) &&
                  reportData.summary.byStatus.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {reportData.summary.byStatus.map((s: any) => {
                        const pres = getStatusPresentation(s.status);
                        return (
                          <span
                            key={s.status}
                            className={cn(
                              "inline-flex items-center gap-1.5 px-3 py-1 border text-xs rounded-full",
                              pres.className,
                            )}
                          >
                            <span>{pres.label}</span>
                            <span className="font-bold tabular-nums">
                              {s.count}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}
              </div>
            )}
          </CardHeader>

          <CardContent className="p-6 pt-2 text-sm overflow-x-auto space-y-8">
            {(reportType === "income" || reportType === "expense") && (
              <Table>
                <TableHeader>
                  <TableRow className="border-b-2 border-black bg-neutral-100/80">
                    <TableHead className="w-[110px] text-black">Date</TableHead>
                    <TableHead className="text-black">Reference</TableHead>
                    <TableHead className="text-black">Party</TableHead>
                    <TableHead className="text-black">Description</TableHead>
                    <TableHead className="text-right text-black">
                      Amount
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportData.details?.length ? (
                    reportData.details.map((row: any, i: number) => (
                      <TableRow
                        key={i}
                        className="border-b border-gray-100 hover:bg-muted/40"
                      >
                        <TableCell className="tabular-nums whitespace-nowrap">
                          {row.date
                            ? format(new Date(row.date), "dd MMM yyyy")
                            : "—"}
                        </TableCell>
                        <TableCell>{row.reference || "—"}</TableCell>
                        <TableCell>{row.party || "—"}</TableCell>
                        <TableCell className="max-w-xs truncate" title={row.description}>
                          {formatSentenceLabel(row.description)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums whitespace-nowrap">
                          {formatMoney(row.amount)}
                          {row.type === "Debit" && (
                            <span className="text-xs text-muted-foreground ml-1">
                              (Dr)
                            </span>
                          )}
                          {row.type === "Credit" && (
                            <span className="text-xs text-muted-foreground ml-1">
                              (Cr)
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-8 text-center text-muted-foreground"
                      >
                        No records found for the selected period.
                      </TableCell>
                    </TableRow>
                  )}
                  <TableRow className="bg-neutral-100/80 border-t-2 border-black">
                    <TableCell colSpan={4} className="text-right font-bold">
                      Total
                    </TableCell>
                    <TableCell className="text-right font-bold tabular-nums">
                      {formatMoney(
                        reportType === "income"
                          ? reportData.summary?.totalRevenue
                          : reportData.summary?.totalExpenses,
                      )}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            )}

            {reportType === "client" &&
              (reportData.isSingleClient ? (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b-2 border-black bg-neutral-100/80">
                        <TableHead className="text-black">Date</TableHead>
                        <TableHead className="text-black">Ref</TableHead>
                        <TableHead className="text-black">Description</TableHead>
                        <TableHead className="text-black">Status</TableHead>
                        <TableHead className="text-right text-black">
                          Amount
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.details?.length ? (
                        reportData.details.map((row: any, i: number) => (
                          <TableRow key={i} className="border-b border-gray-100">
                            <TableCell className="tabular-nums whitespace-nowrap">
                              {row.date
                                ? format(new Date(row.date), "dd MMM yyyy")
                                : "—"}
                            </TableCell>
                            <TableCell>{row.invoiceNo || "—"}</TableCell>
                            <TableCell className="max-w-xs truncate" title={row.description}>
                              {formatSentenceLabel(row.description)}
                            </TableCell>
                            <TableCell>
                              <StatusPill status={row.status} />
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatMoney(row.amount)}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="py-8 text-center text-muted-foreground"
                          >
                            No invoices found for the selected period.
                          </TableCell>
                        </TableRow>
                      )}
                      <TableRow className="bg-neutral-100/80 border-t-2 border-black">
                        <TableCell colSpan={4} className="text-right font-bold">
                          Total Billed
                        </TableCell>
                        <TableCell className="text-right font-bold tabular-nums">
                          {formatMoney(reportData.summary?.totalBilled)}
                        </TableCell>
                      </TableRow>
                      <TableRow className="bg-neutral-50">
                        <TableCell
                          colSpan={4}
                          className="text-right text-green-700"
                        >
                          Received
                        </TableCell>
                        <TableCell className="text-right text-green-700 tabular-nums">
                          {formatMoney(reportData.summary?.received)}
                        </TableCell>
                      </TableRow>
                      <TableRow className="bg-neutral-50">
                        <TableCell
                          colSpan={4}
                          className="text-right text-red-600"
                        >
                          Pending
                        </TableCell>
                        <TableCell className="text-right text-red-600 tabular-nums">
                          {formatMoney(reportData.summary?.pending)}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>

                  {reportData.paymentDetails &&
                    reportData.paymentDetails.length > 0 && (
                      <div className="pt-6 border-t-2 border-black">
                        <h3 className="text-lg font-bold mb-3 tracking-tight">
                          Payment Receipts Register
                        </h3>
                        <Table>
                          <TableHeader>
                            <TableRow className="border-b-2 border-black bg-neutral-100/80">
                              <TableHead className="text-black">Date</TableHead>
                              <TableHead className="text-black">
                                Invoice Ref
                              </TableHead>
                              <TableHead className="text-black">
                                Payment Mode
                              </TableHead>
                              <TableHead className="text-right text-black">
                                Amount Received
                              </TableHead>
                              <TableHead className="text-black">
                                Remarks
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {reportData.paymentDetails.map(
                              (payment: any, i: number) => (
                                <TableRow
                                  key={i}
                                  className="border-b border-gray-100 hover:bg-green-50/30"
                                >
                                  <TableCell className="tabular-nums whitespace-nowrap">
                                    {payment.date
                                      ? format(
                                          new Date(payment.date),
                                          "dd MMM yyyy",
                                        )
                                      : "—"}
                                  </TableCell>
                                  <TableCell className="tabular-nums">
                                    {payment.invoiceNo || "—"}
                                  </TableCell>
                                  <TableCell>
                                    <span className="inline-block px-2 py-0.5 text-xs bg-blue-50 text-blue-700 rounded border border-blue-200">
                                      {formatSentenceLabel(payment.mode)}
                                    </span>
                                  </TableCell>
                                  <TableCell className="text-right text-green-700 tabular-nums whitespace-nowrap">
                                    {formatMoney(payment.amount)}
                                    <span className="text-xs text-muted-foreground ml-1">
                                      (Cr)
                                    </span>
                                  </TableCell>
                                  <TableCell className="text-muted-foreground">
                                    {payment.remarks || "—"}
                                  </TableCell>
                                </TableRow>
                              ),
                            )}
                            <TableRow className="bg-green-50 border-t-2 border-black">
                              <TableCell
                                colSpan={3}
                                className="text-right font-bold"
                              >
                                Total Received
                              </TableCell>
                              <TableCell className="text-right text-green-700 font-bold tabular-nums">
                                {formatMoney(
                                  reportData.paymentDetails.reduce(
                                    (sum: number, p: any) =>
                                      sum + Number(p.amount || 0),
                                    0,
                                  ),
                                )}
                              </TableCell>
                              <TableCell />
                            </TableRow>
                          </TableBody>
                        </Table>
                      </div>
                    )}
                </>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-b-2 border-black bg-neutral-100/80">
                      <TableHead className="text-black">Client Name</TableHead>
                      <TableHead className="text-right text-black">
                        Invoices
                      </TableHead>
                      <TableHead className="text-right text-black">
                        Total Billed
                      </TableHead>
                      <TableHead className="text-right text-black">
                        Received
                      </TableHead>
                      <TableHead className="text-right text-black">
                        Pending
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reportData.details?.length ? (
                      reportData.details.map((row: any, i: number) => (
                        <TableRow key={i} className="border-b border-gray-100">
                          <TableCell>{row.name || "—"}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {row.invoiceCount}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatMoney(row.totalBilled)}
                          </TableCell>
                          <TableCell className="text-right text-green-700 tabular-nums">
                            {formatMoney(row.received)}
                          </TableCell>
                          <TableCell className="text-right text-red-600 tabular-nums">
                            {formatMoney(row.pending)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="py-8 text-center text-muted-foreground"
                        >
                          No client billing records found for the selected period.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              ))}

            {reportType === "staff" &&
              (reportData.isSingleStaff ? (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b-2 border-black bg-neutral-100/80">
                        <TableHead className="text-black">Task Title</TableHead>
                        <TableHead className="text-black">Status</TableHead>
                        <TableHead className="text-black">Priority</TableHead>
                        <TableHead className="text-right text-black">
                          Created
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.details?.length ? (
                        reportData.details.map((row: any, i: number) => {
                          const priorityCls: Record<string, string> = {
                            high: "bg-red-100 text-red-700 border-red-300",
                            medium:
                              "bg-yellow-100 text-yellow-700 border-yellow-300",
                            low: "bg-green-100 text-green-700 border-green-300",
                          };
                          const pc =
                            priorityCls[(row.priority || "").toLowerCase()] ??
                            "bg-gray-100 text-gray-700 border-gray-300";
                          return (
                            <TableRow
                              key={i}
                              className={`border-b border-gray-100 hover:bg-muted/40 ${i % 2 === 0 ? "" : "bg-muted/20"}`}
                            >
                              <TableCell>{row.title || "—"}</TableCell>
                              <TableCell>
                                <StatusPill status={row.status} />
                              </TableCell>
                              <TableCell>
                                <span
                                  className={`text-xs px-2 py-0.5 rounded-full border ${pc}`}
                                >
                                  {formatSentenceLabel(row.priority)}
                                </span>
                              </TableCell>
                              <TableCell className="text-right text-muted-foreground tabular-nums">
                                {row.createdAt
                                  ? format(
                                      new Date(row.createdAt),
                                      "dd MMM yyyy",
                                    )
                                  : "—"}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={4}
                            className="py-8 text-center text-muted-foreground"
                          >
                            No tasks found for this staff member in the selected period.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>

                  <div className="pt-6 border-t-2 border-black">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                      <h3 className="text-lg font-bold tracking-tight">
                        Earnings by Booking
                      </h3>
                      {reportData.earningsSummary && (
                        <div className="flex gap-3 text-xs">
                          <span className="border border-black px-3 py-1 rounded">
                            <span className="text-muted-foreground mr-1">
                              Projects:
                            </span>
                            <span className="font-bold tabular-nums">
                              {reportData.earningsSummary.totalProjects}
                            </span>
                          </span>
                          <span className="border border-green-600 bg-green-50 text-green-700 px-3 py-1 rounded">
                            <span className="mr-1">Total Share:</span>
                            <span className="font-bold tabular-nums">
                              {formatMoney(
                                reportData.earningsSummary.totalEarnings,
                              )}
                            </span>
                          </span>
                        </div>
                      )}
                    </div>
                    {reportData.earnings && reportData.earnings.length > 0 ? (
                      <Table>
                        <TableHeader>
                          <TableRow className="border-b-2 border-black bg-neutral-100/80">
                            <TableHead className="text-black">
                              Project / Booking
                            </TableHead>
                            <TableHead className="text-black">Client</TableHead>
                            <TableHead className="text-black">Status</TableHead>
                            <TableHead className="text-black">
                              Progress
                            </TableHead>
                            <TableHead className="text-right text-black">
                              Total Value
                            </TableHead>
                            <TableHead className="text-right text-black">
                              My Share
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {reportData.earnings.map((row: any, i: number) => (
                            <TableRow
                              key={i}
                              className={`border-b border-gray-100 hover:bg-green-50/30 ${i % 2 === 0 ? "" : "bg-muted/20"}`}
                            >
                              <TableCell>{row.projectTitle}</TableCell>
                              <TableCell className="text-muted-foreground">
                                {row.client}
                              </TableCell>
                              <TableCell>
                                <StatusPill status={row.status} />
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div className="w-16 bg-gray-200 h-1.5 rounded-full">
                                    <div
                                      className={`h-1.5 rounded-full ${row.progress >= 100 ? "bg-green-500" : row.progress >= 50 ? "bg-blue-500" : "bg-yellow-500"}`}
                                      style={{
                                        width: `${Math.min(row.progress, 100)}%`,
                                      }}
                                    />
                                  </div>
                                  <span className="text-xs tabular-nums">
                                    {row.progress}%
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="text-right text-muted-foreground tabular-nums">
                                {formatMoney(row.totalAmount)}
                              </TableCell>
                              <TableCell className="text-right text-green-700 tabular-nums">
                                {formatMoney(row.myShare)}
                              </TableCell>
                            </TableRow>
                          ))}
                          <TableRow className="bg-green-50 border-t-2 border-black">
                            <TableCell
                              colSpan={5}
                              className="text-right font-bold"
                            >
                              Total Earnings Share
                            </TableCell>
                            <TableCell className="text-right text-green-700 font-bold tabular-nums">
                              {formatMoney(
                                reportData.earningsSummary?.totalEarnings || 0,
                              )}
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground border-2 border-dashed border-gray-200 rounded-lg">
                        <p>No project bookings found for this staff member.</p>
                      </div>
                    )}
                  </div>

                  <div className="pt-6 border-t-2 border-black">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                      <h3 className="text-lg font-bold tracking-tight">
                        Payout History
                      </h3>
                      {reportData.payoutSummary && (
                        <div className="flex gap-3 text-xs">
                          <span className="border border-black px-3 py-1 rounded">
                            <span className="text-muted-foreground mr-1">
                              Payouts:
                            </span>
                            <span className="font-bold tabular-nums">
                              {reportData.payoutSummary.count}
                            </span>
                          </span>
                          <span className="border border-amber-600 bg-amber-50 text-amber-700 px-3 py-1 rounded">
                            <span className="mr-1">Total Paid Out:</span>
                            <span className="font-bold tabular-nums">
                              {formatMoney(
                                reportData.payoutSummary.totalPayouts,
                              )}
                            </span>
                          </span>
                        </div>
                      )}
                    </div>
                    {reportData.payouts && reportData.payouts.length > 0 ? (
                      <Table>
                        <TableHeader>
                          <TableRow className="border-b-2 border-black bg-neutral-100/80">
                            <TableHead className="text-black">Date</TableHead>
                            <TableHead className="text-black">
                              Linked Booking
                            </TableHead>
                            <TableHead className="text-black">
                              Payment Mode
                            </TableHead>
                            <TableHead className="text-black">Status</TableHead>
                            <TableHead className="text-black">
                              Note / Reference
                            </TableHead>
                            <TableHead className="text-right text-black">
                              Amount Paid
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {reportData.payouts.map((row: any, i: number) => (
                            <TableRow
                              key={i}
                              className={`border-b border-gray-100 hover:bg-amber-50/30 ${i % 2 === 0 ? "" : "bg-muted/20"}`}
                            >
                              <TableCell className="whitespace-nowrap tabular-nums">
                                {row.date
                                  ? format(new Date(row.date), "dd MMM yyyy")
                                  : "—"}
                              </TableCell>
                              <TableCell>
                                {row.linkedProjectTitle &&
                                row.linkedProjectTitle !== "—" ? (
                                  row.linkedProjectTitle
                                ) : (
                                  <span className="text-muted-foreground">
                                    General Salary
                                  </span>
                                )}
                              </TableCell>
                              <TableCell>
                                <span className="inline-block px-2 py-0.5 text-xs bg-blue-50 text-blue-700 border border-blue-200 rounded">
                                  {formatSentenceLabel(row.paymentMethod)}
                                </span>
                              </TableCell>
                              <TableCell>
                                <StatusPill status={row.status} />
                              </TableCell>
                              <TableCell className="max-w-xs truncate text-muted-foreground" title={row.note}>
                                {row.note || "—"}
                              </TableCell>
                              <TableCell className="text-right text-amber-700 tabular-nums">
                                {formatMoney(row.amount)}
                              </TableCell>
                            </TableRow>
                          ))}
                          <TableRow className="bg-amber-50 border-t-2 border-black">
                            <TableCell
                              colSpan={5}
                              className="text-right font-bold"
                            >
                              Total Paid Out
                            </TableCell>
                            <TableCell className="text-right text-amber-700 font-bold tabular-nums">
                              {formatMoney(
                                reportData.payoutSummary?.totalPayouts || 0,
                              )}
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground border-2 border-dashed border-gray-200 rounded-lg">
                        <p>
                          No salary payouts recorded for this staff member yet.
                        </p>
                        <p className="text-xs mt-1">
                          Add a salary expense with this staff member linked to
                          track payouts.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-b-2 border-black bg-neutral-100/80">
                      <TableHead className="text-black">Staff Member</TableHead>
                      <TableHead className="text-right text-black">
                        Total Tasks
                      </TableHead>
                      <TableHead className="text-right text-black">
                        Completed
                      </TableHead>
                      <TableHead className="text-right text-black">
                        Pending
                      </TableHead>
                      <TableHead className="text-right text-black">
                        Completion %
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reportData.details?.length ? (
                      reportData.details.map((row: any, i: number) => (
                        <TableRow
                          key={i}
                          className={`border-b border-gray-100 hover:bg-muted/40 ${i % 2 === 0 ? "" : "bg-muted/20"}`}
                        >
                          <TableCell>{row.name || "Unassigned"}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {row.total}
                          </TableCell>
                          <TableCell className="text-right text-green-700 tabular-nums">
                            {row.completed}
                          </TableCell>
                          <TableCell className="text-right text-amber-700 tabular-nums">
                            {row.pending}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <div className="w-16 bg-gray-200 h-1.5 rounded-full">
                                <div
                                  className="bg-green-500 h-1.5 rounded-full"
                                  style={{
                                    width: `${row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0}%`,
                                  }}
                                />
                              </div>
                              <span className="text-xs tabular-nums">
                                {row.total > 0
                                  ? Math.round(
                                      (row.completed / row.total) * 100,
                                    )
                                  : 0}
                                %
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="py-8 text-center text-muted-foreground"
                        >
                          No staff task records found for the selected period.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              ))}

            {reportType === "task" && (
              <Table>
                <TableHeader>
                  <TableRow className="border-b-2 border-black bg-neutral-100/80">
                    <TableHead className="text-black">Task Title</TableHead>
                    <TableHead className="text-black">Status</TableHead>
                    <TableHead className="text-black">Priority</TableHead>
                    <TableHead className="text-black">Assignee</TableHead>
                    <TableHead className="text-right text-black">
                      Due Date
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportData.details?.length ? (
                    reportData.details.map((row: any, i: number) => (
                      <TableRow key={i} className="border-b border-gray-100">
                        <TableCell>{row.title || "—"}</TableCell>
                        <TableCell>
                          <StatusPill status={row.status} />
                        </TableCell>
                        <TableCell>
                          {formatSentenceLabel(row.priority)}
                        </TableCell>
                        <TableCell>{row.assignee || "—"}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {row.dueDate
                            ? format(new Date(row.dueDate), "dd MMM yyyy")
                            : "—"}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-8 text-center text-muted-foreground"
                      >
                        No tasks found for the selected period.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}

            {reportType === "project" && reportData?.summary && (
              <Table>
                <TableHeader>
                  <TableRow className="border-b-2 border-black bg-neutral-100/80">
                    <TableHead className="text-black">Project</TableHead>
                    <TableHead className="text-black">Client</TableHead>
                    <TableHead className="text-black">Status</TableHead>
                    <TableHead className="text-black">Progress</TableHead>
                    <TableHead className="text-black">Assignees</TableHead>
                    <TableHead className="text-right text-black">
                      Amount
                    </TableHead>
                    <TableHead className="text-right text-black">
                      Created
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportData.details?.length ? (
                    reportData.details.map((row: any, i: number) => (
                      <TableRow
                        key={i}
                        className={`border-b border-gray-100 hover:bg-muted/40 ${i % 2 === 0 ? "" : "bg-muted/20"}`}
                      >
                        <TableCell>
                          <div className="text-sm">{row.title}</div>
                          {row.description && (
                            <div className="text-xs text-muted-foreground line-clamp-1 max-w-[180px]">
                              {row.description}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>{row.client}</TableCell>
                        <TableCell>
                          <StatusPill status={row.status} />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-200 h-2 rounded-full min-w-[60px]">
                              <div
                                className={`h-2 rounded-full ${
                                  row.progress >= 100
                                    ? "bg-green-500"
                                    : row.progress >= 50
                                      ? "bg-blue-500"
                                      : "bg-yellow-500"
                                }`}
                                style={{
                                  width: `${Math.min(row.progress, 100)}%`,
                                }}
                              />
                            </div>
                            <span className="text-xs whitespace-nowrap tabular-nums">
                              {row.progress}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {row.assignees}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatMoney(row.amount)}
                        </TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                          {row.createdAt
                            ? format(new Date(row.createdAt), "dd MMM yyyy")
                            : "—"}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="py-8 text-center text-muted-foreground"
                      >
                        No projects found for the selected period.
                      </TableCell>
                    </TableRow>
                  )}
                  <TableRow className="bg-neutral-100/80 border-t-2 border-black">
                    <TableCell colSpan={5} className="text-right font-bold">
                      Total Project Value
                    </TableCell>
                    <TableCell className="text-right font-bold tabular-nums">
                      {formatMoney(reportData.summary.totalAmount)}
                    </TableCell>
                    <TableCell />
                  </TableRow>
                </TableBody>
              </Table>
            )}

            {reportType === "dues" && (
              <Table>
                <TableHeader>
                  <TableRow className="border-b-2 border-black bg-neutral-100/80">
                    <TableHead className="text-black">Client Name</TableHead>
                    <TableHead className="text-right text-black">
                      Total Billed
                    </TableHead>
                    <TableHead className="text-right text-black">
                      Received
                    </TableHead>
                    <TableHead className="text-right text-black">
                      Pending (Dues)
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportData.details?.length ? (
                    reportData.details.map((row: any, i: number) => (
                      <TableRow key={i} className="border-b border-gray-100">
                        <TableCell>{row.name}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatMoney(row.totalBilled)}
                        </TableCell>
                        <TableCell className="text-right text-green-700 tabular-nums">
                          {formatMoney(row.received)}
                        </TableCell>
                        <TableCell className="text-right text-red-600 tabular-nums">
                          {formatMoney(row.pending)}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="py-8 text-center text-muted-foreground"
                      >
                        No dues records found for the selected period.
                      </TableCell>
                    </TableRow>
                  )}
                  {duesTotals && (
                    <TableRow className="bg-neutral-100/80 border-t-2 border-black">
                      <TableCell className="font-bold">Total</TableCell>
                      <TableCell className="text-right font-bold tabular-nums">
                        {formatMoney(duesTotals.totalBilled)}
                      </TableCell>
                      <TableCell className="text-right font-bold text-green-700 tabular-nums">
                        {formatMoney(duesTotals.received)}
                      </TableCell>
                      <TableCell className="text-right font-bold text-red-600 tabular-nums">
                        {formatMoney(duesTotals.pending)}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}

            {/* Footer */}
            <div className="pt-4 border-t border-neutral-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs text-muted-foreground">
              <span>
                {agency.name} · {agency.legalName}
              </span>
              <span>System-generated report · {agency.website}</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
