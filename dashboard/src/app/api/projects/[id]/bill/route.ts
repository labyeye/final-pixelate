import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";
import { priceRows } from "@/lib/quotation-total";

/** What has to be billed for a project: quoted prices, finished tasks (price left to fill) and, as minus lines, what is already billed. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(request, ["admin", "staff", "sales"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const project: any = await svc.findById("projects", id);
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const quote: any = project.quotationId ? await svc.findById("quotations", String(project.quotationId)) : null;
  let items = quote ? priceRows(quote).map((r) => ({ description: r.name, rate: r.amount })) : [];
  if (!items.length) items = [{ description: String(project.title || "Project work"), rate: Number(project.amount) || 0 }];

  const tasks = await (await svc.getCollection("tasks"))
    .find({ projectId: id, deletedAt: { $exists: false }, status: { $regex: /^(done|completed)$/i } })
    .toArray();
  for (const t of tasks) if (t.title) items.push({ description: String(t.title), rate: 0 });

  const billed = await (await svc.getCollection("invoices"))
    .find({ projectId: id, deletedAt: { $exists: false }, status: { $not: /^cancel/i } })
    .toArray();
  for (const inv of billed) {
    const amount = Number(inv.amount) || 0;
    if (amount > 0) items.push({ description: `Less: already billed (${inv.invoiceNo || "invoice"})`, rate: -amount });
  }
  return NextResponse.json({ items });
}
