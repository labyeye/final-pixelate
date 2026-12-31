"use client";

import { ProductInsights } from "@/components/product-insights";

export default function Page() {
  return <ProductInsights product="care" title="Nest Doc" invoicesApi="/api/product-crm/care/invoices" />;
}
