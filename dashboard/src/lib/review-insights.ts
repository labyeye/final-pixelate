/** One line on the Review Insights page: a rating someone gave, or one we asked for and did not get. */
export type ReviewRow = {
  id: string;
  source: "whatsapp" | "website";
  name: string;
  phone?: string;
  /** What it is about: a demo shoot, an invoice, a service. */
  about: string;
  /** Out of 5; null when they have not answered. */
  score: number | null;
  /** Their words: the review text, or what they wrote on WhatsApp after tapping a rating. */
  comment?: string;
  state: "answered" | "waiting" | "failed";
  failReason?: string;
  at: string;
};

export const LOW_SCORE = 3;
export const scoreWord = (score: number) => (score >= 5 ? "Excellent" : score >= 4 ? "Good" : score >= 3 ? "Okay" : "Needs improvement");
