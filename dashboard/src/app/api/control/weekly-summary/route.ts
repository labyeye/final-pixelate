import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const [payments, projects, deals, tickets, milestones] = await Promise.all([
    svc.getCollection("payments").then((col) => col.find({ receivedAt: { $gte: weekAgo } }).toArray()),
    svc.getCollection("projects").then((col) => col.find({}).toArray()),
    svc.getCollection("deals").then((col) => col.find({ updatedAt: { $gte: weekAgo } }).toArray()),
    svc.getCollection("supportTickets").then((col) => col.find({ status: { $nin: ["resolved", "closed", "completed"] } }).toArray()),
    svc.getCollection("milestones").then((col) => col.find({ dueDate: { $lte: now }, status: { $nin: ["approved", "paid"] } }).toArray()),
  ]);
  const collections = {
    revenue: payments.reduce((sum: number, payment: any) => sum + Number(payment.amount || 0), 0),
    redProjects: projects.filter((project: any) => String(project.health).toLowerCase() === "red").length,
    wonDeals: deals.filter((deal: any) => String(deal.stage).toLowerCase() === "won").length,
    openTickets: tickets.length,
    overdueMilestones: milestones.length,
  };
  const lines = [
    `Weekly control summary - ${now.toISOString().slice(0, 10)}`,
    `Revenue collected: INR ${collections.revenue.toLocaleString("en-IN")}`,
    `Deals won: ${collections.wonDeals}`,
    `Red projects: ${collections.redProjects}`,
    `Overdue milestones: ${collections.overdueMilestones}`,
    `Open support tickets: ${collections.openTickets}`,
  ];
  const body = await request.json().catch(() => ({}));
  let emailed = false;
  if (body.email && process.env.EMAIL && process.env.APP_PASSWORD) {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.EMAIL, pass: process.env.APP_PASSWORD },
    });
    await transporter.sendMail({
      from: `"Pixelate Nest" <${process.env.EMAIL}>`,
      to: body.email,
      subject: `Weekly Founder Summary - ${now.toISOString().slice(0, 10)}`,
      text: lines.join("\n"),
    });
    emailed = true;
  }
  const notifications = await svc.getCollection("notifications");
  await notifications.insertOne({
    userId: String((auth.decoded as any).id),
    type: "weekly_summary",
    title: "Weekly control summary",
    link: "/dashboard",
    readAt: null,
    payload: collections,
    createdAt: now,
  });
  return NextResponse.json({ summary: collections, text: lines.join("\n"), emailed });
}
