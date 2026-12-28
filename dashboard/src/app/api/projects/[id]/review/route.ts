import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { requireAuth } from "@/lib/require-auth";
import { logProjectAction, resolveActor } from "@/lib/action-logger";
import { tellClient, type StageTemplate } from "@/lib/wa-text";
import { FREE_REVISIONS, raiseFinalInvoice } from "@/lib/project-review";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// staff:  { action: "send", testUrl }        client: { action: "approve" } | { action: "changes", note }
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  const me = auth.decoded as any;
  const isClient = me.role === "client";
  const { id } = await params;
  if (!ObjectId.isValid(id)) return bad("Not found", 404);
  const db = await getDb();
  const col = db.collection("projects");
  const _id = new ObjectId(id);
  const project: any = await col.findOne({ _id });
  if (!project || (isClient && String(project.clientId) !== String(me.clientId))) return bad("Not found", 404);
  const { action, testUrl, note } = await req.json().catch(() => ({}));
  const clientId = String(project.clientId || "");

  let details: string;
  let message = "";
  let invoiceNo = "";
  let template: StageTemplate | undefined;
  let vars: string[] = [];
  if (action === "send" && !isClient) {
    const url = String(testUrl || "").trim();
    if (!/^https?:\/\/\S+$/i.test(url)) return bad("Enter the full test link, starting with https://");
    await col.updateOne({ _id }, { $set: { status: "TESTING", testStatus: "WAITING", testUrl: url, updatedAt: new Date() } });
    details = `Sent for client testing: ${url}`;
    template = "ready_for_testing";
    vars = [project.title, url];
    message = `Your project "${project.title}" is ready for testing 🧪\n\n${url}\n\nPlease check it, then log in to your client dashboard to approve it or ask for changes.\n\n— Pixelate Nest`;
  } else if (action === "approve" && isClient) {
    const r = await col.updateOne({ _id, testStatus: "WAITING" }, { $set: { testStatus: "APPROVED", clientApprovedAt: new Date(), updatedAt: new Date() } });
    if (!r.modifiedCount) return bad("Nothing is waiting for your approval", 409);
    invoiceNo = await raiseFinalInvoice(project).catch((e) => (console.error("[review] final invoice failed:", e), ""));
    if (invoiceNo) { template = "project_approved"; vars = [project.title]; }
    details = `Client approved testing${invoiceNo ? `; final invoice ${invoiceNo} raised` : ""}`;
    message = `Thank you for approving "${project.title}" 🎉${invoiceNo ? `\n\nYour final invoice ${invoiceNo} is in your client dashboard. We hand everything over once it is paid.` : ""}\n\n— Pixelate Nest`;
  } else if (action === "changes" && isClient) {
    const text = String(note || "").trim().slice(0, 2000);
    if (!text) return bad("Write what needs to change");
    const allowed = FREE_REVISIONS + Number(project.extraRevisions || 0);
    if ((project.revisions?.length || 0) >= allowed)
      return bad("Your free revisions are used up. Please contact us so we can quote the extra changes.", 409);
    const r = await col.updateOne(
      // the second condition stops two quick clicks from going past the limit
      { _id, testStatus: "WAITING", [`revisions.${allowed - 1}`]: { $exists: false } },
      { $set: { testStatus: "CHANGES", status: "IN PROGRESS", updatedAt: new Date() }, $push: { revisions: { note: text, at: new Date() } } as any },
    );
    if (!r.modifiedCount) return bad("Nothing is waiting for your feedback", 409);
    const round = (project.revisions?.length || 0) + 1;
    template = "changes_noted"; vars = [project.title];
    details = `Client asked for changes (round ${round}${round > FREE_REVISIONS ? ", paid extra revision" : ""}): ${text}`;
    message = `We have noted your changes for "${project.title}" (revision ${round}).\n\n— Pixelate Nest`;
  } else {
    return bad("Not allowed", 403);
  }

  await logProjectAction(db, {
    projectId: id,
    projectTitle: project.title,
    clientId,
    clientName: project.clientName,
    action: "status_changed",
    mode: "manual",
    actor: await resolveActor(db, auth.decoded),
    details,
  }).catch((e) => console.error("[review] log failed:", e));
  const notified = message ? await tellClient(clientId, message, template, vars).catch(() => false) : false;
  return NextResponse.json({ ok: true, notified, invoiceNo });
}
