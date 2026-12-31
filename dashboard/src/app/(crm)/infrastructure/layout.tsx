"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { DashboardSkeleton } from "@/components/ui/skeletons";
import { InfraContext, when, type Data } from "@/components/hosting/infra";

const TABS = [["/infrastructure", "Insights"], ["/infrastructure/vms", "Virtual servers"], ["/infrastructure/storage", "Storage & backups"]];

export default function InfrastructureLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/infrastructure");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load");
      setData(json);
      setError("");
    } catch (e: any) {
      setError(e.message || "Could not load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    load();
    const timer = setInterval(load, 30_000);
    return () => clearInterval(timer);
  }, [isAdmin, load]);

  if (!isAdmin) return <p className="p-6 font-bold">Only admins can see the servers.</p>;

  return (
    <div className="space-y-6 font-headline">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Servers &amp; VPS</h1>
          <p className="text-muted-foreground">Live from Proxmox{data ? `, read ${when(data.at)}` : ""}, refreshed every 30 seconds. Nothing here can change a server.</p>
        </div>
        <Button onClick={load} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button>
      </header>
      <nav className="flex flex-wrap gap-2 border-b-2 border-black pb-2">
        {TABS.map(([href, label]) => {
          const on = href === "/infrastructure" ? path === href : path.startsWith(href);
          return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`border-2 border-black px-3 py-1.5 text-sm font-bold ${on ? "bg-black text-white" : "bg-white"}`}>{label}</Link>;
        })}
      </nav>
      {error && <p role="alert" className="border-2 border-red-600 bg-red-50 p-4 text-sm font-bold text-red-800">{error}{data ? " (showing the last good reading)" : ""}</p>}
      {data && data.warnings.length > 0 && <ul className="border-2 border-amber-500 bg-amber-50 p-4 text-sm text-amber-900">{data.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>}
      {!data ? !error && <DashboardSkeleton /> : <InfraContext.Provider value={{ data, load }}>{children}</InfraContext.Provider>}
    </div>
  );
}
