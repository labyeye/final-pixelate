import { getDb } from "@/lib/mongodb";
import { hashPassword } from "@/lib/auth";
import { getServiceList, invalidateCached } from "@/lib/cached-data";
import { ObjectId } from "mongodb";

export function getFinancialYear(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  if (month >= 4) {
    return `${year}-${year + 1}`;
  } else {
    return `${year - 1}-${year}`;
  }
}

export async function getCollection(name: string) {
  const db = await getDb();
  return db.collection(name);
}

export async function getClients(projection?: Record<string, 1 | 0>, { skip = 0, limit = 0 } = {}) {
  const col = await getCollection("clients");
  return col.find({}, { projection }).collation({ locale: "en", strength: 2 }).sort({ name: 1, _id: 1 }).skip(skip).limit(limit).toArray();
}

export async function createClient(client: any) {
  const col = await getCollection("clients");
  const res = await col.insertOne({ ...client, createdAt: new Date() });
  return { ...client, _id: res.insertedId };
}

export async function getServices() {
  return getServiceList();
}

export async function createService(service: any) {
  const col = await getCollection("services");
  const res = await col.insertOne({ ...service, createdAt: new Date() });
  invalidateCached("services");
  return { ...service, _id: res.insertedId };
}

export async function getInventory({ skip = 0, limit = 0 } = {}) {
  const col = await getCollection("inventory");
  return col.find().sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).toArray();
}

export async function createInventory(item: any) {
  const col = await getCollection("inventory");
  const toInsert = {
    itemName: item.itemName || "",
    category: item.category || "",
    quantityAvailable: Number(item.quantityAvailable || 0),
    unit: item.unit || "pcs",
    price: Number(item.price || 0),
    sellingPrice: Number(item.price || 0),
    vendorName: item.vendorName || "",
    vendorContact: item.vendorContact || "",
    vendorGstNumber: item.vendorGstNumber || null,
    gstPercentage:
      item.gstPercentage != null ? Number(item.gstPercentage) : null,
    gstAmount: item.gstAmount != null ? Number(item.gstAmount) : 0,
    status: Number(item.quantityAvailable || 0) > 0 ? "Available" : "Booked",
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: item.createdBy || "",
    createdByName: item.createdByName || "",
    photo: item.photo || "",
  };
  const res = await col.insertOne(toInsert);
  return { ...toInsert, _id: res.insertedId };
}

export async function updateInventory(id: string, update: any) {
  const col = await getCollection("inventory");
  const updateDoc: any = { ...update, updatedAt: new Date() };
  if (updateDoc.price != null) updateDoc.sellingPrice = Number(updateDoc.price);
  const hex24 = typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
  if (hex24) {
    await col.updateOne({ _id: new ObjectId(id) }, { $set: updateDoc });
    return (await col.findOne({ _id: new ObjectId(id) })) as any;
  }
  await col.updateOne({ id }, { $set: updateDoc });
  return await col.findOne({ id });
}

export async function deleteInventory(id: string) {
  return softDeleteById("inventory", id);
}

