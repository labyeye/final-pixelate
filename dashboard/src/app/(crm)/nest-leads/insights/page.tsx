"use client";

import { ProductInsights } from "@/components/product-insights";

export default function Page() {
  return <ProductInsights product="leads" title="Nest Leads" invoicesApi="/api/nestleads-invoices" />;
}
