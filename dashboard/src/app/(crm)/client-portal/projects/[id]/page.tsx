"use client";
import { PageSkeleton } from "@/components/ui/skeletons";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api-fetch";
import { ProofUpload } from "@/components/payments/proof-upload";
import { ProjectReview } from "@/components/projects/project-review";
import { ProjectFiles } from "@/components/projects/project-files";

const rs = (n: number) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const list = (url: string) => apiFetch(url).then((r) => (r.ok ? r.json() : []));

/** Everything a client needs for one project: stage, what's waiting on them, money, testing, files. */
export default function ClientProjectPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<{ project?: any; invoices: any[]; quote?: any } | null>(null);

  useEffect(() => {
    (async () => {
      const [projects, invoices, quotes] = await Promise.all([list("/api/projects"), list("/api/invoices"), list("/api/quotations")]);
      const project = projects.find((p: any) => String(p._id ?? p.id) === id);
      setData({
        project,
        invoices: invoices.filter((i: any) => String(i.projectId) === id),
        quote: quotes.find((q: any) => String(q._id) === String(project?.quotationId)),
      });
    })().catch(() => setData({ invoices: [] }));
  }, [id]);

  if (!data) return <PageSkeleton />;
  const { project, invoices, quote } = data;
  if (!project) return <p>Project not found. <Link className="underline" href="/client-portal">Back</Link></p>;

  const total = Number(project.amount || 0);
  const paid = invoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const unpaid = invoices.filter((i) => String(i.status).toUpperCase() !== "PAID");
  const status = String(project.status || "BACKLOG").toUpperCase();
  const steps = ["Confirmed", "Development", "Testing", "Delivered"];
  const step = status === "COMPLETED" ? 3 : status === "TESTING" || project.testStatus === "APPROVED" ? 2 : status === "IN PROGRESS" ? 1 : 0;
  const todo = [
    unpaid.length && `Pay ${unpaid.map((i) => i.invoiceNo).join(", ")} and upload the payment screenshot.`,
    project.testStatus === "WAITING" && "Test your project, then approve it or ask for changes.",
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-5 font-headline max-w-3xl">
      <Link className="text-sm font-bold underline" href="/client/projects">← All projects</Link>
      <h1 className="text-3xl font-black tracking-tighter">{project.title}</h1>

      <ol className="grid grid-cols-4 gap-1 text-center text-xs font-bold">
        {steps.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className={`border-2 border-black py-2 ${i <= step ? "bg-black text-white" : "bg-white"}`}>{s}</li>
        ))}
      </ol>

      <div className="border-2 border-black bg-amber-50 p-4 text-sm">
        <p className="font-black">Waiting for you</p>
        {todo.length ? todo.map((t) => <p key={t}>• {t}</p>) : <p>Nothing right now.</p>}
      </div>

      <div className="border-2 border-black p-4 space-y-3 text-sm bg-white">
        <p className="font-black">Payments {total > 0 && <span className="font-bold">— {rs(paid)} paid of {rs(total)}</span>}</p>
        {quote && <p>Quotation <span className="font-mono">{quote.quoteId}</span>: {String(quote.status || "").toLowerCase()}</p>}
        {!invoices.length && <p>No invoices yet.</p>}
        {invoices.map((inv) => (
          <div key={String(inv._id)} className="flex flex-wrap items-center gap-2 border-t pt-2">
            <span className="font-mono text-xs">{inv.invoiceNo}</span>
            <span className="font-bold">{rs(Number(inv.amount || 0) + Number(inv.tax || 0))}</span>
            <span className="text-xs">{String(inv.status || "").toLowerCase()}</span>
            <span className="ml-auto"><ProofUpload invoice={inv} /></span>
          </div>
        ))}
      </div>

      <ProjectReview project={project} client />
      <ProjectFiles projectId={id} client />
      <Link className="inline-block border-2 border-black px-4 py-2 text-sm font-bold" href="/client/support">Need help? Raise a support ticket</Link>
    </div>
  );
}
