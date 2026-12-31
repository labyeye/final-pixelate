"use client";

import { ProductInsights } from "@/components/product-insights";

export default function Page() {
  return <ProductInsights product="play" title="Nest Academy" invoicesApi="/api/product-crm/play/invoices" />;
}
