// Quotations and invoices are sent from several pages; the details live here once.
import { createElement } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { openSendFlow } from "@/lib/send-flow";
import { quotationTotal } from "@/lib/quotation-total";

const idOf = (x: any) => String(x?._id ?? x?.id ?? "");
const safeName = (s: string) => s.replace(/[/\\:*?"<>|\s]+/g, "-").replace(/-{2,}/g, "-").replace(/^-|-$/g, "");

export function sendQuotation(quote: any, client: any, saved?: string) {
  const id = idOf(quote);
  openSendFlow({
    what: "Quotation",
    no: quote.quoteId,
    saved,
    client: { name: client?.businessName || client?.name || quote.clientName || "Client", phone: client?.phone || client?.whatsapp },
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

export function sendInvoice(invoice: any, client: any, more: { saved?: string; onSent?: () => void; onOptIn?: () => void } = {}) {
  const no = String(invoice.invoiceNo ?? invoice.id ?? "invoice");
  const name = client?.name ?? invoice.clientName ?? invoice.client ?? "Client";
  const clientId = idOf(client);
  openSendFlow({
    what: "Invoice",
    no,
    ...more,
    client: { name, phone: client?.phone || client?.whatsapp || invoice.clientPhone || invoice.phone, id: clientId },
    makePdf: async () => {
      const [{ pdf }, { InvoicePDFDocument }] = await Promise.all([import("@react-pdf/renderer"), import("@/components/invoices/invoice-pdf-document")]);
      // the document component returns a <Document>, which pdf() cannot tell from its type
      const blob = await pdf(createElement(InvoicePDFDocument, { invoice, client }) as any).toBlob();
      return { blob, filename: `Invoice-${safeName(name)}-${safeName(no)}.pdf` };
    },
    api: "/api/send-invoice-whatsapp",
    body: {
      invNo: no,
      amount: `₹${invoiceTotal(invoice).toLocaleString("en-IN")}`,
      ...(clientId && { clientId }),
      ...(idOf(invoice) && { invoiceId: idOf(invoice) }),
    },
  });
}
