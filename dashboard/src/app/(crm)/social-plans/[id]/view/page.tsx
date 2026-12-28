"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Edit, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeletons";
import { PlanDocument } from "@/components/social-plans/plan-document";
import { apiFetch } from "@/lib/api-fetch";
import type { AgencySettings, Client } from "@/lib/quotation-models";
import type { SocialPlan } from "@/lib/social-plan";

export default function SocialPlanViewPage() {
  const id = useParams().id as string;
  const router = useRouter();
  const [plan, setPlan] = useState<SocialPlan | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [settings, setSettings] = useState<AgencySettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [planRes, settingsRes] = await Promise.all([apiFetch(`/api/social-plans/${id}`), apiFetch("/api/settings")]);
        if (!planRes.ok) return;
        const data: SocialPlan = await planRes.json();
        if (settingsRes.ok) setSettings(await settingsRes.json());
        const clientRes = await apiFetch(`/api/clients/${data.clientId}`);
        if (clientRes.ok) setClient(await clientRes.json());
        setPlan(data);
      } catch (error) {
        console.error("Error loading social plan:", error);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return <PageSkeleton />;
  if (!plan) return <div className="py-24 text-center text-lg font-bold text-red-600">This plan could not be loaded.</div>;

  return (
    <>
      <div className="print:hidden mb-4 flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => router.push("/social-plans")}>
          <ArrowLeft className="mr-2 h-4 w-4" /> All plans
        </Button>
        <Button variant="outline" className="ml-auto" onClick={() => router.push(`/social-plans/create?edit=${id}`)}>
          <Edit className="mr-2 h-4 w-4" /> Edit
        </Button>
        <Button onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" /> Print / Download PDF
        </Button>
      </div>
      <div className="overflow-x-auto border-2 border-black print:overflow-visible print:border-0">
        <PlanDocument plan={plan} client={client} settings={settings} />
      </div>
    </>
  );
}
