import { apiFetch } from "@/lib/api-fetch";

const digits = (v: any) => String(v || "").replace(/\D/g, "").slice(-10);

/**
 * Saves a client typed in by hand, or returns the one that already has this phone or email.
 * They get no login or welcome mail (skipWelcome); that happens when a quotation is approved.
 */
export async function saveProspect(
  known: any[],
  { name, phone, email = "", source }: { name: string; phone: string; email?: string; source: string },
): Promise<{ client: any; existed: boolean }> {
  const match = known.find(
    (c) => (digits(phone).length === 10 && digits(c.phone) === digits(phone)) || (email && String(c.email || "").toLowerCase() === email.toLowerCase()),
  );
  if (match) return { client: match, existed: true };
  const res = await apiFetch("/api/clients", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, phone, email, source, skipWelcome: true }),
  });
  if (!res.ok) throw new Error("Could not save the new client");
  return { client: await res.json(), existed: false };
}
