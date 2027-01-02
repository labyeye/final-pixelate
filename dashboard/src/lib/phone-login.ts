import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";

/** Last 10 digits, so "+91 98765-43210", "919876543210" and "9876543210" are the same number. */
export const phoneKey = (p: unknown) => {
  const d = String(p ?? "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
};

/** Login accounts that own this number: team by users.phone, clients by their client record too. */
export async function usersByPhone(phone: string): Promise<any[]> {
  const key = phoneKey(phone);
  if (!key) return [];
  const re = new RegExp(key.split("").join("\\D*") + "\\D*$");
  const db = await getDb();
  const clients = await db.collection("clients").find({ $or: [{ phone: re }, { whatsapp: re }] }, { projection: { _id: 1 } }).toArray();
  const ids = clients.flatMap((c: any) => [String(c._id), ...(ObjectId.isValid(String(c._id)) ? [new ObjectId(String(c._id))] : [])]);
  return db.collection("users").find({ accessClosedAt: null, $or: [{ phone: re }, { role: "client", clientId: { $in: ids } }] }).toArray();
}
