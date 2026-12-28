"use client";

import { useState } from "react";
import type { ReportProduct } from "@/lib/product-words";
import { ProductAdoption } from "@/components/product-adoption";
import { ProductFeatures } from "@/components/product-features";
import { ProductOverview } from "@/components/product-overview";
import { ProductMetrics } from "@/components/product-metrics";

const TABS = { overview: "Overview", adoption: "Usage & adoption", features: "Accounts & features", live: "Live & technical" };

export function ProductReports({ product, title }: { product: ReportProduct; title: string }) {
  const [tab, setTab] = useState<keyof typeof TABS>("overview");
  return (
    <div>
      <div className="flex flex-wrap gap-2 px-6 md:px-8 pt-6">
        {(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t}
            className={`border-2 border-black rounded-lg px-4 py-2 text-sm font-black ${tab === t ? "bg-black text-white" : "bg-white"}`}>{TABS[t]}</button>
        ))}
      </div>
      {tab === "overview" && <ProductOverview product={product} title={title} />}
      {tab === "adoption" && <ProductAdoption product={product} title={title} />}
      {tab === "features" && <ProductFeatures product={product} title={title} />}
      {tab === "live" && <ProductMetrics product={product} title={title} />}
    </div>
  );
}