export async function softDeleteById(
  collectionName: string,
  id: string,
  collectionLabel?: string,
): Promise<boolean> {
  const normalizedId = String(id ?? "").trim();
  if (
    !normalizedId ||
    normalizedId === "undefined" ||
    normalizedId === "null"
  ) {
    return false;
  }

  const col = await getCollection(collectionName);
  const trash = await getCollection("_trash");

  const hex24 = /^[a-fA-F0-9]{24}$/.test(normalizedId);

  let doc: any = null;
  let filter: any = null;

  if (hex24) {
    try {
      doc = await col.findOne({ _id: new ObjectId(normalizedId) });
      if (doc) filter = { _id: new ObjectId(normalizedId) };
    } catch (_) {}
  }
  if (!doc) {
    doc = await col.findOne({ _id: normalizedId } as any);
    if (doc) filter = { _id: normalizedId };
  }
  if (!doc) {
    doc = await col.findOne({ id: normalizedId });
    if (doc) filter = { id: normalizedId };
  }
  if (!doc && collectionName === "invoices") {
    doc = await col.findOne({ invoiceNo: normalizedId });
    if (doc) filter = { invoiceNo: normalizedId };
  }
  if (!doc || !filter) return false;

  if (collectionName === "invoices") {
    if (Array.isArray(doc.inventoryItems) && doc.inventoryItems.length) {
      try {
        const items = doc.inventoryItems.map((r: any) => ({
          inventoryId: r.inventoryId,
          quantity: Number(r.quantity || 0),
        }));
        await adjustInventoryQuantities(items, "increment");
      } catch (e) {
        console.error("Failed to restore inventory on soft-delete", e);
      }
    }
  }

  const LABELS: Record<string, string> = {
    invoices: "Invoice",
    clients: "Client",
    quotations: "Quotation",
    projects: "Project",
    tasks: "Task",
    expenses: "Expense",
    emi: "EMI",
    inventory: "Inventory",
    services: "Service",
    blogs: "Blog",
    reels: "Reel",
    photoGalleries: "Photo Gallery",
    workGallery: "Work Gallery",
    enquiries: "Enquiry",
    supportTickets: "Support Ticket",
    journey_events: "Journey Event",
    teamMembers: "Team Member",
    careers: "Career",
  };

  await trash.insertOne({
    _originalId: String(doc._id),
    originalCollection: collectionName,
    collectionLabel:
      collectionLabel ?? LABELS[collectionName] ?? collectionName,
    document: doc,
    deletedAt: new Date(),
  });

  const res = await col.deleteOne(filter);
  invalidateCached(collectionName);
  return res.deletedCount === 1;
}

export async function restoreFromTrash(trashId: string): Promise<boolean> {
  const normalizedId = String(trashId ?? "").trim();
  if (
    !normalizedId ||
    normalizedId === "undefined" ||
    normalizedId === "null"
  ) {
    return false;
  }

  const trash = await getCollection("_trash");

  let trashDoc: any = null;
  if (/^[a-fA-F0-9]{24}$/.test(normalizedId)) {
    try {
      trashDoc = await trash.findOne({ _id: new ObjectId(normalizedId) });
    } catch (_) {}
  }
  if (!trashDoc) {
    trashDoc = await trash.findOne({ _id: normalizedId } as any);
  }
  if (!trashDoc) return false;

  const originalCol = await getCollection(trashDoc.originalCollection);
  const doc = { ...trashDoc.document };

  if (trashDoc._originalId && /^[a-fA-F0-9]{24}$/.test(trashDoc._originalId)) {
    doc._id = new ObjectId(trashDoc._originalId);
  }

  if (trashDoc.originalCollection === "invoices") {
    if (Array.isArray(doc.inventoryItems) && doc.inventoryItems.length) {
      try {
        const items = doc.inventoryItems.map((r: any) => ({
          inventoryId: r.inventoryId,
          quantity: Number(r.quantity || 0),
        }));
        await adjustInventoryQuantities(items, "decrement");
      } catch (e) {
        console.error("Failed to re-decrement inventory on restore", e);
      }
    }
  }

  try {
    await originalCol.insertOne(doc);
  } catch (e: any) {
    if (e?.code === 11000) {
      delete doc._id;
      await originalCol.insertOne(doc);
    } else {
      throw e;
    }
  }

  await trash.deleteOne({ _id: trashDoc._id });
  invalidateCached(trashDoc.originalCollection);
  return true;
}

export async function permanentlyDestroyTrashItem(
  trashId: string,
): Promise<boolean> {
  const normalizedId = String(trashId ?? "").trim();
  if (
    !normalizedId ||
    normalizedId === "undefined" ||
    normalizedId === "null"
  ) {
    return false;
  }

  const trash = await getCollection("_trash");
  let res;
  if (/^[a-fA-F0-9]{24}$/.test(normalizedId)) {
    try {
      res = await trash.deleteOne({ _id: new ObjectId(normalizedId) });
    } catch (_) {
      res = await trash.deleteOne({ _id: normalizedId } as any);
    }
  } else {
    res = await trash.deleteOne({ _id: normalizedId } as any);
  }
  return (res?.deletedCount ?? 0) === 1;
}

