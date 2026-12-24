"use client";

import { useState } from "react";
import { ProductAdoption } from "@/components/product-adoption";
import { ProductFeatures } from "@/components/product-features";
import { ProductOverview } from "@/components/product-overview";
import { ProductMetrics } from "@/components/product-metrics";

const TABS = { overview: "Overview", adoption: "Usage & adoption", features: "Accounts & features", live: "Live & technical" };

export default function Page() {
  const [tab, setTab] = useState<keyof typeof TABS>("overview");
  return (
    <div>
      <div className="flex flex-wrap gap-2 px-6 md:px-8 pt-6">
        {(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t}
            className={`border-2 border-black rounded-lg px-4 py-2 text-sm font-black ${tab === t ? "bg-black text-white" : "bg-white"}`}>{TABS[t]}</button>
        ))}
      </div>
      {tab === "overview" && <ProductOverview title="Nest HR" />}
      {tab === "adoption" && <ProductAdoption title="Nest HR" />}
      {tab === "features" && <ProductFeatures title="Nest HR" />}
      {tab === "live" && <ProductMetrics product="hrms" title="Nest HR" />}
    </div>
  );
}
