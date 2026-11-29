"use client";

import { ProductInsights } from "@/components/product-insights";

export default function Page() {
  return <ProductInsights product="gym" title="Nest Gym" invoicesApi="/api/nestgym-invoices" />;
}
