// Settings and shapes of the Brand Guide Generator. No server code here: the page imports this too.
export const MODEL = process.env.BRAND_GUIDE_MODEL || "claude-sonnet-5-6";
export const DAILY_LIMIT = 5;
export const MAX_LOGO_BYTES = 5 * 1024 * 1024;

export const LANGUAGES = ["English", "Hindi", "Hinglish"] as const;
export type Language = (typeof LANGUAGES)[number];

export const ROLES = ["background", "soft", "text", "main", "supporting", "button"] as const;
export type Role = (typeof ROLES)[number];
export type Colour = { name: string; hex: string; role: Role; use_for: string; percent: number };

export type GuideContent = {
  brand_idea: string;
  logo_meaning: { title: string; text: string }[];
  colours: Colour[];
  fonts: { heading: string; body: string; fallback: string };
  logo_dos: string[];
  logo_donts: string[];
  tone_of_voice: string;
  sample_headlines: string[];
  stationery_notes: string[];
  signage_notes: string[];
};

export const CONTACT_FIELDS = ["person", "jobTitle", "phone", "email", "address"] as const;
export type GuideInput = {
  company: string;
  does: string;
  customers: string;
  country: string;
  colours: string;
  style: string;
  language: Language;
  contact: Record<(typeof CONTACT_FIELDS)[number], string>;
};

/** Longest text that fits its place in the template, and how many of each list the template shows. */
export const MAX = { brand_idea: 170, title: 45, meaning: 150, colourName: 24, use_for: 48, rule: 55, tone: 190, headline: 42, note: 105 };
export const COUNT = { logo_meaning: 3, logo_dos: 3, logo_donts: 3, sample_headlines: 2, stationery_notes: 3, signage_notes: 2 };

export type GuideStatus = "generating" | "ready" | "failed";
