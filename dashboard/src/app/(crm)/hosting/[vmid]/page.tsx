"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, IndianRupee, Receipt, Wallet } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { formatCurrencyWeb } from "@/lib/currency";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlanDialog } from "@/components/hosting/plan-dialog";
import { UsageHistory } from "@/components/hosting/usage-history";
import { BILL_TONE, GREY, Meter, PlanTags, Tag, UsageMeters, Validity, day, makeInvoice, planView, size } from "@/components/hosting/ui";
import type { Infra } from "@/lib/proxmox";
import { ExistingInvoices } from "@/components/hosting/existing-invoices";
import type { VpsPlan } from "@/lib/vps-plan";
import { DashboardSkeleton } from "@/components/ui/skeletons";

type Data = Partial<Infra> & { plans: VpsPlan[] };
const BOX = "space-y-3 border-2 border-black bg-white p-4";

function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
      {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 break-words font-bold">{v || "Not added"}</dd></div>)}
    </dl>
  );
}

export default function HostingDetailsPage() {
  const vmid = Number(useParams().vmid);
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [data, setData] = useState<Data | null>(null);
  const [client, setClient] = useState<any>(null);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState(false);
  const [billing, setBilling] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/api/infrastructure");
      const json = await res.json();
      if (json.plans) setData(json); // sent even while Proxmox is down
      setError(res.ok ? "" : json.error || "Could not load");
    } catch {
      setError("Could not load");
    }
  }, []);
  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load, vmid]);

  const plan = data?.plans.find((p) => p.vmid === vmid);
  const clientId = plan?.clientId;
  useEffect(() => {
    if (clientId) apiFetch(`/api/clients/${clientId}`).then((r) => (r.ok ? r.json() : null)).then(setClient).catch(() => setClient(null));
  }, [clientId]);

  if (!isAdmin) return <p className="p-6 font-bold">Only admins can see hosting customers.</p>;
  const back = <Link href="/hosting" className="inline-flex items-center gap-1 text-sm font-bold hover:underline"><ArrowLeft className="h-4 w-4" />All hosting customers</Link>;
  if (!plan && !data && !error) return <div className="space-y-4">{back}<DashboardSkeleton charts={false} /></div>;
  if (!plan) return <div className="space-y-4">{back}<p className="py-12 text-center text-muted-foreground">{data ? "This hosting plan was not found." : error}</p></div>;

  const v = planView(plan, data?.guests);
  const { g } = v;
  const bills = (plan.bills ?? []);
  const live = bills.filter((b) => !["CANCELLED", "DELETED"].includes(b.status ?? ""));
  const billed = live.reduce((t, b) => t + (b.total ?? 0), 0);
  const paid = live.reduce((t, b) => t + (b.paid ?? 0), 0);
  const others = data!.plans.filter((p) => p.vmid !== vmid && clientId && p.clientId === clientId);
  const site = plan.website && (/^https?:\/\//i.test(plan.website) ? plan.website : `https://${plan.website}`);
  const phone = client?.whatsapp || client?.phone;
  const amount = (n: number, unit: string) => (n ? `${n} ${unit}` : "No limit");

  return (
    <div className="space-y-6">
      {back}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">{plan.clientName}</h1>
          <p className="text-muted-foreground">{plan.plan} for {plan.vmName}{v.linked && ` #${plan.vmid}`}</p>
          <div className="flex flex-wrap gap-2"><PlanTags v={v} known={!!data?.guests} /></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setEdit(true)}>Edit plan</Button>
          <Button disabled={billing || !plan.price} onClick={async () => { setBilling(true); if (await makeInvoice(plan)) await load(); setBilling(false); }}>{billing ? "Making…" : "Make next invoice"}</Button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={IndianRupee} label={`Price, ${plan.cycle}`} value={formatCurrencyWeb(plan.price, "summary")} />
        <StatCard icon={CalendarDays} iconVariant="secondary" label="Next bill" value={day(plan.renewsOn)} />
        <StatCard icon={Wallet} label="Received" value={formatCurrencyWeb(paid, "summary")} />
        <StatCard icon={Receipt} iconVariant="secondary" label="Still to receive" value={formatCurrencyWeb(Math.max(0, billed - paid), "summary")} />
      </div>

      <section className={BOX}>
        <h2 className="text-lg font-bold">Validity</h2>
        <Validity renewsOn={plan.renewsOn} cycle={plan.cycle} />
      </section>

      <ExistingInvoices plan={plan} onLinked={load} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={BOX}>
          <h2 className="text-lg font-bold">Plan</h2>
          <Facts rows={[
            ["Plan", plan.plan],
            ["Price", `${formatCurrencyWeb(plan.price, "summary")} + 18% GST, ${plan.cycle}`],
            ["vCPU", amount(plan.vcpu, "vCPU")],
            ["RAM", amount(plan.ramGB, "GB")],
            ["Disk", amount(plan.diskGB, "GB")],
            ["Data per month", amount(plan.transferGB, "GB")],
            ["Website", site && <a href={site} target="_blank" rel="noopener noreferrer" className="underline">{plan.website}</a>],
            ["Customer since", plan.startedOn && day(plan.startedOn)],
            ["Invoice", v.invoicing === "auto" ? "Made automatically, 7 days before the bill date" : v.invoicing === "paused" ? <span className="text-red-700">Automatic invoice paused, check the bill date and the server</span> : "Made by hand"],
          ]} />
          {plan.notes && <p className="whitespace-pre-wrap border-t pt-3 text-sm">{plan.notes}</p>}
        </section>

        <section className={BOX}>
          <h2 className="text-lg font-bold">Customer</h2>
          <Facts rows={[
            ["Name", clientId ? <Link href={`/clients/${clientId}`} className="underline">{plan.clientName}</Link> : plan.clientName],
            ["Contact person", client?.contactPerson || client?.name],
            ["Phone", phone && <a href={`tel:${phone}`} className="underline">{phone}</a>],
            ["Email", client?.email && <a href={`mailto:${client.email}`} className="underline">{client.email}</a>],
            ["Address", [client?.address, client?.city, client?.state, client?.pin].filter(Boolean).join(", ")],
            ["GST number", client?.gstNumber],
          ]} />
          {others.length > 0 && <p className="border-t pt-3 text-sm">Other plans: {others.map((p, i) => <span key={p.vmid}>{i > 0 && ", "}<Link href={`/hosting/${p.vmid}`} className="font-bold underline">{p.plan} for {p.vmName}</Link></span>)}</p>}
        </section>
      </div>

      <section className={BOX}>
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Server and usage</h2>{g && <Link href={`/infrastructure/vms/${vmid}`} className="text-sm font-bold underline">Full telemetry</Link>}</div>
        {!v.linked ? <p className="text-sm text-muted-foreground">This plan has no server linked, so usage cannot be shown. Choose the server in Edit plan.</p>
          : !g ? <p className="text-sm text-muted-foreground">{data?.guests ? "This VM is not on the server any more." : `Usage cannot be shown right now. ${error}`}</p> : (
          <>
            <UsageMeters v={v} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Meter label="CPU now" used={g.cpu} total={1} text={`${g.cores} vCPU`} />
              <Meter label="RAM now" used={g.mem} total={g.maxmem} />
            </div>
            <Facts rows={[
              ["IP address", g.ips.join(", ") || "Unknown"],
              ["Disk given", size(g.diskTotal)],
              ["Latest backup", !g.backups ? "Unknown" : g.backups[0] ? new Date(g.backups[0].time).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : <span className="text-red-700">No backup</span>],
            ]} />
            <div className="border-t pt-4"><UsageHistory vmid={vmid} /></div>
          </>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Invoices</h2><Link href="/invoicing" className="text-sm font-bold underline">Open Invoicing</Link></div>
        <div className="overflow-x-auto border-2 border-black bg-white">
          <Table>
            <TableHeader><TableRow><TableHead>Invoice</TableHead><TableHead>Period</TableHead><TableHead>Due</TableHead><TableHead className="text-right">Total with GST</TableHead><TableHead className="text-right">Received</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {!bills.length && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No invoice made from here yet.</TableCell></TableRow>}
              {bills.map((b) => (
                <TableRow key={b.from}>
                  <TableCell className="font-bold">{b.invoiceNo}</TableCell>
                  <TableCell>{day(b.from)} to {day(b.to)}</TableCell>
                  <TableCell>{day(b.due)}</TableCell>
                  <TableCell className="text-right tabular-nums">{b.status === "DELETED" ? "" : formatCurrencyWeb(b.total ?? 0)}</TableCell>
                  <TableCell className="text-right tabular-nums">{b.status === "DELETED" ? "" : formatCurrencyWeb(b.paid ?? 0)}</TableCell>
                  <TableCell><Tag tone={BILL_TONE[b.status ?? ""] ?? GREY}>{(b.status ?? "").toLowerCase()}</Tag></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      {edit && <PlanDialog vm={{ vmid, name: g?.name ?? plan.vmName }} plan={plan} known={data!.plans.map((p) => p.plan)}
        free={(data!.guests ?? []).filter((x) => !data!.plans.some((p) => p.vmid === x.vmid))}
        onClose={() => setEdit(false)}
        // no id = the plan was removed; another id = it moved to a server
        onSaved={(id) => { if (id === vmid) return load(); setData(null); router.replace(id ? `/hosting/${id}` : "/hosting"); }} />}
    </div>
  );
}
