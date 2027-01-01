// Quotations and invoices are sent from several pages; the details live here once.
import { createElement } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { openSendFlow, type SendFlow } from "@/lib/send-flow";
import { quotationTotal } from "@/lib/quotation-total";

const idOf = (x: any) => String(x?._id ?? x?.id ?? "");
const safeName = (s: string) => s.replace(/[/\\:*?"<>|\s]+/g, "-").replace(/-{2,}/g, "-").replace(/^-|-$/g, "");

function quotationDoc(quote: any, client: any): Pick<SendFlow, "what" | "no" | "client" | "makePdf"> {
  const id = idOf(quote);
  return {
    what: "Quotation",
    no: quote.quoteId,
    client: { name: client?.businessName || client?.name || quote.clientName || "Client", phone: client?.phone || client?.whatsapp, email: client?.email || quote.clientEmail },
    makePdf: async () => {
      const res = await apiFetch("/api/generate-quotation-pdf", {
        quiet: true,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quotationId: id }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "PDF generation failed");
      return { blob: await res.blob(), filename: res.headers.get("X-Filename") || `${quote.quoteId || id}.pdf` };
    },
  };
}

/** Saves the PDF; once the client has signed, that is the signed copy. */
export async function downloadQuotation(quote: any) {
  const { blob, filename } = await quotationDoc(quote, null).makePdf();
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: filename }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function emailQuotation(quote: any, client: any) {
  // the company details in the footer; the email has defaults without them
  const settings = await apiFetch("/api/settings").then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const { title, date, services, lineItems, timeline, paymentTerms, notes } = quote;
  openSendFlow({
    via: "email",
    ...quotationDoc(quote, client),
    api: "/api/send-quotation-email",
    body: {
      quotationId: idOf(quote),
      agencyName: settings?.name,
      agencyPhone: settings?.phone,
      agencyEmail: settings?.email,
      agencyWebsite: settings?.website,
      quotation: { quoteId: quote.quoteId || quote.id, title, date, services, lineItems, timeline, paymentTerms, notes },
    },
  });
}

export function sendQuotation(quote: any, client: any, saved?: string) {
  const id = idOf(quote);
  openSendFlow({
    ...quotationDoc(quote, client),
    saved,
    api: "/api/send-invoice-whatsapp",
    body: {
      quotationId: id,
      invNo: quote.quoteId || id || "QUOTE",
      amount: `Rs.${quotationTotal(quote).toLocaleString("en-IN")}`,
      templateName: process.env.NEXT_PUBLIC_QUOTATION_WA_TEMPLATE || "quotation_send",
      extraBodyParams: [{ type: "text", parameter_name: "project_title", text: quote.title || "Project Quotation" }],
    },
  });
}

function invoiceTotal(invoice: any): number {
  const known = Number(invoice.totalAmount ?? invoice.grandTotal ?? invoice.total ?? invoice.invoiceTotal ?? invoice.finalAmount);
  if (known > 0) return known;
  const items = [invoice.items, invoice.lineItems, invoice.services].find((l) => Array.isArray(l) && l.length) ?? [];
  const subtotal = items.reduce(
    (sum: number, it: any) => sum + (it?.amount !== undefined ? Number(it.amount) : Number(it?.quantity ?? it?.qty ?? 1) * Number(it?.price ?? it?.unitPrice ?? it?.rate ?? 0)),
    0,
  );
  return subtotal - Number(invoice.discount ?? 0) + Number(invoice.tax ?? 0);
}

function invoiceDoc(invoice: any, client: any): Pick<SendFlow, "what" | "client" | "makePdf"> & { no: string } {
  const no = String(invoice.invoiceNo ?? invoice.id ?? "invoice");
  const name = client?.name ?? invoice.clientName ?? invoice.client ?? "Client";
  return {
    what: "Invoice",
    no,
    client: { name, phone: client?.phone || client?.whatsapp || invoice.clientPhone || invoice.phone, email: client?.email || invoice.clientEmail || invoice.email, id: idOf(client) },
    makePdf: async () => {
      const [{ pdf }, { InvoicePDFDocument }] = await Promise.all([import("@react-pdf/renderer"), import("@/components/invoices/invoice-pdf-document")]);
      // the document component returns a <Document>, which pdf() cannot tell from its type
      const blob = await pdf(createElement(InvoicePDFDocument, { invoice, client }) as any).toBlob();
      return { blob, filename: `Invoice-${safeName(name)}-${safeName(no)}.pdf` };
    },
  };
}

export function emailInvoice(invoice: any, client: any) {
  const doc = invoiceDoc(invoice, client);
  openSendFlow({
    via: "email",
    ...doc,
    api: "/api/send-invoice-email",
    body: { invoiceNo: doc.no, amount: invoice.amount ?? 0, dueDate: invoice.dueDate ?? null, status: invoice.status ?? null },
  });
}

export function sendInvoice(invoice: any, client: any, more: { saved?: string; onSent?: () => void; onOptIn?: () => void } = {}) {
  const clientId = idOf(client);
  const doc = invoiceDoc(invoice, client);
  openSendFlow({
    ...doc,
    ...more,
    api: "/api/send-invoice-whatsapp",
    body: {
      invNo: doc.no,
      amount: `₹${invoiceTotal(invoice).toLocaleString("en-IN")}`,
      ...(clientId && { clientId }),
      ...(idOf(invoice) && { invoiceId: idOf(invoice) }),
    },
  });
}
