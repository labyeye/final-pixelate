import { monthlyError, type PlanMonthly } from "@/lib/plan-usage";

export type SocialPlanStatus = "DRAFT" | "SENT" | "APPROVED" | "REJECTED";

export type SocialPlan = {
  _id?: string;
  planId?: string;
  status: SocialPlanStatus;
  title: string;
  subtitle: string;
  date: string;
  clientId: string;

  summary: string;
  targets: { metric: string; today: string; target: string }[];
  problems: { problem: string; impact: string; fix: string }[];
  audience: { who: string; wants: string; show: string }[];
  pillars: { name: string; share: string; ideas: string }[];
  deliverables: { item: string; qty: string }[];
  exclusions: string[];
  calendar: { week: string; day: string; format: string; idea: string; goal: string }[];
  roadmap: { phase: string; description: string; duration: string }[];
  festivals: { name: string; plan: string }[];
  ourWork: string[];
  clientWork: string[];
  reporting: string[];
  /** includes: one point per line. price 0 = shown as "To be discussed". */
  packages: { name: string; price: number; includes: string; recommended: boolean }[];
  adBudget: string;
  nextSteps: string[];
  terms: string[];
  /** What we count bookings against. Set on the Shoot Bookings page once the plan is approved. */
  monthly?: PlanMonthly;
};

/** The only fields the API accepts from the form. */
export const PLAN_FIELDS = [
  "status", "title", "subtitle", "date", "clientId", "summary", "targets", "problems", "audience", "pillars",
  "deliverables", "exclusions", "calendar", "roadmap", "festivals", "ourWork", "clientWork", "reporting",
  "packages", "adBudget", "nextSteps", "terms", "monthly",
] as const;

export const PLAN_STATUSES: SocialPlanStatus[] = ["DRAFT", "SENT", "APPROVED", "REJECTED"];

export function pickPlanFields(body: any): Partial<SocialPlan> {
  return Object.fromEntries(PLAN_FIELDS.filter((k) => body?.[k] !== undefined).map((k) => [k, body[k]]));
}

/** Returns what is wrong with the given fields, or "" when they are fine. */
export function planError(plan: Partial<SocialPlan>, partial = false): string {
  if ((!partial || plan.title !== undefined) && !String(plan.title || "").trim()) return "Title is required";
  if ((!partial || plan.clientId !== undefined) && !String(plan.clientId || "").trim()) return "Client is required";
  if (plan.status !== undefined && !PLAN_STATUSES.includes(plan.status)) return "Unknown status";
  if (plan.monthly !== undefined) return monthlyError(plan.monthly);
  return "";
}

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time

export const blankPlan = (): SocialPlan => ({
  status: "DRAFT",
  title: "Social Media Plan",
  subtitle: "",
  date: today(),
  clientId: "",
  summary: "",
  targets: [],
  problems: [],
  audience: [],
  pillars: [],
  deliverables: [],
  exclusions: [],
  calendar: [],
  roadmap: [],
  festivals: [],
  ourWork: [],
  clientWork: [],
  reporting: [],
  packages: [],
  adBudget: "",
  nextSteps: [],
  terms: [],
});

