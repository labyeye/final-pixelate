import { pageOf, withMore } from "@/lib/page-of";
import { NextRequest, NextResponse } from "next/server";
import { creator } from "@/lib/created-by";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";
import { requireRole } from "@/lib/require-auth";
import { z } from "zod";
import { writeAuditLog } from "@/lib/audit";
import { ObjectId } from "mongodb";

const CreateInvoiceSchema = z.object({
  clientId: z.union([z.string(), z.number()]).optional(),
  projectId: z.union([z.string(), z.number()]).optional(),
  amount: z.coerce.number().finite().nonnegative(),
  discount: z.coerce.number().finite().nonnegative().optional(),
  tax: z.coerce.number().finite().nonnegative().optional(),
  status: z.string().optional().transform((value) => value?.toUpperCase()),
  dueDate: z.union([z.string(), z.date()]).optional(),
  issueDate: z.union([z.string(), z.date()]).optional(),
}).passthrough();

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "finance", "staff", "client"]);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(request.url);
    const decoded = auth.decoded as any;
    const role = String(decoded.role).toLowerCase();
    const clientId = role === "client"
      ? String(decoded.clientId || "")
      : searchParams.get("clientId");
    if (role === "client" && !clientId) {
      return NextResponse.json({ error: "Client account is not linked" }, { status: 403 });
    }
    const status = searchParams.get("status");

    const query: any = {};
    if (clientId) {
      const clientIds: Array<string | ObjectId> = [clientId];
      if (ObjectId.isValid(clientId)) clientIds.push(new ObjectId(clientId));
      query.clientId = { $in: clientIds };
    }
    if (status) query.status = status.toUpperCase();

    const col = await svc.getCollection("invoices");
    const { skip, limit } = pageOf(request);
    const invoices = await col.find(query).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).toArray();

    return withMore(NextResponse.json(invoices, {
      headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" },
    }), invoices.length, limit);
  } catch (error: any) {
    console.error("Error fetching invoices:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch invoices" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "finance"]);
  if (auth.error) return auth.error;
  try {
    const parsed = CreateInvoiceSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid invoice payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const invoiceData = parsed.data;
    const created = await svc.createInvoice({ ...invoiceData, ...(await creator(auth)) });
    await writeAuditLog({
      actorId: String((auth.decoded as any).id),
      action: "create",
      entityType: "invoice",
      entityId: String(created._id || created.id),
      after: created,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    console.error("Error creating invoice:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create invoice" },
      { status: 500 },
    );
  }
}
