"use client";

import { ProductInsights } from "@/components/product-insights";

export default function Page() {
  return <ProductInsights product="hrms" title="Nest HR" invoicesApi="/api/nesthr-invoices" />;
}