/** Starting content for a jewellery brand. Everything is editable in the form. */
export const jewelleryPlan = (): SocialPlan => ({
  ...blankPlan(),
  subtitle: "A 90-day plan to turn followers into store visits and orders",
  summary:
    "People look at jewellery online many times before they buy it from someone they trust. This plan does three jobs in order: show the jewellery beautifully, prove that the brand can be trusted, and make it easy to ask for a price or visit the store. We begin with 90 days, measure every month, and put more effort into whatever brings real enquiries.",
  targets: [
    { metric: "Enquiries per month (DM, WhatsApp, calls)", today: "", target: "2x of month 1" },
    { metric: "Accounts reached per month", today: "", target: "3x of month 1" },
    { metric: "Saves and shares per reel", today: "", target: "Up every month" },
    { metric: "Reply time on DMs and comments", today: "", target: "Within 2 working hours" },
    { metric: "Store visits that mention Instagram", today: "", target: "Counted from week 1" },
  ],
  problems: [
    {
      problem: "The page looks like a catalogue",
      impact: "Plain product photos get scrolled past. Nobody can tell how a piece looks when worn.",
      fix: "Show jewellery on real people: try-on reels, bridal looks and close-ups that catch the light.",
    },
    {
      problem: "Buyers are not sure they can trust it",
      impact: "Gold and diamonds are a big spend. Doubts about purity and making charges stop the sale.",
      fix: "Regular posts on hallmarking, certificates, making charges, exchange policy and customer stories.",
    },
    {
      problem: "“Price?” comments go cold",
      impact: "A buyer who waits a day for a reply has already messaged another jeweller.",
      fix: "Saved replies, a WhatsApp link on every post, and a price range or “starting from” where possible.",
    },
    {
      problem: "Posting happens only before festivals",
      impact: "Reach drops in the gaps, so festival posts reach fewer people just when it matters most.",
      fix: "A fixed calendar of 5 posts a week, with festival campaigns starting 3 to 4 weeks early.",
    },
    {
      problem: "No one knows what is bringing sales",
      impact: "Money goes into posts and boosts without knowing which ones brought a customer.",
      fix: "Ask every enquiry where they found you, track it in one sheet, and review it every month.",
    },
  ],
  audience: [
    {
      who: "Brides and their families",
      wants: "Full bridal sets, matching options, a safe and personal buying experience",
      show: "Bridal looks, set breakdowns, appointment booking",
    },
    {
      who: "Working women, 24 to 40",
      wants: "Light daily-wear pieces that go with office and party outfits",
      show: "Styling reels, “3 ways to wear it”, pieces under a set budget",
    },
    {
      who: "Gift buyers",
      wants: "Quick help choosing, clear budget, nice packing, on-time delivery",
      show: "Gift guides by budget, packing videos, last order dates",
    },
  ],
  pillars: [
    { name: "Show the beauty", share: "40%", ideas: "Try-on reels, close-ups, new arrivals, bridal looks" },
    { name: "Build trust", share: "25%", ideas: "Hallmark check, making charges explained, how a piece is made, reviews" },
    { name: "Help them choose", share: "20%", ideas: "Styling tips, necklace for each neckline, care tips, gift guides" },
    { name: "Ask for the sale", share: "15%", ideas: "Festival offers, store visit invites, limited pieces, WhatsApp catalogue" },
  ],
  deliverables: [
    { item: "Reels (concept, shoot, edit, caption)", qty: "12" },
    { item: "Carousel posts", qty: "4" },
    { item: "Single image posts", qty: "4" },
    { item: "Stories (new pieces, polls, reviews, offers)", qty: "20" },
    { item: "Shoot day at your store", qty: "1" },
    { item: "Ad campaigns set up and managed", qty: "2" },
    { item: "Monthly report and review call", qty: "1" },
  ],
  exclusions: [
    "Ad spend, which is paid directly to Meta from your own ad account",
    "Model, make-up artist, influencer and location fees, shared for approval before booking",
    "Website, printing and packaging design",
  ],
  calendar: [
    { week: "Week 1: Meet the brand", day: "Mon", format: "Reel", idea: "Store walk-through ending on your signature piece", goal: "Reach" },
    { week: "Week 1: Meet the brand", day: "Tue", format: "Carousel", idea: "How to check a hallmark in 4 simple steps", goal: "Trust" },
    { week: "Week 1: Meet the brand", day: "Wed", format: "Reel", idea: "One necklace, three outfits", goal: "Saves" },
    { week: "Week 1: Meet the brand", day: "Fri", format: "Post", idea: "The story of who started the brand and why", goal: "Trust" },
    { week: "Week 1: Meet the brand", day: "Sat", format: "Reel", idea: "New arrivals tried on, with a WhatsApp link", goal: "Enquiry" },
    { week: "Week 2: Bridal", day: "Mon", format: "Reel", idea: "Complete bridal look, one piece at a time", goal: "Reach" },
    { week: "Week 2: Bridal", day: "Tue", format: "Carousel", idea: "Bridal jewellery checklist: what to book and when", goal: "Saves" },
    { week: "Week 2: Bridal", day: "Wed", format: "Reel", idea: "A bride picks her set (with her permission)", goal: "Trust" },
    { week: "Week 2: Bridal", day: "Fri", format: "Post", idea: "Hero photo of one bridal set, with its details", goal: "Enquiry" },
    { week: "Week 2: Bridal", day: "Sat", format: "Reel", idea: "Invitation to book a private bridal appointment", goal: "Store visit" },
    { week: "Week 3: How it is made", day: "Mon", format: "Reel", idea: "From sketch to finished ring at the workbench", goal: "Reach" },
    { week: "Week 3: How it is made", day: "Tue", format: "Carousel", idea: "What making charges are and how we work them out", goal: "Trust" },
    { week: "Week 3: How it is made", day: "Wed", format: "Reel", idea: "Close-up of stone setting, natural sound only", goal: "Reach" },
    { week: "Week 3: How it is made", day: "Fri", format: "Post", idea: "Meet the craftsman behind the piece", goal: "Trust" },
    { week: "Week 3: How it is made", day: "Sat", format: "Reel", idea: "Old gold turned into a new design", goal: "Enquiry" },
    { week: "Week 4: Daily wear and gifts", day: "Mon", format: "Reel", idea: "Office to dinner with the same earrings", goal: "Reach" },
    { week: "Week 4: Daily wear and gifts", day: "Tue", format: "Carousel", idea: "Gift guide with three budgets", goal: "Saves" },
    { week: "Week 4: Daily wear and gifts", day: "Wed", format: "Reel", idea: "How to clean gold jewellery at home", goal: "Saves" },
    { week: "Week 4: Daily wear and gifts", day: "Fri", format: "Post", idea: "A customer review with the piece they bought", goal: "Trust" },
    { week: "Week 4: Daily wear and gifts", day: "Sat", format: "Reel", idea: "Packing an order, then how to place yours", goal: "Enquiry" },
  ],
  roadmap: [
    { phase: "Set up", description: "Page audit, bio and highlights, WhatsApp link, saved replies, enquiry sheet, starting numbers noted, first shoot", duration: "Week 1 to 2" },
    { phase: "Launch", description: "Calendar goes live at 5 posts a week, stories begin, every enquiry goes into the sheet", duration: "Week 3 to 4" },
    { phase: "Grow", description: "Ads on the reels that already work, first bridal campaign, more of the best topics", duration: "Month 2" },
    { phase: "Scale", description: "Retarget people who enquired, creator tie-ups if approved, festival campaign, plan for next quarter", duration: "Month 3" },
  ],
  festivals: [
    { name: "Wedding season", plan: "Bridal sets and appointments" },
    { name: "Valentine’s Day", plan: "Gifts by budget" },
    { name: "Akshaya Tritiya", plan: "Gold coins and pre-booking" },
    { name: "Raksha Bandhan", plan: "Light gifts for sisters" },
    { name: "Karwa Chauth", plan: "Mangalsutra and bangles" },
    { name: "Dhanteras and Diwali", plan: "Biggest campaign of the year" },
  ],
  ourWork: [
    "Monthly calendar, scripts and captions",
    "Shoot, edit and design",
    "Posting, stories and hashtags",
    "Ad set-up and weekly checks",
    "Replying to common questions and passing on serious buyers",
    "Monthly report with next steps",
  ],
  clientWork: [
    "One person who can approve content",
    "Approval or changes within 48 hours",
    "Jewellery and store access on shoot day",
    "Correct prices, purity and offer details",
    "Calling back the enquiries we pass on",
    "Page and ad account access",
  ],
  reporting: [
    "Weekly: a short WhatsApp update with posts done, best post and enquiries",
    "Monthly: a report and a 30-minute call on what worked, what did not and what changes",
    "Day 90: full review against the targets, then we decide the next quarter together",
  ],
  packages: [
    { name: "Starter", price: 0, includes: "6 reels\n6 posts\n12 stories\nHalf-day shoot\nMonthly report", recommended: false },
    { name: "Growth", price: 0, includes: "12 reels\n8 posts\n20 stories\n1 shoot day\n2 ad campaigns managed\nMonthly report and call", recommended: true },
    { name: "Premium", price: 0, includes: "20 reels\n10 posts\nDaily stories\n2 shoot days\n4 ad campaigns managed\nCreator tie-ups managed\nReport and call every 2 weeks", recommended: false },
  ],
  adBudget: "Ad spend is separate from the monthly fee and is paid directly to Meta. We agree the amount together before any campaign starts.",
  nextSteps: [
    "Choose a package and sign this plan",
    "Share page access and name one person for approvals",
    "We do the audit and fix the shoot date",
    "The first month’s calendar comes to you for approval",
  ],
  terms: [
    "The monthly fee is paid in advance at the start of each month.",
    "Each post includes 2 rounds of changes. A new shoot or a new idea is charged separately.",
    "Posts delayed by late approval or missing material move to the next free slot.",
    "Targets are goals we work towards and not a guarantee, as results also depend on price, stock and follow-up.",
    "Either side can stop with 30 days’ written notice.",
  ],
});
