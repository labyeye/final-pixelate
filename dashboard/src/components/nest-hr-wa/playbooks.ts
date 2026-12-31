// Every WhatsApp use case = one playbook: preset audience conditions + a suggested template wording.
// Conditions combine (AND), so any permutation can be built on the Custom page.
export type Filters = {
  status?: string;       // active | trial | expired | inactive ...
  plan?: string;
  expiringIn?: string;   // valid till within N days (not yet expired)
  expiredFor?: string;   // expired at least N days ago ("0" = any expired)
  inactive?: string;     // no login for >= N days
  neverLogin?: boolean;  // has never logged in
  joinedWithin?: string; // account created within N days
  joinedBefore?: string; // account created more than N days ago
  usage?: "" | "empty" | "high"; // 0 employees added / >= 80% of plan limit
};
export type Playbook = { id: string; title: string; when: string; filters: Filters; suggest: string };

// The wording that differs per product. `items` is what the plan limit counts.
type Words = { name: string; item: string; items: string; start: string; first: string };
export const WA_PRODUCTS = {
  hrms: { name: "Nest HR", item: "employee", items: "employees", start: "Add your employees and start marking attendance today", first: "add your first employees to Nest HR to start attendance and payroll. We can import them for you" },
  leads: { name: "Nest Leads", item: "team member", items: "team members", start: "Add your team and connect your lead sources today", first: "add your team to Nest Leads so every lead gets a follow-up. We can set it up with you" },
  gym: { name: "Nest Gym", item: "member", items: "members", start: "Add your members and start billing today", first: "add your first members to Nest Gym to start attendance and billing. We can import them for you" },
  play: { name: "Nest Academy", item: "student", items: "students", start: "Add your students and start marking attendance today", first: "add your first students to Nest Academy to start attendance and fees. We can import them for you" },
  care: { name: "Nest Doc", item: "user", items: "users", start: "Add your doctors and book your first appointment today", first: "add your doctors and staff to Nest Doc to start appointments and billing. We can set it up with you" },
  transport: { name: "Nest Transport", item: "vehicle", items: "vehicles", start: "Add your vehicles and drivers and plan your first trip today", first: "add your first vehicles to Nest Transport to start trips and tracking. We can import them for you" },
} satisfies Record<string, Words>;
export type WaProduct = keyof typeof WA_PRODUCTS;

const lifecycle = (w: Words): Playbook[] => [
  { id: "welcome", title: "Welcome / onboarding", when: "Joined in the last 7 days", filters: { joinedWithin: "7" }, suggest: `Hi {name}, welcome to ${w.name}! ${w.start}. Need help? Just reply here.` },
  { id: "trial-ending", title: "Trial ending soon", when: "Trial, ends within 3 days", filters: { status: "trial", expiringIn: "3" }, suggest: `Hi {name}, your ${w.name} trial ends on {validTill}. Upgrade now to keep your data and daily work running.` },
  { id: "trial-expired", title: "Trial expired", when: "Trial already expired", filters: { status: "trial", expiredFor: "0" }, suggest: `Hi {name}, your ${w.name} trial has ended. Reply YES and we'll help you pick a plan.` },
  { id: "renew-7", title: "Renewal reminder · 7 days", when: "Plan ends within 7 days", filters: { status: "active", expiringIn: "7" }, suggest: `Hi {name}, your ${w.name} {plan} plan ends on {validTill}. Renew early to avoid interruption.` },
  { id: "renew-3", title: "Renewal reminder · 3 days", when: "Plan ends within 3 days", filters: { status: "active", expiringIn: "3" }, suggest: `Hi {name}, only a few days left on your ${w.name} plan ({validTill}). Renew now to stay uninterrupted.` },
  { id: "renew-1", title: "Renewal · last day", when: "Plan ends within 1 day", filters: { status: "active", expiringIn: "1" }, suggest: `Hi {name}, your ${w.name} plan ends {validTill}. Renew today to keep access.` },
  { id: "expired", title: "Plan expired", when: "Expired (any time)", filters: { expiredFor: "0" }, suggest: `Hi {name}, your ${w.name} plan expired on {validTill}. Renew to restore access to your team's data.` },
  { id: "winback-30", title: "Win-back · expired 30+ days", when: "Expired for 30+ days", filters: { expiredFor: "30" }, suggest: `Hi {name}, we miss you at ${w.name}! Come back with a special offer — reply OFFER to know more.` },
];

const engagement = (w: Words): Playbook[] => [
  { id: "inactive-7", title: "Gentle nudge · inactive 7 days", when: "Active, no login for 7+ days", filters: { status: "active", inactive: "7" }, suggest: `Hi {name}, we noticed you haven't used ${w.name} this week. Anything we can help with?` },
  { id: "inactive-30", title: "Closure warning · inactive 30 days", when: "Active, no login for 30+ days", filters: { status: "active", inactive: "30" }, suggest: `Hi {name}, your ${w.name} account has been inactive for a while and may be closed. Log in or reply to keep it active.` },
  { id: "never-login", title: "Never logged in", when: "Created account, never logged in", filters: { neverLogin: true }, suggest: `Hi {name}, your ${w.name} account is ready but you haven't logged in yet. Need help getting started?` },
  { id: "zero-emp", title: `No ${w.items} added`, when: `Account has 0 ${w.items}`, filters: { usage: "empty" }, suggest: `Hi {name}, ${w.first}.` },
  { id: "near-limit", title: "Near plan limit · upsell", when: `Using 80%+ of the ${w.item} limit`, filters: { usage: "high" }, suggest: `Hi {name}, you're close to your ${w.name} ${w.item} limit. Upgrade your plan to add more ${w.items} without interruption.` },
  { id: "feedback", title: "Feedback / review ask", when: "Active, joined 30+ days ago", filters: { status: "active", joinedBefore: "30" }, suggest: `Hi {name}, how is ${w.name} working for you? Reply with a rating from 1-5 — it helps us improve.` },
];

const announcements = (w: Words): Playbook[] => [
  { id: "update", title: "Product update / new feature", when: "All active customers", filters: { status: "active" }, suggest: `Hi {name}, new in ${w.name}: <feature>. Log in to try it now.` },
  { id: "maintenance", title: "Maintenance / downtime notice", when: "Everyone with a phone", filters: {}, suggest: `Hi {name}, ${w.name} will be briefly unavailable on <date/time> for maintenance. Sorry for the inconvenience.` },
  { id: "offer", title: "Offer / festival greeting", when: "Everyone with a phone", filters: {}, suggest: `Hi {name}, wishing you a happy <festival>! Enjoy <offer> on ${w.name}. Valid till <date>.` },
  { id: "plan-upgrade", title: "Plan upgrade promo", when: "Active customers (pick a plan filter)", filters: { status: "active" }, suggest: "Hi {name}, you're on the {plan} plan. Upgrade now to unlock <benefit>." },
];

export const playbooks = (product: WaProduct) => {
  const w = WA_PRODUCTS[product];
  return { lifecycle: lifecycle(w), engagement: engagement(w), announcements: announcements(w) };
};
