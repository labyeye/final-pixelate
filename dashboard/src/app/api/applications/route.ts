import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { requireRole } from "@/lib/require-auth";
import { z } from "zod";
import crypto from "crypto";
import { checkEnquiryRateLimit } from "@/lib/enquiry-rate-limiter";
import { notifyNewApplication } from "@/lib/application-notify";
import { MAX_RESUME_BYTES, deleteResume, parseResume, saveResume } from "@/lib/application-resume";

const text = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || undefined);
// These become links in the dashboard, so only http(s) is kept.
const link = text(500).transform((v) => {
  if (!v) return undefined;
  const url = /^[a-z][a-z\d+.-]*:/i.test(v) ? v : `https://${v}`;
  return /^https?:\/\//i.test(url) ? url : undefined;
});

// The form is public and its confirmation goes to whatever address is typed in,
// so the name must not be able to carry a link or extra lines.
const ApplicationSchema = z.object({
  jobId: z.string().refine((v) => ObjectId.isValid(v), "Invalid job"),
  name: z.string().trim().min(1).max(80).refine((v) => !/[\r\n<>]|:\/\/|www\./i.test(v), "Invalid name"),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().trim().max(30).refine((v) => v.replace(/\D/g, "").length >= 10, "Invalid phone number"),
  coverLetter: text(5000),
  portfolioUrl: link,
  linkedinUrl: link,
  resumeUrl: link,
  resumeName: text(200),
  whatsappConsent: z.boolean().optional().default(false),
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function GET(request: NextRequest) {
  const auth = requireRole(request, ["admin", "staff"]);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get("jobId");

    const db = await getDb();

    const query = jobId ? { jobId: new ObjectId(jobId) } : {};

    const applications = await db
      .collection("applications")
      .find(query)
      .sort({ appliedAt: -1 })
      .toArray();

    return NextResponse.json(applications, { headers: corsHeaders });
  } catch (error) {
    console.error("Error fetching applications:", error);
    return NextResponse.json(
      { error: "Failed to fetch applications" },
      { status: 500, headers: corsHeaders },
    );
  }
}

export async function POST(request: NextRequest) {
  const fail = (error: string, status: number, headers = {}) =>
    NextResponse.json({ error }, { status, headers: { ...corsHeaders, ...headers } });
  try {
    const ip =
      request.headers.get("x-real-ip")?.trim() ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    const limit = checkEnquiryRateLimit("application:" + crypto.createHash("sha256").update(ip).digest("hex"));
    if (!limit.allowed) {
      return fail("Too many applications. Please try again later.", 429, { "Retry-After": String(limit.retryAfterSecs) });
    }

    if (Number(request.headers.get("content-length")) > MAX_RESUME_BYTES + 1024 * 1024) {
      return fail("Resume must be a PDF, DOC or DOCX up to 5 MB.", 413);
    }
    // The form sends multipart; JSON is still accepted for pages cached before resumes were uploaded.
    let body: any = null;
    let file: File | null = null;
    if ((request.headers.get("content-type") || "").includes("multipart/form-data")) {
      const form = await request.formData().catch(() => null);
      if (form) {
        const upload = form.get("resume");
        if (upload instanceof File && upload.name) file = upload;
        form.delete("resume");
        body = Object.fromEntries(form);
        body.whatsappConsent = body.whatsappConsent === "true";
      }
    } else {
      body = await request.json().catch(() => null);
    }

    const parsed = ApplicationSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return fail(`Please check your details: ${issue?.path.join(".") || "form"}`, 400);
    }
    const resume = file ? await parseResume(file) : null;
    if (file && !resume) return fail("Resume must be a PDF, DOC or DOCX up to 5 MB.", 400);
    const data = { ...parsed.data, ...(resume && { resumeName: resume.filename }) };
    const db = await getDb();
    const jobId = new ObjectId(data.jobId);
    const job = await db.collection("careers").findOne({ _id: jobId });
    if (!job) return fail("This job is no longer available.", 404);
    if (job.status === "closed") return fail("This job is closed.", 410);

    const applications = db.collection("applications");
    if (await applications.findOne({ jobId, email: data.email })) {
      return fail("You have already applied for this job.", 409);
    }

    const newApplication = {
      _id: new ObjectId(),
      ...data,
      hasResume: !!resume,
      jobId,
      status: "pending",
      appliedAt: new Date().toISOString(),
    };
    // Resume first: an application must never claim a file that was not saved.
    if (resume) await saveResume(db, newApplication._id, resume);
    try {
      await applications.insertOne(newApplication);
    } catch (e) {
      if (resume) await deleteResume(db, newApplication._id).catch(() => {});
      throw e;
    }

    // Awaited, because the host may pause the instance once the response is sent.
    const notifications = await notifyNewApplication(data, String(job.title || "the role"), resume);
    await applications
      .updateOne({ _id: newApplication._id }, { $set: { notifications } })
      .catch((e) => console.error("Could not save notification result:", e));

    return NextResponse.json(newApplication, { status: 201, headers: corsHeaders });
  } catch (error) {
    console.error("Error creating application:", error);
    return fail("Failed to submit application", 500);
  }
}
