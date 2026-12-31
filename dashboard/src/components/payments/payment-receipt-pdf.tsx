import React from "react";
import {
  InvoicePDFDocument,
  type ReceiptInfo,
} from "@/components/invoices/invoice-pdf-document";

export interface PaymentReceiptData extends ReceiptInfo {
  clientName: string;
  clientAddress?: string;
  clientPhone?: string;
  invoiceNo: string;
  projectTitle?: string;
  invoiceTotal?: number;
  balanceDue?: number;
  invoiceStatus?: string;
  /** The saved invoice and client: they fill in the items, tax, email and GSTIN. */
  invoice?: any;
  client?: any;
}

/** Payment receipt: the invoice sheet with this payment on it, so both always share one design. */
export function PaymentReceiptPDFDocument({
  data,
}: {
  data: PaymentReceiptData;
}) {
  const total = data.invoiceTotal ?? data.amount;
  const invoice = {
    // without the saved invoice, print one line from the totals we were given
    ...(data.invoice ?? {
      amount: total,
      paidAmount: total - (data.balanceDue ?? 0),
    }),
    invoiceNo: data.invoiceNo,
    projectTitle: data.projectTitle,
    clientName: data.clientName,
    clientPhone: data.invoice?.clientPhone || data.clientPhone,
    clientAddress: data.invoice?.clientAddress || data.clientAddress,
  };
  return (
    <InvoicePDFDocument invoice={invoice} client={data.client} receipt={data} />
  );
}
