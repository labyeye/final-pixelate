/**
 * Priced rows of a quotation. Prices live in the Pricing Breakdown (lineItems);
 * older quotations priced their services instead, so those are the fallback.
 */
export function priceRows(q: any): { name: string; amount: number }[] {
  const lines = (q?.lineItems || [])
    .map((l: any) => ({ name: (String(l?.name || "").trim() || "Project cost") + (Number(l?.qty) > 1 ? ` × ${l.qty}` : ""), amount: Number(l?.total) || 0 }))
    .filter((r: any) => r.amount > 0);
  if (lines.length) return lines;
  return (q?.services || [])
    .map((s: any) => ({ name: String(s?.serviceName || "Service"), amount: (Number(s?.price) || 0) * (Number(s?.qty) || 1) }))
    .filter((r: any) => r.amount > 0);
}

export const quotationTotal = (q: any): number => priceRows(q).reduce((sum, r) => sum + r.amount, 0);

/** Price × qty plus tax, rounded to paise. Blank or half-typed inputs count as 0. */
export const lineTotal = (l: any): number =>
  Math.round((Number(l?.qty) || 0) * (Number(l?.unitPrice) || 0) * (100 + (Number(l?.tax) || 0))) / 100;

const asText = (v: any): string => (Array.isArray(v) ? v.join("\n") : String(v || "")).trim();

/** The "Additional Information" blocks of a quotation, in print order. Empty ones are left out. */
export function extraInfo(q: any): { label: string; text: string }[] {
  const valid = q?.validUntil ? new Date(q.validUntil) : null;
  return [
    { label: "Valid Until", text: valid && !isNaN(+valid) ? valid.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }) : "" },
    { label: "Payment Terms", text: asText(q?.paymentTerms) },
    { label: "Not Included", text: asText(q?.outOfScope) },
    { label: "Notes", text: asText(q?.notes) },
  ].filter((b) => b.text);
}
