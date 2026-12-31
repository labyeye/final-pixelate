import type { Db } from "mongodb";

/**
 * "Are our customers actually using the product?" — read straight from each product's database.
 * Nothing is written. One row per customer account.
 */
export type HealthSpec = {
  label: string;
  tenants: string;
  /** field on users / records that points at the tenant */
  owner: string;
  records: { col: string; label: string };
  /** daily activity rows; `person` points at a record, `owner` is used when the row carries the tenant */
  marks?: { col: string; person: string };
};

export const HEALTH: Record<string, HealthSpec> = {
  hrms: { label: "Nest HR", tenants: "companies", owner: "company", records: { col: "employees", label: "Employees" }, marks: { col: "attendances", person: "employee" } },
  leads: { label: "Nest Leads", tenants: "tenants", owner: "tenantId", records: { col: "leads", label: "Leads" } },
  gym: { label: "Nest Gym", tenants: "tenants", owner: "tenantId", records: { col: "members", label: "Members" }, marks: { col: "memberattendances", person: "memberId" } },
  play: { label: "Nest Academy", tenants: "companies", owner: "company", records: { col: "students", label: "Students" }, marks: { col: "studentattendances", person: "student" } },
  care: { label: "Nest Doc", tenants: "tenants", owner: "tenantId", records: { col: "patients", label: "Patients" } },
  transport: { label: "Nest Transport", tenants: "organizations", owner: "organization", records: { col: "vehicles", label: "Vehicles" } },
};

const DAY = 86_400_000;
const IST = 5.5 * 3_600_000;
const GONE = /inactive|terminated|resigned|exited|left|dropped|expired|cancelled/i;

export const startOfTodayIST = (now: Date) => new Date(Math.floor((now.getTime() + IST) / DAY) * DAY - IST);
export const daysSince = (d: Date | null, now: Date) => (d ? Math.max(0, Math.floor((startOfTodayIST(now).getTime() - startOfTodayIST(d).getTime()) / DAY)) : null);
const later = (a: Date | null, b: any) => (b && (!a || new Date(b) > a) ? new Date(b) : a);

export function summarize(
  spec: HealthSpec,
  data: { tenants: any[]; users: any[]; records: any[]; marks: { person: any; last: Date }[]; seen?: { tenant: any; last: Date }[] },
  now = new Date(),
) {
  const today = startOfTodayIST(now);
  const lastMark = new Map(data.marks.map((m) => [String(m.person), m.last]));
  const lastSeen = new Map((data.seen ?? []).map((s) => [String(s.tenant), s.last]));
  const group = (rows: any[]) => {
    const map = new Map<string, any[]>();
    for (const r of rows) {
      const key = String(r[spec.owner] ?? "");
      (map.get(key) ?? map.set(key, []).get(key)!).push(r);
    }
    return map;
  };
  const users = group(data.users);
  const records = group(data.records);

  return data.tenants.map((t) => {
    const id = String(t._id);
    const logins = users.get(id) ?? [];
    const all = records.get(id) ?? [];
    const current = all.filter((r) => !GONE.test(String(r.status ?? "")));

    const lastLogin = logins.reduce((a, u) => later(a, u.lastLogin), later(null, t.lastLogin));
    const lastAdded = all.reduce((a, r) => later(a, r.createdAt), null as Date | null);
    const lastActivity = all.reduce((a, r) => later(a, spec.marks ? lastMark.get(String(r._id)) : r.updatedAt), null as Date | null);
    // logins last for weeks, so also count screens opened and attendance marked
    const lastUsed = later(later(lastLogin, lastSeen.get(id)), spec.marks ? lastActivity : null);
    const owner = logins.find((u) => String(u._id) === String(t.ownerUser ?? t.createdBy ?? ""));
    const marked = spec.marks ? current.filter((r) => (lastMark.get(String(r._id)) ?? 0) >= today).length : null;

    const loginDays = daysSince(lastLogin, now);
    const addedDays = daysSince(lastAdded, now);
    const activityDays = daysSince(lastActivity, now);

    const issues: string[] = [];
    if (loginDays === null) issues.push("Never logged in");
    else if (loginDays >= 7) issues.push(`No login for ${loginDays} days`);
    if (!all.length) issues.push(`No ${spec.records.label.toLowerCase()} added`);
    else if (addedDays !== null && addedDays >= 30) issues.push(`Nothing added for ${addedDays} days`);
    if (spec.marks && current.length) {
      if (activityDays === null) issues.push("Attendance never used");
      else if (activityDays >= 3) issues.push(`No attendance for ${activityDays} days`);
    }

    const health = loginDays === null || loginDays >= 30 ? "Inactive" : issues.length ? "Needs attention" : "Healthy";

    return {
      id,
      name: String(t.name ?? "Unnamed"),
      email: String(t.email ?? ""),
      phone: String(t.phone || t.contact?.phone || owner?.phone || ""),
      joined: t.createdAt ?? null,
      logins: logins.length,
      activeLogins: logins.filter((u) => (daysSince(later(null, u.lastLogin), now) ?? 99) < 7).length,
      lastLogin,
      lastUsed,
      blocked: /inactive|suspended|cancelled/.test(String(t.status ?? "")),
      records: current.length,
      lastAdded,
      lastActivity,
      markedToday: marked,
      notMarkedToday: marked === null ? null : current.length - marked,
      health,
      issues,
    };
  });
}

export type AccountHealth = ReturnType<typeof summarize>[number];

export async function loadHealth(db: Db, spec: HealthSpec) {
  const only = { projection: { [spec.owner]: 1, status: 1, phone: 1, lastLogin: 1, lastLoginAt: 1, createdAt: 1, updatedAt: 1 } };
  const [tenants, users, records, marks, seen] = await Promise.all([
    db.collection(spec.tenants).find({}, { projection: { name: 1, email: 1, phone: 1, "contact.phone": 1, ownerUser: 1, createdBy: 1, status: 1, lastLogin: 1, createdAt: 1 } }).toArray(),
    db.collection("users").find({}, only).toArray(),
    db.collection(spec.records.col).find({}, only).toArray(),
    spec.marks
      ? db
          .collection(spec.marks.col)
          .aggregate<{ _id: any; last: Date }>(
            [
              // ponytail: 90 days is enough to tell "stopped using it"; older reads as never used
              { $match: { date: { $gte: new Date(Date.now() - 90 * DAY), $lt: new Date(startOfTodayIST(new Date()).getTime() + DAY) }, status: { $nin: ["absent", "on_leave", "holiday", "weekend"] } } },
              { $group: { _id: `$${spec.marks.person}`, last: { $max: "$date" } } },
            ],
            { allowDiskUse: true },
          )
          .toArray()
      : Promise.resolve([]),
    // screens opened on web or app; each product keeps 90 days of these
    db
      .collection("usageevents")
      .aggregate<{ _id: any; last: Date }>([{ $match: { platform: { $in: ["web", "app"] }, type: "page", tenantId: { $type: "string" } } }, { $group: { _id: "$tenantId", last: { $max: "$ts" } } }], { allowDiskUse: true })
      .toArray(),
  ]);
  for (const u of users) u.lastLogin ??= u.lastLoginAt; // Nest Transport's name for it
  return summarize(spec, { tenants, users, records, marks: marks.map((m) => ({ person: m._id, last: m.last })), seen: seen.map((s) => ({ tenant: s._id, last: s.last })) });
}
