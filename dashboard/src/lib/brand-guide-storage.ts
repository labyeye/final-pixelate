import getDb from "@/lib/mongodb";
import { GridFSBucket, ObjectId } from "mongodb";
import { readFile, unlink } from "fs/promises";
import { join } from "path";

const BUCKET_NAME = "brand_guide_pdfs";
export const FILE_URL_PREFIX = "/api/brand-guides/file/";

export async function saveBrandGuidePdf(
  buffer: Buffer,
  filename: string,
): Promise<{ fileId: string; url: string }> {
  const db = await getDb();
  const bucket = new GridFSBucket(db, { bucketName: BUCKET_NAME });

  const fileId = await new Promise<ObjectId>((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(filename, {
      metadata: { contentType: "application/pdf" },
    });
    uploadStream.on("error", reject);
    uploadStream.on("finish", () => resolve(uploadStream.id as ObjectId));
    uploadStream.end(buffer);
  });

  const idStr = fileId.toString();
  return { fileId: idStr, url: `${FILE_URL_PREFIX}${idStr}` };
}

export async function readBrandGuidePdf(
  pdfUrl: string,
): Promise<{ buffer: Buffer; filename: string } | null> {
  if (pdfUrl.startsWith(FILE_URL_PREFIX)) {
    const id = pdfUrl.slice(FILE_URL_PREFIX.length).split("?")[0].trim();
    if (!ObjectId.isValid(id)) return null;
    const db = await getDb();
    const objectId = new ObjectId(id);
    const files = await db
      .collection(`${BUCKET_NAME}.files`)
      .find({ _id: objectId })
      .toArray();
    if (!files.length) return null;

    const bucket = new GridFSBucket(db, { bucketName: BUCKET_NAME });
    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      const stream = bucket.openDownloadStream(objectId);
      stream.on("data", (chunk: Buffer) => chunks.push(chunk));
      stream.on("error", reject);
      stream.on("end", resolve);
    });
    return {
      buffer: Buffer.concat(chunks),
      filename: files[0].filename || "brand-guide.pdf",
    };
  }

  if (pdfUrl.startsWith("/uploads/brand-guides/")) {
    try {
      const filePath = join(process.cwd(), "public", pdfUrl);
      const buffer = await readFile(filePath);
      const filename = pdfUrl.split("/").pop() || "brand-guide.pdf";
      return { buffer, filename };
    } catch {
      return null;
    }
  }

  return null;
}

export async function deleteBrandGuidePdf(
  pdfUrl: string | undefined,
): Promise<void> {
  if (!pdfUrl) return;
  if (pdfUrl.startsWith(FILE_URL_PREFIX)) {
    const id = pdfUrl.slice(FILE_URL_PREFIX.length).split("?")[0].trim();
    if (!ObjectId.isValid(id)) return;
    try {
      const db = await getDb();
      const bucket = new GridFSBucket(db, { bucketName: BUCKET_NAME });
      await bucket.delete(new ObjectId(id));
    } catch {
      // already deleted — ignore
    }
    return;
  }

  if (pdfUrl.startsWith("/uploads/brand-guides/")) {
    try {
      const filePath = join(process.cwd(), "public", pdfUrl);
      await unlink(filePath);
    } catch {
      // file already gone — ignore
    }
  }
}
