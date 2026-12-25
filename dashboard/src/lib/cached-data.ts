import { revalidateTag, unstable_cache } from "next/cache";
import { getDb } from "@/lib/mongodb";

// Rarely-changing collections, kept in the server cache. Writers call invalidateCached() so an edit shows at once;
// the time limit only matters for changes made outside this app (or through the DB manager).
const TTL_SECONDS = 60;
const CACHED = ["agencySettings", "modules", "services", "aboutTeam", "whatsapp_templates"];
const tagOf = (collection: string) => `db:${collection}`;

export const getAgencySettings: () => Promise<any> = unstable_cache(
  async () => (await getDb()).collection("agencySettings").findOne({}),
  ["agencySettings"],
  { tags: [tagOf("agencySettings")], revalidate: TTL_SECONDS },
);

export const getModules: () => Promise<any[]> = unstable_cache(
  async () => (await getDb()).collection("modules").find().sort({ name: 1 }).toArray(),
  ["modules"],
  { tags: [tagOf("modules")], revalidate: TTL_SECONDS },
);

export const getServiceList: () => Promise<any[]> = unstable_cache(
  async () =>
    (await getDb()).collection("services").find().collation({ locale: "en", strength: 2 }).sort({ name: 1 }).toArray(),
  ["services"],
  { tags: [tagOf("services")], revalidate: TTL_SECONDS },
);

export const getAboutTeam: () => Promise<any[]> = unstable_cache(
  async () => (await getDb()).collection("aboutTeam").find().sort({ order: 1 }).toArray(),
  ["aboutTeam"],
  { tags: [tagOf("aboutTeam")], revalidate: TTL_SECONDS },
);

export const getWhatsAppTemplates: () => Promise<any[]> = unstable_cache(
  async () => (await getDb()).collection("whatsapp_templates").find().sort({ createdAt: -1 }).toArray(),
  ["whatsapp_templates"],
  { tags: [tagOf("whatsapp_templates")], revalidate: TTL_SECONDS },
);

/** Call after any write. Does nothing for collections that are not cached. */
export function invalidateCached(collection: string) {
  if (!CACHED.includes(collection)) return;
  revalidateTag(tagOf(collection), { expire: 0 });
}
