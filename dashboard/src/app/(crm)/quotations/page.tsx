"use client";

import { LoadingMore } from "@/components/ui/skeletons";
import { useList } from "@/hooks/use-list";
import { optimisticPatch, optimisticRemove } from "@/lib/optimistic";
import { TableRowsSkeleton, CardListSkeleton } from "@/components/ui/skeletons";
import { quotationTotal } from "@/lib/quotation-total";
import { apiFetch } from "@/lib/api-fetch";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { Quotation, Project } from "@/lib/data";
import { cn } from "@/lib/utils";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical, Download, PenLine, FileText, CheckCircle2, Clock, IndianRupee, Eye, Mail, Trash2 } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { getStatusPresentation } from "@/lib/status-presentation";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/currency";
import { useAuth } from "@/hooks/use-auth";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WhatsAppIcon } from "@/components/nest-hr-wa/wa-icon";
import { RowAction } from "@/components/ui/row-action";
import { trendOf } from "@/lib/trend";
import { askConfirm, trackDownload } from "@/lib/action-flow";
import { SignLinkDialog } from "@/components/quotations/sign-link-dialog";
import { openSendFlow } from "@/lib/send-flow";
import { downloadQuotation, emailQuotation, sendQuotation } from "@/lib/send-docs";


/** First name plus a "+N" count on one line; hover shows them all. */
/** Extra steps for an approved quotation, kept behind one button. */
function QuoteMenu({ items }: { items: [label: string, run: () => void][] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><RowAction icon={MoreVertical} label="More actions" /></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {items.map(([label, run]) => <DropdownMenuItem key={label} onClick={run}>{label}</DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Chips({ names, variant }: { names: string[]; variant: "secondary" | "outline" }) {
  if (!names.length) return null;
  return (
    <div className="flex items-center gap-1.5" title={names.join("\n")}>
      <Badge variant={variant} className="min-w-0 max-w-[125px]">
        <span className="truncate">{names[0]}</span>
      </Badge>
      {names.length > 1 && <Badge variant="outline" className="shrink-0">+{names.length - 1}</Badge>}
    </div>
  );
}

const SignedBy = ({ quote }: { quote: any }) =>
  quote.clientSignature ? <p className="mt-1 flex items-center gap-1 text-xs font-bold text-green-700" title={new Date(quote.clientSignature.signedAt).toLocaleString("en-IN")}><PenLine className="h-3 w-3 shrink-0" /> Signed by {quote.clientSignature.name}</p> : null;

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-800",
  PENDING: "bg-yellow-100 text-yellow-800",
  APPROVED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
};

export default function QuotationsPage() {
  const router = useRouter();
  const [clientsMap, setClientsMap] = useState<Record<string, any>>({});
  const [signing, setSigning] = useState<any>(null);

  const { toast } = useToast();
  const { user } = useAuth();

  const isClient = user?.role === "client";
  const myClientId = (user as any)?.clientId ?? null;
  const { rows: quotations, setRows: setQuotations, ready, complete, loadingMore } = useList<Quotation>(
    isClient && myClientId ? `/api/quotations?clientId=${myClientId}` : "/api/quotations",
  );

  useEffect(() => {
    let mounted = true;
    if (!isClient) {
      (async () => {
        try {
          const res = await apiFetch("/api/clients");
          if (!res.ok) return;
          const list = await res.json();
          const map: Record<string, any> = {};
          for (const c of list || []) {
            if (c._id) map[String(c._id)] = c;
            if (c.id) map[String(c.id)] = c;
          }
          if (mounted) setClientsMap(map);
        } catch (e) {}
      })();
    }

    return () => {
      mounted = false;
    };
  }, [isClient, myClientId]);

  const sendLogin = async (quote: any) => {
    const id = quote.id || quote._id;
    if (!(await askConfirm("Email the client their portal login? This resets their portal password."))) return;
    const res = await apiFetch(`/api/quotations/${id}/welcome`, { method: "POST" });
    const j = await res.json().catch(() => ({}));
    toast({ title: res.ok ? "Login mail sent" : "Not sent", description: j.result || j.error });
  };

  const persistStatus = async (quote: Quotation, newStatus: string) => {
    const token = localStorage.getItem("auth_token") || "";
    try {
      const id = (quote as any).id || (quote as any)._id;
      if (!id) throw new Error("No id to update");
      const res = await optimisticPatch<any>(setQuotations as any, (q) => String(q.id || q._id) === String(id), { status: newStatus }, () =>
        apiFetch(`/api/quotations/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ status: newStatus }),
        }),
      );
      const updated = await res.json();
      setQuotations((prev) =>
        prev.map((q) =>
          ((q as any).id &&
            (updated as any).id &&
            (q as any).id === (updated as any).id) ||
          ((q as any)._id &&
            (updated as any)._id &&
            String((q as any)._id) === String((updated as any)._id))
            ? updated
            : q,
        ),
      );
      toast({ title: "Updated", description: (updated as any).welcome ? `Quotation approved. ${(updated as any).conversion || ""}. Welcome mail: ${(updated as any).welcome}` : "Quotation status saved." });
    } catch (err: any) {
      console.error("Failed to persist status", err);
      toast({
        title: "Failed",
        description: err?.message || "Could not update status",
      });
    }
  };

  const updateStatus = (id: string, status: "APPROVED" | "REJECTED") => {
    setQuotations((prev) =>
      prev.map((q) => (q.id === id ? { ...q, status } : q)),
    );
  };

  const deleteQuotation = async (id: string) => {
    const token = localStorage.getItem("auth_token") || "";
    try {
      await optimisticRemove(setQuotations, (q) => q.id === id, () =>
        apiFetch("/api/quotations/" + id, {
          method: "DELETE",
          headers: token ? { Authorization: "Bearer " + token } : {},
        }),
      );
      toast({ title: "Deleted", description: "Quotation deleted." });
    } catch (e: any) {
      console.error("Failed to delete quotation", e);
      toast({ title: "Failed", description: e.message || "Could not delete" });
    }
  };

  const letterPdf = async (api: string) => {
    const res = await apiFetch(api);
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Could not make the letter");
    return { blob: await res.blob(), filename: "Pixelate-Nest-Welcome-Letter.pdf" };
  };

  const whatsappLetter = (quote: any) => {
    const client = clientsMap[String(quote.clientId)];
    const api = `/api/quotations/${quote._id || quote.id}/welcome-letter`;
    openSendFlow({
      what: "Welcome letter",
      client: { name: client?.name || quote.clientName || "Client", phone: client?.whatsapp || client?.phone },
      makePdf: () => letterPdf(api),
      api,
      body: { channels: ["whatsapp"] },
      serverSide: true,
    });
  };

  const emailLetter = (quote: any) => {
    const client = clientsMap[String(quote.clientId)];
    const api = `/api/quotations/${quote._id || quote.id}/welcome-letter`;
    openSendFlow({
      via: "email",
      what: "Welcome letter",
      client: { name: client?.name || quote.clientName || "Client", email: client?.email },
      makePdf: () => letterPdf(api),
      api,
      body: { channels: ["email"] },
      serverSide: true,
    });
  };

  const viewLetter = async (quote: any) => {
    const tab = window.open("", "_blank"); // open before the await, or the popup is blocked
    const res = await apiFetch(`/api/quotations/${quote._id || quote.id}/welcome-letter`);
    if (!res.ok || !tab) {
      tab?.close();
      toast({ title: "Could not open the letter", variant: "destructive" });
      return;
    }
    tab.location.href = URL.createObjectURL(await res.blob());
  };

  const createProjectFromQuote = async (quote: Quotation) => {
    const id = String((quote as any)._id || quote.id);
    const res = await apiFetch(`/api/quotations/${id}/convert`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    toast(res.ok
      ? { title: "Create Project", description: (data as any).result }
      : { title: "Could not create project", description: (data as any).error, variant: "destructive" });
  };

  const generatePdf = (quote: Quotation) => {
    const quoteAny = quote as any;
    const id = quoteAny._id || quoteAny.id || quote.id;
    // Open the view page — the user prints from there exactly as seen
    router.push(`/quotations/${id}/view`);
  };

  const sendWhatsApp = (quote: Quotation) => sendQuotation(quote, clientsMap[String(quote.clientId)]);

  const sendEmail = (quote: Quotation) => emailQuotation(quote, clientsMap[String(quote.clientId)]);

  const getAuthorName = (authorId: number | undefined) => {
    return "Unknown";
  };

  return (
    <div className="space-y-8 font-headline">

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Quotations</h1>
          <p className="text-muted-foreground text-lg">
            {isClient
              ? "View your quotations from us."
              : "Create, send, and track client quotations."}
          </p>
        </div>
        {!isClient && (
          <div className="flex gap-2">
            <Button
              size="lg"
              className="text-lg bg-[#F36F21] hover:bg-[#d85e1a]"
              onClick={() => router.push("/quotations/create")}
            >
              New Professional Quotation
            </Button>
          </div>
        )}
      </header>

      {!isClient && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { icon: FileText, label: "Total Quotes", value: quotations.length, sub: `${quotations.length} records`, trend: trendOf(quotations) },
            { icon: CheckCircle2, label: "Accepted", value: quotations.filter((q: any) => q.status === "APPROVED").length, sub: "approved", trend: trendOf(quotations.filter((q: any) => q.status === "APPROVED")) },
            { icon: Clock, label: "Pending", value: quotations.filter((q: any) => !q.status || q.status === "PENDING").length, sub: "awaiting response", trend: trendOf(quotations.filter((q: any) => !q.status || q.status === "PENDING")) },
            { icon: IndianRupee, label: "Total Value", value: `₹${quotations.reduce((s: number, q: any) => s + (quotationTotal(q) || Number(q.amount) || 0), 0).toLocaleString()}`, sub: "all quotes", trend: trendOf(quotations, (q: any) => quotationTotal(q) || Number(q.amount) || 0) },
          ].map(({ icon, label, value, sub, trend }, i) => (
            <StatCard key={label} icon={icon} label={label} value={value} sub={sub} trend={trend} iconVariant={i % 2 === 0 ? "primary" : "secondary"} loading={!complete} />
          ))}
        </div>
      )}

      <div className="hidden md:block border-2 border-black rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b-2 border-black bg-gray-50">
                <TableHead>Quote ID / Title</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Services / Modules</TableHead>
                <TableHead className="text-right whitespace-nowrap">Total Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!ready ? (
                <TableRowsSkeleton cols={7} />
              ) : quotations.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center py-10 text-muted-foreground"
                  >
                    No quotations found. Create your first quotation to get
                    started.
                  </TableCell>
                </TableRow>
              ) : (
                quotations.map((quote, idx) => {
                  const totalAmount = quotationTotal(quote) || quote.amount || 0;

                  return (
                    <TableRow
                      key={quote._id ?? quote.id ?? idx}
                      className="border-b border-gray-200 last:border-b-0 hover:bg-orange-50 transition-colors"
                    >
                      <TableCell className="py-4 max-w-[190px]">
                        <div className="font-bold text-base text-[#F36F21] whitespace-nowrap">
                          {(quote as any).quoteId ||
                            quote.id ||
                            `PN-${String(idx + 1).padStart(5, "0")}`}
                        </div>
                        <div className="text-sm font-semibold text-gray-900 mt-1 truncate" title={(quote as any).title}>
                          {(quote as any).title || "Untitled Project"}
                        </div>
                        {(quote as any).subtitle && (
                          <div className="text-xs text-gray-600 mt-0.5 truncate">
                            {(quote as any).subtitle}
                          </div>
                        )}
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="font-bold text-gray-900">
                          {(quote.clientId &&
                            clientsMap[String(quote.clientId)]?.businessName) ||
                            (quote.clientId &&
                              clientsMap[String(quote.clientId)]?.name) ||
                            quote.clientName ||
                            "Client"}
                        </div>
                        {quote.clientId &&
                          clientsMap[String(quote.clientId)]?.email && (
                            <div className="text-xs text-gray-600 mt-0.5 truncate">
                              {clientsMap[String(quote.clientId)].email}
                            </div>
                          )}
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="text-sm text-gray-900 whitespace-nowrap">
                          {(quote as any).date
                            ? new Date((quote as any).date).toLocaleDateString(
                                "en-GB",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                },
                              )
                            : "N/A"}
                        </div>
                        {user?.role === "admin" && (quote as any).createdByName && (
                          <div className="text-xs text-gray-600 mt-0.5 truncate max-w-[110px]" title={`Created by ${(quote as any).createdByName}`}>
                            by {(quote as any).createdByName}
                          </div>
                        )}
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="space-y-2">
                          <Chips variant="secondary" names={(quote.services || []).map((x: any) => x.serviceName || x.name).filter(Boolean)} />
                          <Chips variant="outline" names={((quote as any).modules || []).map((x: any) => x.moduleName).filter(Boolean)} />
                        </div>
                      </TableCell>

                      <TableCell className="text-right font-bold text-base py-4 whitespace-nowrap tabular-nums">
                        {formatCurrency(totalAmount)}
                      </TableCell>

                      <TableCell className="py-4">
                        {isClient ? (
                          <span
                            className={cn(
                              "inline-block px-3 py-1 rounded-full text-xs font-semibold",
                              STATUS_STYLE[quote.status || "PENDING"]
                            )}
                          >
                            {getStatusPresentation(quote.status || "Pending").label}
                          </span>
                        ) : (
                          <Select
                            value={quote.status || "PENDING"}
                            onValueChange={(v) => {
                              setQuotations((prev) =>
                                prev.map((q) => {
                                  const same =
                                    (q as any)._id && (quote as any)._id
                                      ? String((q as any)._id) ===
                                        String((quote as any)._id)
                                      : (q as any).id && (quote as any).id
                                        ? (q as any).id === (quote as any).id
                                        : false;
                                  return same ? { ...q, status: v as any } : q;
                                }),
                              );
                              persistStatus(quote, v);
                            }}
                          >
                            <SelectTrigger
                              className={cn(
                                "h-9 px-3 font-semibold text-xs w-[110px]",
                                STATUS_STYLE[quote.status || "PENDING"]
                              )}
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {(quote.status as string) === "DRAFT" && <SelectItem value="DRAFT">Draft</SelectItem>}
                              <SelectItem value="PENDING">Pending</SelectItem>
                              <SelectItem value="APPROVED">Approved</SelectItem>
                              <SelectItem value="REJECTED">Rejected</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                        <SignedBy quote={quote} />
                      </TableCell>

                      <TableCell className="text-right py-4">
                        <div className="flex items-center justify-end gap-2">
                          <RowAction
                            icon={Eye}
                            label="View"
                            onClick={() =>
                              router.push(
                                `/quotations/${
                                  (quote as any)._id || (quote as any).id
                                }/view`,
                              )
                            }
                          />

                          {!isClient && <RowAction icon={Download} label={(quote as any).clientSignature ? "Download signed PDF" : "Download PDF"} onClick={() => trackDownload(() => downloadQuotation(quote))} />}
                          {!isClient && !(quote as any).clientSignature && <RowAction icon={PenLine} label="Get client signature" onClick={() => setSigning(quote)} />}

                          {!isClient && (
                            <RowAction
                              icon={WhatsAppIcon}
                              label="Send on WhatsApp"
                              tone="whatsapp"
                              onClick={() => sendWhatsApp(quote)}
                            />
                          )}

                          {!isClient && (
                            <RowAction
                              icon={Mail}
                              label="Send by email"
                              onClick={() => sendEmail(quote)}
                            />
                          )}

                          {!isClient && (
                            <>
                                {quote.status === "APPROVED" && <QuoteMenu items={[["Create project", () => createProjectFromQuote(quote)], ["View welcome letter", () => viewLetter(quote)], ["Email welcome letter", () => emailLetter(quote)], ["WhatsApp welcome letter", () => whatsappLetter(quote)], ["Send login", () => sendLogin(quote)]]} />}
                                <RowAction icon={Trash2} label="Delete" tone="danger" onClick={async () => {
                                    const id =
                                      (quote as any)._id || (quote as any).id;
                                    if (
                                      id &&
                                      (await askConfirm(
                                        "Are you sure you want to delete this quotation?",
                                      ))
                                    ) {
                                      deleteQuotation(String(id));
                                    }
                                  }} />
                              </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile cards */}
      <LoadingMore show={loadingMore} />
      <div className="md:hidden space-y-3">
        {!ready && <CardListSkeleton />}
        {ready && quotations.length === 0 && <div className="border-2 border-black p-8 text-center text-muted-foreground font-bold">No quotations found.</div>}
        {quotations.map((quote, idx) => {
          const qid = (quote as any)._id || (quote as any).id;
          const totalAmount = quotationTotal(quote) || quote.amount || 0;
          const clientName = (quote.clientId && clientsMap[String(quote.clientId)]?.businessName) || (quote.clientId && clientsMap[String(quote.clientId)]?.name) || quote.clientName || "Client";
          return (
            <div key={qid ?? idx} className="border-2 border-black bg-white">
              <div className="divide-y divide-gray-100">
                <div className="px-3 py-2">
                  <div className="font-bold text-base text-[#F36F21]">{(quote as any).quoteId || (quote as any).id || `PN-${String(idx + 1).padStart(5, "0")}`}</div>
                  <div className="font-semibold text-sm">{(quote as any).title || "Untitled Project"}</div>
                </div>
                <div className="flex justify-between items-center px-3 py-2">
                  <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">Client</span>
                  <span className="text-sm font-bold text-right flex-1">{clientName}</span>
                </div>
                <div className="flex justify-between items-center px-3 py-2">
                  <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">Amount</span>
                  <span className="font-black text-base">{formatCurrency(totalAmount)}</span>
                </div>
                <div className="flex justify-between items-center px-3 py-2">
                  <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">Date</span>
                  <span className="text-sm">{(quote as any).date ? new Date((quote as any).date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "N/A"}</span>
                </div>
                {quote.services && quote.services.length > 0 && (
                  <div className="px-3 py-2">
                    <span className="text-xs font-bold tracking-wide text-muted-foreground block mb-1">Services</span>
                    <Chips variant="secondary" names={quote.services.map((x: any) => x.serviceName || x.name).filter(Boolean)} />
                  </div>
                )}
                <div className="flex justify-between items-center px-3 py-2">
                  <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">Status</span>
                  {isClient ? (
                    <span className={cn("text-xs font-semibold px-2 py-1 rounded-full", STATUS_STYLE[quote.status || "PENDING"])}>{getStatusPresentation(quote.status || "Pending").label}</span>
                  ) : (
                    <Select value={quote.status || "PENDING"} onValueChange={(v) => persistStatus(quote, v)}>
                      <SelectTrigger className={cn("h-8 px-2 font-semibold text-xs w-[110px]", STATUS_STYLE[quote.status || "PENDING"])}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {(quote.status as string) === "DRAFT" && <SelectItem value="DRAFT">Draft</SelectItem>}
                        <SelectItem value="PENDING">Pending</SelectItem>
                        <SelectItem value="APPROVED">Approved</SelectItem>
                        <SelectItem value="REJECTED">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
                {(quote as any).clientSignature && <div className="px-3 pb-2"><SignedBy quote={quote} /></div>}
              </div>
              <div className="border-t-2 border-black bg-gray-50 px-3 py-2 flex items-center gap-2 flex-wrap">
                <RowAction icon={Eye} label="View" onClick={() => router.push(`/quotations/${qid}/view`)} />
                {!isClient && <RowAction icon={Download} label={(quote as any).clientSignature ? "Download signed PDF" : "Download PDF"} onClick={() => trackDownload(() => downloadQuotation(quote))} />}
                {!isClient && !(quote as any).clientSignature && <RowAction icon={PenLine} label="Get client signature" onClick={() => setSigning(quote)} />}
                {!isClient && <RowAction icon={WhatsAppIcon} label="Send on WhatsApp" tone="whatsapp" onClick={() => sendWhatsApp(quote)} />}
                {!isClient && quote.status === "APPROVED" && <QuoteMenu items={[["Create project", () => createProjectFromQuote(quote)], ["View welcome letter", () => viewLetter(quote)], ["Email welcome letter", () => emailLetter(quote)], ["WhatsApp welcome letter", () => whatsappLetter(quote)], ["Send login", () => sendLogin(quote)]]} />}
                  {!isClient && <RowAction
                    icon={Trash2}
                    label="Delete"
                    tone="danger"
                    className="ml-auto"
                    onClick={async () => { if (qid && (await askConfirm("Delete this quotation?"))) deleteQuotation(String(qid)); }}
                  />}
              </div>
            </div>
          );
        })}
      </div>
      {signing && <SignLinkDialog quote={signing} client={clientsMap[String(signing.clientId)]} onClose={() => setSigning(null)} />}
    </div>
  );
}