async function adjustInventoryQuantities(
  items: any[],
  direction: "decrement" | "increment",
) {
  if (!Array.isArray(items) || items.length === 0) return;
  // Total change per item first, then one bulk write. The new quantity is worked out inside the database, so two
  // bookings saved at the same moment cannot overwrite each other.
  const changes = new Map<string, number>();
  for (const it of items) {
    const id = it.inventoryId || it._id || it.id;
    const qty = Number(it.quantity || 0);
    if (!id || !qty) continue;
    changes.set(String(id), (changes.get(String(id)) ?? 0) + (direction === "decrement" ? -qty : qty));
  }
  if (!changes.size) return;
  try {
    const col = await getCollection("inventory");
    const current = { $convert: { input: "$quantityAvailable", to: "double", onError: 0, onNull: 0 } };
    await col.bulkWrite(
      [...changes].map(([id, change]) => ({
        updateOne: {
          filter: (/^[a-fA-F0-9]{24}$/.test(id) ? { _id: new ObjectId(id) } : { id }) as any,
          update: [
            { $set: { quantityAvailable: { $add: [current, change] }, updatedAt: new Date() } },
            { $set: { status: { $cond: [{ $gt: ["$quantityAvailable", 0] }, "Available", "Booked"] } } },
          ],
        },
      })),
      { ordered: false },
    );
  } catch (e) {
    console.error("Error adjusting inventory", e);
  }
}

export async function getTeamMembers() {
  const col = await getCollection("users");
  return col.find({ jobRole: { $exists: true } }).collation({ locale: "en", strength: 2 }).sort({ name: 1 }).toArray();
}

export async function createTeamMember(member: any) {
  const usersCol = await getCollection("users");
  const toInsert = {
    ...member,
    jobRole: member.role ?? member.jobRole,
    role: member.authRole ?? "staff",
    createdAt: new Date(),
  };

  delete toInsert.role;
  const authRole = member.loginRole ?? member.authRole ?? "staff";
  toInsert.role = authRole;

  if (member.password) {
    toInsert.password = hashPassword(member.password);
  }
  const res = await usersCol.insertOne(toInsert);
  return { ...toInsert, _id: res.insertedId };
}

export async function getUsers() {
  const col = await getCollection("users");
  return col.find().collation({ locale: "en", strength: 2 }).sort({ name: 1 }).toArray();
}

export async function getUserByEmail(email: string) {
  const col = await getCollection("users");
  return col.findOne({ email });
}

export async function createUser(user: any) {
  const col = await getCollection("users");
  const toInsert = { ...user };
  if (toInsert.password) {
    toInsert.password = hashPassword(toInsert.password);
  }
  const res = await col.insertOne({ ...toInsert, createdAt: new Date() });
  return { ...toInsert, _id: res.insertedId };
}

export async function findById(collectionName: string, id: string) {
  const col = await getCollection(collectionName);

  if (!id) return null;

  const byRawId = await col.findOne({ _id: id } as any);
  if (byRawId) return byRawId;

  const hex24 = typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
  if (hex24) {
    try {
      const byObjectId = await col.findOne({ _id: new ObjectId(id) });
      if (byObjectId) return byObjectId;
    } catch (e) {}
  }

  if (collectionName === "invoices") {
    const byInvoiceNo = await col.findOne({ invoiceNo: id });
    if (byInvoiceNo) return byInvoiceNo;
  }

  const byCustomId = await col.findOne({ id: id });
  return byCustomId;
}

