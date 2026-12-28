// Every Nest HR WhatsApp use case = one playbook: preset audience conditions + a suggested template wording.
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

export const lifecycle: Playbook[] = [
  { id: "welcome", title: "Welcome / onboarding", when: "Joined in the last 7 days", filters: { joinedWithin: "7" }, suggest: "Hi {name}, welcome to Nest HR! Add your employees and start marking attendance today. Need help? Just reply here." },
  { id: "trial-ending", title: "Trial ending soon", when: "Trial, ends within 3 days", filters: { status: "trial", expiringIn: "3" }, suggest: "Hi {name}, your Nest HR trial ends on {validTill}. Upgrade now to keep your data and attendance running." },
  { id: "trial-expired", title: "Trial expired", when: "Trial already expired", filters: { status: "trial", expiredFor: "0" }, suggest: "Hi {name}, your Nest HR trial has ended. Reply YES and we'll help you pick a plan." },
  { id: "renew-7", title: "Renewal reminder · 7 days", when: "Plan ends within 7 days", filters: { status: "active", expiringIn: "7" }, suggest: "Hi {name}, your Nest HR {plan} plan ends on {validTill}. Renew early to avoid interruption." },
  { id: "renew-3", title: "Renewal reminder · 3 days", when: "Plan ends within 3 days", filters: { status: "active", expiringIn: "3" }, suggest: "Hi {name}, only a few days left on your Nest HR plan ({validTill}). Renew now to stay uninterrupted." },
  { id: "renew-1", title: "Renewal · last day", when: "Plan ends within 1 day", filters: { status: "active", expiringIn: "1" }, suggest: "Hi {name}, your Nest HR plan ends {validTill}. Renew today to keep access." },
  { id: "expired", title: "Plan expired", when: "Expired (any time)", filters: { expiredFor: "0" }, suggest: "Hi {name}, your Nest HR plan expired on {validTill}. Renew to restore access to your team's data." },
  { id: "winback-30", title: "Win-back · expired 30+ days", when: "Expired for 30+ days", filters: { expiredFor: "30" }, suggest: "Hi {name}, we miss you at Nest HR! Come back with a special offer — reply OFFER to know more." },
];

export const engagement: Playbook[] = [
  { id: "inactive-7", title: "Gentle nudge · inactive 7 days", when: "Active, no login for 7+ days", filters: { status: "active", inactive: "7" }, suggest: "Hi {name}, we noticed you haven't used Nest HR this week. Anything we can help with?" },
  { id: "inactive-30", title: "Closure warning · inactive 30 days", when: "Active, no login for 30+ days", filters: { status: "active", inactive: "30" }, suggest: "Hi {name}, your Nest HR account has been inactive for a while and may be closed. Log in or reply to keep it active." },
  { id: "never-login", title: "Never logged in", when: "Created account, never logged in", filters: { neverLogin: true }, suggest: "Hi {name}, your Nest HR account is ready but you haven't logged in yet. Need help getting started?" },
  { id: "zero-emp", title: "No employees added", when: "Account has 0 employees", filters: { usage: "empty" }, suggest: "Hi {name}, add your first employees to Nest HR to start attendance and payroll. We can import them for you." },
  { id: "near-limit", title: "Near plan limit · upsell", when: "Using 80%+ of employee limit", filters: { usage: "high" }, suggest: "Hi {name}, you're close to your Nest HR employee limit. Upgrade your plan to add more people without interruption." },
  { id: "feedback", title: "Feedback / review ask", when: "Active, joined 30+ days ago", filters: { status: "active", joinedBefore: "30" }, suggest: "Hi {name}, how is Nest HR working for you? Reply with a rating from 1-5 — it helps us improve." },
];

export const announcements: Playbook[] = [
  { id: "update", title: "Product update / new feature", when: "All active customers", filters: { status: "active" }, suggest: "Hi {name}, new in Nest HR: <feature>. Log in to try it now." },
  { id: "maintenance", title: "Maintenance / downtime notice", when: "Everyone with a phone", filters: {}, suggest: "Hi {name}, Nest HR will be briefly unavailable on <date/time> for maintenance. Sorry for the inconvenience." },
  { id: "offer", title: "Offer / festival greeting", when: "Everyone with a phone", filters: {}, suggest: "Hi {name}, wishing you a happy <festival>! Enjoy <offer> on Nest HR. Valid till <date>." },
  { id: "plan-upgrade", title: "Plan upgrade promo", when: "Active customers (pick a plan filter)", filters: { status: "active" }, suggest: "Hi {name}, you're on the {plan} plan. Upgrade now to unlock <benefit>." },
];
