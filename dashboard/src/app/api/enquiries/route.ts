import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { ObjectId } from "mongodb";
import { requireRole } from "@/lib/require-auth";
import { z } from "zod";
import nodemailer from "nodemailer";
import crypto from "crypto";
import { checkEnquiryRateLimit } from "@/lib/enquiry-rate-limiter";

const EnquirySchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().trim().optional(),
  company: z.string().trim().optional(),
  message: z.string().trim().optional(),
  budget: z.union([z.string(), z.number()]).optional(),
  source: z.string().optional(),
}).passthrough();

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: CORS });
}

export async function GET(request: Request) {
  const auth = requireRole(request, ["admin", "staff", "sales"]);
  if (auth.error) return auth.error;
  try {
    const col = await svc.getCollection("enquiries");
    const items = await col.find().sort({ createdAt: -1 }).toArray();
    return NextResponse.json(items, { headers: CORS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
    );
  }
}

export async function POST(request: Request) {
  try {
    const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const ip = request.headers.get("x-real-ip")?.trim() || forwardedFor || "unknown";
    const rateLimit = checkEnquiryRateLimit(crypto.createHash("sha256").update(ip).digest("hex"));
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many enquiries. Please try again later." },
        {
          status: 429,
          headers: { ...CORS, "Retry-After": String(rateLimit.retryAfterSecs) },
        },
      );
    }
    const parsed = EnquirySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid enquiry", details: parsed.error.flatten() }, { status: 400, headers: CORS });
    }
    const body = parsed.data;
    const col = await svc.getCollection("enquiries");

    const toInsert = {
      ...body,
      status: body.status || "pending",
      budget: body.budget || null,
      createdAt: new Date(),
    };
    const res = await col.insertOne(toInsert);
    let notificationStatus: "sent" | "not_configured" | "failed" = "sent";
    const EMAIL = process.env.EMAIL?.trim();
    const APP_PASSWORD = process.env.APP_PASSWORD;
    if (!EMAIL || !APP_PASSWORD) {
      notificationStatus = "not_configured";
      console.error("Enquiry saved, but notification email credentials are not configured.");
    } else {
      const escapeHtml = (value: unknown) =>
        String(value ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      const fields: Array<[string, unknown]> = [
        ["Name", body.name],
        ["Email", body.email],
        ["Phone", body.phone],
        ["Project type", body.projectType],
        ["Selected plan", body.selectedPlan],
        ["Budget", body.budget],
        ["Message", body.message],
      ];
      const html = `<h2>New website enquiry</h2><table>${fields
        .map(([label, value]) => `<tr><th align="left">${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`)
        .join("")}</table>`;
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: { user: EMAIL, pass: APP_PASSWORD },
        });
        await transporter.sendMail({
          from: EMAIL,
          to: EMAIL,
          subject: "New website enquiry",
          html,
          text: fields.map(([label, value]) => `${label}: ${String(value ?? "")}`).join("\n"),
        });
      } catch (error) {
        notificationStatus = "failed";
        console.error("Enquiry saved, but notification email failed:", error);
      }
    }
    return NextResponse.json(
      { ...toInsert, _id: res.insertedId, notificationStatus },
      { status: 201, headers: CORS },
    );
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
    );
  }
}

export async function PATCH(request: Request) {
  const auth = requireRole(request, ["admin", "staff", "sales"]);
  if (auth.error) return auth.error;
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id)
      return NextResponse.json(
        { error: "missing id" },
        { status: 400, headers: CORS },
      );
    const body = await request.json();
    const col = await svc.getCollection("enquiries");
    const updates: any = {};
    if (body.status) updates.status = body.status;
    if (body.budget !== undefined) updates.budget = body.budget;
    updates.updatedAt = new Date();
    const { acknowledged } = await col.updateOne(
      { _id: new ObjectId(id) },
      { $set: updates },
    );
    if (!acknowledged)
      return NextResponse.json(
        { error: "update failed" },
        { status: 500, headers: CORS },
      );
    const updated = await col.findOne({ _id: new ObjectId(id) });
    return NextResponse.json(updated, { headers: CORS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
    );
  }
}

export async function DELETE(request: Request) {
  const auth = requireRole(request, ["admin", "staff"]);
  if (auth.error) return auth.error;
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id)
      return NextResponse.json(
        { error: "missing id" },
        { status: 400, headers: CORS },
      );
    const ok = await svc.softDeleteById("enquiries", id);
    if (!ok)
      return NextResponse.json(
        { error: "delete failed" },
        { status: 500, headers: CORS },
      );
    return NextResponse.json({ success: true }, { headers: CORS });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || String(e) },
      { status: 500, headers: CORS },
    );
  }
}