/** findById for many ids in one query, keyed by the id that was asked for. */
export async function findManyByIds(collectionName: string, ids: string[]): Promise<Map<string, any>> {
  const wanted = [...new Set(ids.filter(Boolean).map(String))];
  if (!wanted.length) return new Map();
  const hex = wanted.filter((id) => /^[a-fA-F0-9]{24}$/.test(id));
  const col = await getCollection(collectionName);
  const docs = await col
    .find({ $or: [{ _id: { $in: [...wanted, ...hex.map((id) => new ObjectId(id))] } }, { id: { $in: wanted } }] } as any)
    .toArray();
  const byId = new Map<string, any>();
  for (const doc of docs as any[]) if (doc.id !== undefined) byId.set(String(doc.id), doc);
  for (const doc of docs as any[]) byId.set(String(doc._id), doc); // _id wins, as in findById
  return byId;
}

export async function updateById(
  collectionName: string,
  id: string,
  update: any,
) {
  const col = await getCollection(collectionName);

  const updateDoc = { ...(update || {}) };

  if (updateDoc._id) delete updateDoc._id;

  if (updateDoc && updateDoc.password) {
    updateDoc.password = hashPassword(updateDoc.password);
  }
  const hex24 = typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
  if (hex24) {
    await col.updateOne({ _id: new ObjectId(id) }, { $set: updateDoc });
    invalidateCached(collectionName);
    return findById(collectionName, id);
  }

  if (collectionName === "invoices") {
    const byInvoiceNo = await col.findOne({ invoiceNo: id });
    if (byInvoiceNo) {
      await col.updateOne({ _id: byInvoiceNo._id }, { $set: updateDoc });
      return findById(collectionName, String(byInvoiceNo._id));
    }
  }
  await col.updateOne({ id: id }, { $set: updateDoc });
  invalidateCached(collectionName);
  return findById(collectionName, id);
}

export async function deleteById(collectionName: string, id: string) {
  return softDeleteById(collectionName, id);
}

export async function getInvoices() {
  const col = await getCollection("invoices");
  return col.find().sort({ createdAt: -1, _id: -1 }).toArray();
}

export async function renumberInvoices(_financialYear?: string) {
  const col = await getCollection("invoices");

  const invoices = await col.find({}, { projection: { _id: 1 } }).sort({ createdAt: 1 }).toArray();
  if (!invoices || !invoices.length) return { updated: 0 };

  const settingsCol = await getCollection("agencySettings");
  const settings = await settingsCol.findOne({});
  const prefix = settings?.invoicePrefix ?? "KHT/";
  const startNum = settings?.invoiceStartNumber ?? 1;

  let counter = startNum;
  await col.bulkWrite(
    invoices.map((inv) => ({
      updateOne: {
        filter: { _id: inv._id },
        update: { $set: { invoiceNo: `${prefix}${String(counter++).padStart(4, "0")}` } },
      },
    })),
  );
  await (await getDb()).collection("counters").updateOne(
    { _id: "invoice" } as any,
    { $set: { seq: counter - 1 } },
    { upsert: true },
  );
  return { updated: counter - 1 };
}

