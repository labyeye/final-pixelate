import * as svc from "@/lib/services";

/** Who is creating this record; spread into the document on insert. */
export async function creator(auth: { decoded: unknown }) {
  const id = String((auth.decoded as any)?.id || "");
  const user: any = id ? await svc.findById("users", id).catch(() => null) : null;
  return { createdBy: id, createdByName: String(user?.name || user?.email || "") };
}
