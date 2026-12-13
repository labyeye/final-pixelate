import { NextRequest, NextResponse } from "next/server";
import { Binary } from "mongodb";
import { requireAuth } from "@/lib/require-auth";
import getDb from "@/lib/mongodb";
import { saveBrandGuidePdf } from "@/lib/brand-guide-storage";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const MAX_BYTES = 50 * 1024 * 1024;
const CHUNK_COLLECTION = "brand_guide_upload_chunks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, { headers: CORS });
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const formData = await req.formData();

    // Mode 1: Chunked upload (avoids Cloud Run / proxy 32 MB request limit)
    const uploadId = formData.get("uploadId") as string | null;
    const chunkBlob = formData.get("chunk") as Blob | null;

    if (uploadId && chunkBlob) {
      const chunkIndex = Number(formData.get("chunkIndex"));
      const totalChunks = Number(formData.get("totalChunks"));
      const originalName = String(formData.get("filename") || "brand-guide.pdf");

      if (
        !/^[a-zA-Z0-9_-]{8,64}$/.test(uploadId) ||
        !Number.isInteger(chunkIndex) ||
        !Number.isInteger(totalChunks) ||
        totalChunks < 1 ||
        totalChunks > 50 ||
        chunkIndex < 0 ||
        chunkIndex >= totalChunks
      ) {
        return NextResponse.json(
          { error: "Invalid chunk metadata" },
          { status: 400, headers: CORS },
        );
      }

      const chunkBuf = Buffer.from(await chunkBlob.arrayBuffer());
      const db = await getDb();
      const col = db.collection(CHUNK_COLLECTION);

      await col.updateOne(
        { uploadId, chunkIndex },
        {
          $set: {
            uploadId,
            chunkIndex,
            data: new Binary(chunkBuf),
            createdAt: new Date(),
          },
        },
        { upsert: true },
      );

      if (chunkIndex < totalChunks - 1) {
        return NextResponse.json(
          { success: true, partial: true, chunkIndex },
          { headers: CORS },
        );
      }

      const parts = await col
        .find({ uploadId })
        .sort({ chunkIndex: 1 })
        .toArray();

      if (parts.length !== totalChunks) {
        return NextResponse.json(
          { error: "Missing upload chunks. Please retry." },
          { status: 400, headers: CORS },
        );
      }

      const buffers = parts.map((p: any) =>
        Buffer.isBuffer(p.data) ? p.data : Buffer.from(p.data.buffer),
      );
      const fullBuffer = Buffer.concat(buffers);
      await col.deleteMany({ uploadId });

      if (fullBuffer.length > MAX_BYTES) {
        return NextResponse.json(
          { error: "PDF must be under 50 MB" },
          { status: 413, headers: CORS },
        );
      }

      const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "-");
      const filename = `${Date.now()}-${safeName}`;
      const { url } = await saveBrandGuidePdf(fullBuffer, filename);
      return NextResponse.json(
        { success: true, url, filename },
        { headers: CORS },
      );
    }

    // Mode 2: Single-request upload (small PDFs)
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400, headers: CORS },
      );
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      return NextResponse.json(
        { error: "Only PDF files allowed" },
        { status: 400, headers: CORS },
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "PDF must be under 50 MB" },
        { status: 413, headers: CORS },
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const filename = `${Date.now()}-${safeName}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const { url } = await saveBrandGuidePdf(buffer, filename);

    return NextResponse.json(
      { success: true, url, filename },
      { headers: CORS },
    );
  } catch (err: any) {
    console.error("[upload-brand-guide-pdf]", err);
    return NextResponse.json(
      { error: err.message || "Upload failed" },
      { status: 500, headers: CORS },
    );
  }
}
