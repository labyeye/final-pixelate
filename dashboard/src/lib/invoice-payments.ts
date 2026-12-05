export interface InvoicePaymentSummary {
  total: number;
  paid: number;
  due: number;
}

interface InvoicePaymentRecord {
  amount?: number | string | null;
  discount?: number | string | null;
  tax?: number | string | null;
  applyGst?: boolean;
  gstPercent?: number | string | null;
  paidAmount?: number | string | null;
  paymentHistory?: Array<{ amount?: number | string | null }>;
  status?: string | null;
}

function finiteAmount(value: number | string | null | undefined) {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) ? amount : 0;
}

export function getInvoicePaymentSummary(
  invoice: InvoicePaymentRecord,
): InvoicePaymentSummary {
  const taxable = Math.max(
    0,
    finiteAmount(invoice.amount) - finiteAmount(invoice.discount),
  );
  const tax =
    invoice.tax != null
      ? finiteAmount(invoice.tax)
      : invoice.applyGst
        ? (taxable * (finiteAmount(invoice.gstPercent) || 18)) / 100
        : 0;
  const total = taxable + tax;
  const paymentHistoryTotal = (invoice.paymentHistory ?? []).reduce(
    (sum, payment) => sum + finiteAmount(payment.amount),
    0,
  );
  const recordedPaid = finiteAmount(invoice.paidAmount);
  const paid =
    invoice.paidAmount != null &&
    (recordedPaid > 0 || paymentHistoryTotal === 0)
      ? recordedPaid
      : paymentHistoryTotal > 0
        ? paymentHistoryTotal
        : invoice.status?.toUpperCase() === "PAID"
          ? total
          : 0;
  const isCancelled = ["CANCELLED", "CANCELED"].includes(
    invoice.status?.toUpperCase() ?? "",
  );

  return {
    total,
    paid,
    due: isCancelled ? 0 : Math.max(0, total - paid),
  };
}
