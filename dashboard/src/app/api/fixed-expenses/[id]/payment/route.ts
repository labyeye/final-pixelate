import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import * as svc from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";
import { logger, withApiLogging } from "@/lib/logger";

type RouteContext = { params: Promise<{ id: string }> };

export const POST = withApiLogging("fixed-expenses:payment", async function POST(request: Request, { params }: RouteContext) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid fixed expense id" }, { status: 400 });
    }
    const body = await request.json();
    const month = String(body.month || "").trim(); // "YYYY-MM"
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return NextResponse.json(
        { error: "month must be in YYYY-MM format" },
        { status: 400 },
      );
    }
    const status: "paid" | "pending" = body.status === "paid" ? "paid" : "pending";

    const fixedExpensesCol = await svc.getCollection("fixedExpenses");
    const expensesCol = await svc.getCollection("expenses");

    const fixedExpense = await svc.findById("fixedExpenses", id);
    if (!fixedExpense) {
      return NextResponse.json({ error: "Fixed expense not found" }, { status: 404 });
    }

    const payments: any[] = Array.isArray(fixedExpense.payments)
      ? [...fixedExpense.payments]
      : [];
    const existingIdx = payments.findIndex((p: any) => p.month === month);
    const existing = existingIdx >= 0 ? payments[existingIdx] : null;
    const existingExpenseId = existing?.expenseId || null;

    const invoiceUrl: string | null =
      "invoiceUrl" in body
        ? body.invoiceUrl || null
        : existing?.invoiceUrl || null;
    const invoiceName: string =
      "invoiceName" in body
        ? String(body.invoiceName || "").trim()
        : String(existing?.invoiceName || "").trim();
    const invoiceNumber: string =
      "invoiceNumber" in body
        ? String(body.invoiceNumber || "").trim()
        : String(existing?.invoiceNumber || "").trim();
    const transactionId: string =
      "transactionId" in body
        ? String(body.transactionId || "").trim()
        : String(existing?.transactionId || "").trim();
    const paymentMethod: string =
      "paymentMethod" in body
        ? String(body.paymentMethod || "").trim()
        : String(existing?.paymentMethod || fixedExpense.paymentMethod || "").trim();
    const paymentAccount: string =
      "paymentAccount" in body
        ? String(body.paymentAccount || "").trim()
        : String(existing?.paymentAccount || "").trim();
    const note: string =
      "note" in body
        ? String(body.note || "").trim()
        : String(existing?.note || fixedExpense.note || "").trim();
    const amount: number =
      body.amount !== undefined && body.amount !== "" && Number.isFinite(Number(body.amount))
        ? Number(body.amount)
        : Number(existing?.amount ?? fixedExpense.amount ?? 0);

    const paidDate: string | null =
      status === "paid"
        ? typeof body.paidDate === "string" && /^\d{4}-\d{2}-\d{2}/.test(body.paidDate)
          ? body.paidDate.slice(0, 10)
          : existing?.paidDate
            ? String(existing.paidDate).slice(0, 10)
            : `${month}-01`
        : null;

    let expenseId: string | null = existingExpenseId || null;

    if (status === "paid") {
      const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleString("default", {
        month: "long",
        year: "numeric",
      });
      const referenceParts = [
        invoiceNumber ? `Inv: ${invoiceNumber}` : "",
        transactionId ? `Txn: ${transactionId}` : "",
      ].filter(Boolean);
      const expenseDoc = {
        title: `${fixedExpense.title} (${monthLabel})`,
        amount,
        category: fixedExpense.category || "miscellaneous",
        paymentMethod: paymentMethod || fixedExpense.paymentMethod || "",
        paymentAccount,
        status: "paid",
        vendor: fixedExpense.vendor || "",
        reference: referenceParts.length
          ? referenceParts.join(" · ")
          : `Fixed - ${monthLabel}`,
        invoiceNumber,
        transactionId,
        date: paidDate || `${month}-01`,
        note,
        photo: fixedExpense.logo || "",
        billUrl: invoiceUrl || undefined,
        fixedExpenseId: String(id),
        fixedExpenseMonth: month,
        isFixedExpense: true,
        updatedAt: new Date(),
      };

      if (existingExpenseId && ObjectId.isValid(existingExpenseId)) {
        await expensesCol.updateOne(
          { _id: new ObjectId(existingExpenseId) },
          { $set: expenseDoc },
        );
        expenseId = existingExpenseId;
      } else {
        const res = await expensesCol.insertOne({
          ...expenseDoc,
          createdAt: new Date(),
        });
        expenseId = res.insertedId.toString();
      }
    } else if (existingExpenseId && ObjectId.isValid(existingExpenseId)) {
      await svc.softDeleteById("expenses", existingExpenseId);
      expenseId = null;
    }

    const paymentEntry = {
      month,
      status,
      amount,
      invoiceUrl,
      invoiceName,
      invoiceNumber,
      transactionId,
      paymentMethod,
      paymentAccount,
      paidDate,
      note,
      expenseId,
      updatedAt: new Date(),
    };

    if (existingIdx >= 0) {
      payments[existingIdx] = paymentEntry;
    } else {
      payments.push(paymentEntry);
    }

    payments.sort((a, b) => String(b.month).localeCompare(String(a.month)));

    await fixedExpensesCol.updateOne(
      { _id: new ObjectId(id) },
      { $set: { payments, updatedAt: new Date() } },
    );

    const updated = await svc.findById("fixedExpenses", id);
    logger.info("fixed-expenses:payment", "saved", {
      userId: String((auth.decoded as any)?.id || (auth.decoded as any)?.sub || ""),
      meta: { id, month, status, amount, hasInvoice: Boolean(invoiceUrl), hasTxn: Boolean(transactionId) },
    });
    return NextResponse.json(updated);
  } catch (e: any) {
    logger.error("fixed-expenses:payment", "save_failed", { error: e });
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
});

export const DELETE = withApiLogging("fixed-expenses:payment", async function DELETE(request: Request, { params }: RouteContext) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid fixed expense id" }, { status: 400 });
    }
    const { searchParams } = new URL(request.url);
    const month = String(searchParams.get("month") || "").trim();
    if (!month) {
      return NextResponse.json({ error: "month query param is required" }, { status: 400 });
    }

    const fixedExpensesCol = await svc.getCollection("fixedExpenses");
    const fixedExpense = await svc.findById("fixedExpenses", id);
    if (!fixedExpense) {
      return NextResponse.json({ error: "Fixed expense not found" }, { status: 404 });
    }

    const payments: any[] = Array.isArray(fixedExpense.payments)
      ? fixedExpense.payments
      : [];
    const target = payments.find((p: any) => p.month === month);
    if (target?.expenseId && ObjectId.isValid(target.expenseId)) {
      await svc.softDeleteById("expenses", target.expenseId);
    }

    const nextPayments = payments.filter((p: any) => p.month !== month);
    await fixedExpensesCol.updateOne(
      { _id: new ObjectId(id) },
      { $set: { payments: nextPayments, updatedAt: new Date() } },
    );

    const updated = await svc.findById("fixedExpenses", id);
    logger.info("fixed-expenses:payment", "deleted", {
      userId: String((auth.decoded as any)?.id || (auth.decoded as any)?.sub || ""),
      meta: { id, month },
    });
    return NextResponse.json(updated);
  } catch (e: any) {
    logger.error("fixed-expenses:payment", "delete_failed", { error: e });
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500 },
    );
  }
});
