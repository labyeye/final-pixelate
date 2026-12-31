"use client";

import { ProductInsights } from "@/components/product-insights";

export default function Page() {
  return <ProductInsights product="transport" title="Nest Transport" invoicesApi="/api/product-crm/transport/invoices" />;
}