export async function createInvoice(invoice: any) {
  const col = await getCollection("invoices");

  const settingsCol = await getCollection("agencySettings");
  const settings = await settingsCol.findOne({});
  const prefix = settings?.invoicePrefix ?? "KHT/";
  const startNum = settings?.invoiceStartNumber ?? 10; // old series ended at KHT/0009
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`^${escapedPrefix}(\\d+)$`);
  const docs = await col.find({ invoiceNo: { $regex: `^${escapedPrefix}` } }).project({ invoiceNo: 1 }).toArray();
  let maxNum = startNum - 1;
  for (const d of docs) {
    const match = String(d.invoiceNo || "").match(regex);
    if (match) maxNum = Math.max(maxNum, Number.parseInt(match[1], 10) || maxNum);
  }

  const db = await getDb();
  const counters = db.collection<{ _id: string; seq: number }>("counters");
  await counters.findOneAndUpdate(
    { _id: "invoice" },
    { $setOnInsert: { seq: maxNum } },
    { upsert: true, returnDocument: "after" },
  );
  await counters.updateOne({ _id: "invoice" }, { $max: { seq: maxNum } });
  const counter = await counters.findOneAndUpdate(
    { _id: "invoice" },
    { $inc: { seq: 1 } },
    { returnDocument: "after" },
  );
  const nextNum = Number((counter as any)?.seq ?? maxNum + 1);
  try {
    const padded = String(nextNum).padStart(4, "0");
    const invoiceNo = `${prefix}${padded}`;
    const id = `PN-${padded}`;
    // "Invoice Date" chosen in the form; the list and the PDF both print createdAt
    const pickedDate = invoice.createdAt ? new Date(invoice.createdAt) : null;
    const res = await col.insertOne({
      ...invoice,
      id,
      invoiceNo,
      paidAmount: Number(invoice.paidAmount || 0),
      balance: Math.max(0, Number(invoice.amount || 0) - Number(invoice.paidAmount || 0)),
      createdAt: pickedDate && !isNaN(+pickedDate) ? pickedDate : new Date(),
    });
    const created = {
      ...invoice,
      id,
      invoiceNo,
      _id: res.insertedId,
    };

    if (
      Array.isArray(invoice.inventoryItems) &&
      invoice.inventoryItems.length
    ) {
      const items = invoice.inventoryItems.map((r: any) => ({
        inventoryId: r.inventoryId,
        quantity: Number(r.quantity || 0),
      }));
      await adjustInventoryQuantities(items, "decrement");
    }
    return created;
  } catch (error) {
    if (
      invoice.sourceBookingId &&
      Number((error as any)?.code) === 11000
    ) {
      const existing = await col.findOne({
        sourceBookingId: String(invoice.sourceBookingId),
      });
      if (existing) return existing as any;
    }
    await counters.updateOne({ _id: "invoice" }, { $inc: { seq: -1 } });
    throw error;
  }
}

export async function getQuotations() {
  const col = await getCollection("quotations");
  return col.find().sort({ createdAt: -1, _id: -1 }).toArray();
}

export async function createQuotation(q: any) {
  const col = await getCollection("quotations");

  try {
    const last = await col.find({}).sort({ createdAt: -1 }).limit(1).toArray();
    let lastNum = 0;
    if (last && last.length) {
      const lastId = last[0].id || last[0]._id || "";
      const match = String(lastId).match(/pn-(\d+)/i);
      if (match) lastNum = parseInt(match[1], 10);
    }
    const nextNum = lastNum + 1;
    const padded = String(nextNum).padStart(5, "0");
    const id = `PN-${padded}`;
    const res = await col.insertOne({ ...q, id, createdAt: new Date() });
    return { ...q, id, _id: res.insertedId };
  } catch (e) {
    const res = await col.insertOne({ ...q, createdAt: new Date() });
    return { ...q, _id: res.insertedId };
  }
}

export async function getNdaApprovals() {
  const col = await getCollection("nda_approvals");
  return col.find().toArray();
}

export async function createNdaApproval(data: any) {
  const col = await getCollection("nda_approvals");
  const toInsert = { ...data, createdAt: new Date() };
  const res = await col.insertOne(toInsert);
  return { ...toInsert, _id: res.insertedId };
}

export async function getOnboardings() {
  const col = await getCollection("onboardings");
  return col.find().sort({ createdAt: -1 }).toArray();
}

export async function createOnboarding(data: any) {
  const col = await getCollection("onboardings");
  const toInsert = { ...data, createdAt: new Date() };
  const res = await col.insertOne(toInsert);
  return { ...toInsert, _id: res.insertedId };
}

export default {
  getClients,
  createClient,
  getServices,
  createService,
  getInventory,
  createInventory,
  updateInventory,
  deleteInventory,
  getTeamMembers,
  createTeamMember,
  getUsers,
  createUser,
  findById,
  updateById,
  deleteById,
  getNdaApprovals,
  createNdaApproval,
  getOnboardings,
  createOnboarding,
};
