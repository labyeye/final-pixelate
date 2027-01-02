// What a leaver is asked and has to hand over, by role. Shared by the dashboard, the API and the exit page.
export const REASONS = { resigned: "Resigned", contract_end: "Contract ended", terminated: "Ended by the company", other: "Other" } as const;
export type Reason = keyof typeof REASONS;

export type Question = { key: string; label: string; options?: string[] };
export type Item = { key: string; label: string };
type Group = { label: string; match: RegExp; questions: [key: string, label: string][]; items: [key: string, label: string][] };

export const GROUPS = {
  developer: {
    label: "Developer",
    match: /developer|(web|app|software|game) develop|engineer|programmer|full.?stack|front.?end|back.?end|devops|software|\bqa\b|tester|\bit\b/i,
    questions: [
      ["projects", "Which projects are you working on, and what is left in each one?"],
      ["code", "Is all your code pushed? Write the repository and branch names."],
      ["deploy", "How is each of your projects deployed, and on which server?"],
      ["bugs", "Which known bugs or risky parts should the next developer know about?"],
      ["jobs", "Which services, domains, cron jobs or API accounts run under your own login or email?"],
    ],
    items: [
      ["code", "Push all code to the company repository"],
      ["repo_access", "Move the repositories you own to the company account"],
      ["server_keys", "Hand over server, database and API access, and remove your SSH keys"],
    ],
  },
  designer: {
    label: "Designer",
    match: /design|ui.?\/?ux|illustrat|animat/i,
    questions: [
      ["projects", "Which designs are not finished, and what did the client ask for last?"],
      ["files", "Where are the editable files (Figma, PSD, AI) for each client?"],
      ["fonts", "Which paid fonts, stock pictures or plugins did you use, and whose account are they on?"],
    ],
    items: [
      ["sources", "Put all editable design files in the company drive"],
      ["design_access", "Move your Figma, Canva and Adobe files to the company account"],
    ],
  },
  editor: {
    label: "Video editor",
    match: /edit(or|ing)/i,
    questions: [
      ["projects", "Which videos are not finished, and which changes are still open?"],
      ["files", "Where are the project files, raw footage and final exports for each client?"],
      ["assets", "Which music, templates or plugins did you use, and whose licence are they on?"],
    ],
    items: [
      ["sources", "Copy project files and final exports to the company drive"],
      ["drives", "Return hard disks and memory cards"],
    ],
  },
  camera: {
    label: "Camera and shoots",
    match: /camera|photograph|videograph|cinemato|drone|shoot/i,
    questions: [
      ["shoots", "Which shoots are booked with you after your last day? Write the client, date and place."],
      ["footage", "Is there any footage you have not handed over yet? Where is it?"],
      ["gear_state", "Is any camera, lens, light or drone damaged, missing or in repair?"],
    ],
    items: [
      ["gear", "Return cameras, lenses, lights, tripods and batteries"],
      ["footage", "Hand over all raw photos and footage"],
    ],
  },
  content: {
    label: "Content and social media",
    match: /content|writer|copy|social|blog|reel/i,
    questions: [
      ["accounts", "Which client pages and accounts do you manage?"],
      ["calendar", "Which posts are scheduled, and which are waiting for approval?"],
      ["tone", "What does each client like or dislike? Write what the next person must know."],
    ],
    items: [
      ["social_access", "Hand over access to all client social media accounts"],
      ["calendar", "Share the content calendar, drafts and captions"],
    ],
  },
  marketing: {
    label: "Marketing and SEO",
    match: /marketing|\bseo\b|\bads?\b|performance|growth/i,
    questions: [
      ["campaigns", "Which campaigns are running now, and what is the budget and goal of each one?"],
      ["ad_accounts", "Which ad, Analytics and Search Console accounts do you have access to?"],
      ["seo_work", "What is the next step for each client, and what has not worked?"],
    ],
    items: [
      ["ad_access", "Hand over admin access to ad, Analytics and Search Console accounts"],
      ["reports", "Share the latest reports and keyword lists"],
    ],
  },
  sales: {
    label: "Sales",
    match: /sales|business dev|\bbd[ae]\b|telecall|lead gen/i,
    questions: [
      ["leads", "Which leads are open, and when is the next follow-up for each one?"],
      ["promises", "Did you promise a client any price, discount or date that is not written down?"],
      ["payments", "Which client payments were you following up?"],
    ],
    items: [
      ["lead_list", "Hand over the full list of leads and contacts"],
      ["sim", "Return the company SIM and move business chats to the company number"],
    ],
  },
  manager: {
    label: "Manager",
    match: /^manager$|(project|operations?|team|account|general|office|branch|studio|product|client)s? (manager|lead|head)|team lead|\bhead\b|co-?ordinator/i,
    questions: [
      ["team", "Who reports to you, and who should take over each part of your work?"],
      ["clients", "Which clients talk to you directly, and what is open with each one?"],
      ["decisions", "Which decisions, approvals or vendor talks are not finished?"],
    ],
    items: [
      ["handover_call", "Hold a handover call with the person taking over"],
      ["client_intro", "Introduce your clients to their new contact"],
    ],
  },
  office: {
    label: "HR, accounts and office",
    match: /\bhr\b|human res|recruit|account(s|ant)|financ|\badmin|recept|office/i,
    questions: [
      ["pending", "Which payments, filings, salaries or hirings are not finished? Write the due dates."],
      ["records", "Where are the files and registers you keep?"],
      ["vendors", "Which banks, vendors or government portals use your phone number or email?"],
    ],
    items: [
      ["records", "Hand over files, registers and bills"],
      ["portals", "Change the contact number and email on bank and government portals"],
    ],
  },
} satisfies Record<string, Group>;
export type GroupKey = keyof typeof GROUPS;
export const GROUP_KEYS = Object.keys(GROUPS) as GroupKey[];

