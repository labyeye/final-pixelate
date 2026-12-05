export type CurrencyPrecision = "summary" | "accounting";

export function formatCurrency(v: number) {
  const formatted = (v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `Rs. ${formatted}`;
}

export function formatCurrencyWeb(
  v: number,
  precision: CurrencyPrecision = "accounting",
) {
  if (!Number.isFinite(v)) return "—";

  const fractionDigits = precision === "summary" ? 0 : 2;
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(Math.abs(v));
  return `${v < 0 ? "-" : ""}₹${formatted}`;
}
