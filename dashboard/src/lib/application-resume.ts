import type { Db, ObjectId } from "mongodb";

// Resumes hold personal details, so they stay in the database (not public/uploads) and in their
// own collection, which keeps application lists light. _id is the application's _id.
const COLLECTION = "application_resumes";
export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

const TYPES: Record<string, { mime: string; magic: string }> = {
  pdf: { mime: "application/pdf", magic: "25504446" },
  doc: { mime: "application/msword", magic: "d0cf11e0" },
  jpg: { mime: "image/jpeg", magic: "ffd8ff" },
  jpeg: { mime: "image/jpeg", magic: "ffd8ff" },
  png: { mime: "image/png", magic: "89504e47" },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", magic: "504b0304" },
};

export type Resume = { filename: string; mime: string; content: Buffer };

export const parseResume = (file: File) => parseUpload(file, ["pdf", "doc", "docx"], MAX_RESUME_BYTES);

/** Null when the file is not really one of the allowed types or is too big. The browser's own type is not trusted. */
export async function parseUpload(file: File, allowed: string[], maxBytes: number): Promise<Resume | null> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const type = allowed.includes(ext) ? TYPES[ext] : undefined;
  if (!type || !file.size || file.size > maxBytes) return null;
  const content = Buffer.from(await file.arrayBuffer());
  if (!content.subarray(0, 4).toString("hex").startsWith(type.magic)) return null;
  const base = file.name.slice(0, -(ext.length + 1)).replace(/[^\w.-]+/g, "-").slice(0, 80) || "resume";
  return { filename: `${base}.${ext}`, mime: type.mime, content };
}

export async function saveResume(db: Db, applicationId: ObjectId, r: Resume) {
  await db.collection(COLLECTION).insertOne({
    _id: applicationId,
    filename: r.filename,
    mime: r.mime,
    file: r.content,
    createdAt: new Date(),
  });
}

export async function readResume(db: Db, applicationId: ObjectId): Promise<Resume | null> {
  const d: any = await db.collection(COLLECTION).findOne({ _id: applicationId });
  return d ? { filename: d.filename, mime: d.mime, content: Buffer.from(d.file.buffer) } : null;
}

export const deleteResume = (db: Db, applicationId: ObjectId) =>
  db.collection(COLLECTION).deleteOne({ _id: applicationId });
