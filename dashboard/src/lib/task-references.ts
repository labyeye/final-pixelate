import { ObjectId } from "mongodb";
import type { TaskReference } from "./task-models";

const KINDS = ["file", "image", "video", "audio", "link", "note"];
// Links must be http(s) or one of our own task uploads - never javascript: or data: URLs.
const safeUrl = (u: unknown) => {
  const s = String(u ?? "").trim().slice(0, 2000);
  return /^https?:\/\//i.test(s) || /^\/uploads\/tasks\/[\w.\-]+$/.test(s) ? s : "";
};

export function sanitizeReferences(input: unknown): TaskReference[] {
  if (!Array.isArray(input)) return [];
  const out: TaskReference[] = [];
  for (const r of input.slice(0, 50) as any[]) {
    const kind = KINDS.includes(r?.kind) ? r.kind : "link";
    const ref: TaskReference = {
      id: typeof r?.id === "string" && r.id ? r.id.slice(0, 40) : new ObjectId().toString(),
      kind,
      title: String(r?.title || "").trim().slice(0, 200),
    };
    if (kind === "note") ref.text = String(r?.text || "").slice(0, 5000);
    else {
      ref.url = safeUrl(r?.url);
      if (!ref.url) continue;
    }
    out.push(ref);
  }
  return out;
}
