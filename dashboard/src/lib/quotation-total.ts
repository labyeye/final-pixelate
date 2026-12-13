/**
 * Priced rows of a quotation. Prices live in the Pricing Breakdown (lineItems);
 * older quotations priced their services instead, so those are the fallback.
 */
export function priceRows(q: any): { name: string; amount: number }[] {
  const lines = (q?.lineItems || [])
    .map((l: any) => ({ name: String(l?.name || "").trim() || "Project cost", amount: Number(l?.total) || 0 }))
    .filter((r: any) => r.amount > 0);
  if (lines.length) return lines;
  return (q?.services || [])
    .map((s: any) => ({ name: String(s?.serviceName || "Service"), amount: (Number(s?.price) || 0) * (Number(s?.qty) || 1) }))
    .filter((r: any) => r.amount > 0);
}

export const quotationTotal = (q: any): number => priceRows(q).reduce((sum, r) => sum + r.amount, 0);