/** "Camera Man & Editor" gives both groups. Empty when the role is not known: only the common questions are asked. */
export const groupsFor = (role: string) => GROUP_KEYS.filter((k) => GROUPS[k].match.test(role.trim()));

/** Every question and item for these groups, the common ones included. */
export function planFor(groups: GroupKey[], reason: Reason): { questions: Question[]; items: Item[] } {
  const own = GROUP_KEYS.filter((k) => groups.includes(k));
  return {
    questions: [
      ...own.flatMap((g) => GROUPS[g].questions.map(([key, label]) => ({ key: `${g}.${key}`, label }))),
      { key: "logins", label: "Which company or client accounts can you still open? Write only the account names, never a password." },
      { key: "takeover", label: "Is there anything else the next person should know?" },
      ...(reason === "resigned" ? [{ key: "why", label: "What is the main reason you are leaving?" }] : []),
      { key: "good", label: "What did you like about working here?" },
      { key: "better", label: "What should we do better?" },
      { key: "again", label: "Would you work with us again?", options: ["Yes", "Maybe", "No"] },
    ],
    items: [
      ...own.flatMap((g) => GROUPS[g].items.map(([key, label]) => ({ key: `${g}.${key}`, label }))),
      { key: "laptop", label: "Return the laptop, charger and other devices" },
      { key: "idcard", label: "Return the ID card, keys and access card" },
      { key: "data", label: "Delete company and client files from your own phone and computer" },
      { key: "groups", label: "Leave company and client WhatsApp groups" },
    ],
  };
}

export type ItemState = Item & { status: "open" | "done" | "na" | "approved" | "rejected"; note?: string; reason?: string };

/** What the exit page shows. Nothing here may be private to HR. */
export type ExitState = {
  name: string;
  role: string;
  lastDay: string; // yyyy-mm-dd
  version: string;
  questions: Question[];
  answers: Record<string, string>;
  answeredAt: string | null;
  items: ItemState[];
  signedAt: string | null;
  finished: boolean;
  letter: boolean;
};

export const MAX_ANSWER = 3000;
export const MAX_NOTE = 300;
export const itemReady = (i: ItemState) => i.status === "done" || i.status === "na" || i.status === "approved";

export type ExitPerson = {
  key: string; // "user:<id>" | "application:<id>"
  userId?: string;
  applicationId?: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  joinDate: string;
};
