"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileText, Send, Trash2, Eye, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreatedByCell, CreatedByHead } from "@/components/ui/created-by";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TableRowsSkeleton } from "@/components/ui/skeletons";
import { StatCard } from "@/components/ui/stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api-fetch";
import { cn } from "@/lib/utils";
import { PLAN_STATUSES, type SocialPlan, type SocialPlanStatus } from "@/lib/social-plan";
import { RowAction } from "@/components/ui/row-action";
import { trendOf } from "@/lib/trend";
import { askConfirm } from "@/lib/action-flow";

const LABEL: Record<SocialPlanStatus, string> = { DRAFT: "Draft", SENT: "Sent", APPROVED: "Approved", REJECTED: "Rejected" };
const COLOUR: Record<SocialPlanStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-800",
  SENT: "bg-yellow-100 text-yellow-800",
  APPROVED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
};

export default function SocialPlansPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const [plans, setPlans] = useState<SocialPlan[]>([]);
  const [clients, setClients] = useState<Record<string, string>>({});
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    (async () => {
      try {
        const [planRes, clientRes] = await Promise.all([apiFetch("/api/social-plans"), apiFetch("/api/clients")]);
        if (!planRes.ok) throw new Error(`Failed to fetch social plans: ${planRes.status}`);
        setPlans(await planRes.json());
        if (clientRes.ok) {
          const list: any[] = await clientRes.json();
          setClients(Object.fromEntries(list.map((c) => [String(c._id || c.id), c.businessName || c.name])));
        }
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
      }
    })();
  }, []);

  const setStatus = async (plan: SocialPlan, status: SocialPlanStatus) => {
    const apply = (s: SocialPlanStatus) => setPlans((all) => all.map((p) => (p._id === plan._id ? { ...p, status: s } : p)));
    apply(status);
    const res = await apiFetch(`/api/social-plans/${plan._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }).catch(() => null);
    if (!res?.ok) {
      apply(plan.status);
      toast({ title: "Status not saved", description: "Please try again.", variant: "destructive" });
    } else if (status === "APPROVED" && !plan.monthly) toast({ title: "Plan approved", description: "Now open Shoot Bookings and set its monthly shoots." });
  };

  const remove = async (plan: SocialPlan) => {
    if (!(await askConfirm("Move this plan to Trash?"))) return;
    const res = await apiFetch(`/api/social-plans/${plan._id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) setPlans((all) => all.filter((p) => p._id !== plan._id));
    else toast({ title: "Plan not deleted", description: "Please try again.", variant: "destructive" });
  };

  const count = (s: SocialPlanStatus) => plans.filter((p) => p.status === s).length;
  const columns = user?.role === "admin" ? 6 : 5;

  return (
    <div className="w-full space-y-6 font-headline">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Social Plans</h1>
          <p className="text-lg text-muted-foreground">Social media proposals for your clients.</p>
        </div>
        <Button size="lg" className="bg-[#F36F21] text-lg hover:bg-[#d85e1a]" onClick={() => router.push("/social-plans/create")}>
          New Social Plan
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={FileText} label="Total Plans" value={plans.length} trend={trendOf(plans)} sub="all plans" iconVariant="primary" loading={state === "loading"} />
        <StatCard icon={Send} label="Sent" value={count("SENT")} trend={trendOf(plans.filter((p) => p.status === "SENT"))} sub="waiting for client" iconVariant="secondary" loading={state === "loading"} />
        <StatCard icon={CheckCircle2} label="Approved" value={count("APPROVED")} trend={trendOf(plans.filter((p) => p.status === "APPROVED"))} sub="ready to start" iconVariant="primary" loading={state === "loading"} />
      </div>

      <div className="overflow-x-auto rounded-lg border-2 border-black">
        <Table>
          <TableHeader>
            <TableRow className="border-b-2 border-black bg-gray-50">
              <TableHead className="font-bold">Plan</TableHead>
              <TableHead className="font-bold">Client</TableHead>
              <TableHead className="font-bold">Date</TableHead>
              <TableHead className="font-bold">Status</TableHead>
              <CreatedByHead />
              <TableHead className="text-right font-bold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {state === "loading" && <TableRowsSkeleton cols={columns} />}
            {state !== "loading" && plans.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns} className="py-10 text-center text-muted-foreground">
                  {state === "error" ? "Plans could not be loaded. Refresh the page to try again." : "No plans yet. Create the first one to get started."}
                </TableCell>
              </TableRow>
            )}
            {plans.map((plan) => (
              <TableRow key={plan._id} className="border-b border-gray-200 hover:bg-orange-50">
                <TableCell className="py-4">
                  <div className="font-bold text-[#F36F21]">{plan.planId}</div>
                  <div className="text-sm font-semibold">{plan.title}</div>
                </TableCell>
                <TableCell className="font-bold">{clients[String(plan.clientId)] || "Client"}</TableCell>
                <TableCell className="whitespace-nowrap text-sm">
                  {new Date(plan.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                </TableCell>
                <TableCell>
                  <Select value={plan.status} onValueChange={(v) => setStatus(plan, v as SocialPlanStatus)}>
                    <SelectTrigger className={cn("h-9 w-[120px] text-xs font-semibold", COLOUR[plan.status])}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PLAN_STATUSES.map((s) => <SelectItem key={s} value={s}>{LABEL[s]}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </TableCell>
                <CreatedByCell row={plan} />
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <RowAction icon={Eye} label="View" onClick={() => router.push(`/social-plans/${plan._id}/view`)} />
                    <RowAction icon={Pencil} label="Edit" onClick={() => router.push(`/social-plans/create?edit=${plan._id}`)} />
                    {user?.role === "admin" && (
                      <RowAction icon={Trash2} label="Delete" tone="danger" onClick={() => remove(plan)} />
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
