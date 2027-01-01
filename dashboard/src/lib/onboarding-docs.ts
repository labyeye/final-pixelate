// Documents HR can ask a new joiner for. Shared by the dashboard, the API and the joining page.
export const ONBOARDING_DOCS = [
  { key: "pan", label: "PAN card", hint: "A clear photo or scan", ask: true },
  { key: "id_proof", label: "ID and address proof", hint: "Masked Aadhaar, passport or voter ID", ask: true },
  { key: "photo", label: "Passport size photo", hint: "Plain background, face clearly visible", ask: true },
  { key: "bank", label: "Bank proof", hint: "Cancelled cheque or first page of the passbook", ask: true },
  { key: "education", label: "Education certificate", hint: "Your highest qualification", ask: true },
  { key: "relieving", label: "Relieving letter", hint: "From your last company", ask: false },
  { key: "payslips", label: "Last 3 payslips", hint: "Put all three in one PDF", ask: false },
] as const;

export const DOC_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"];
export const MAX_DOC_BYTES = 8 * 1024 * 1024;

export type OfferFields = {
  name: string;
  role: string;
  type: string;
  startDate: string; // yyyy-mm-dd
  deadline: string; // yyyy-mm-dd, last day to accept
  salary: string;
  location: string;
  probation: string;
  terms: string; // one per line
};

export type DocState = {
  key: string;
  label: string;
  hint: string;
  status: "missing" | "uploaded" | "approved" | "rejected";
  filename?: string;
  reason?: string;
};

/** What the joining page shows. Nothing here may be private to HR. */
export type JoinState = {
  offer: OfferFields;
  version: string;
  offerSignedAt: string | null;
  ndaSignedAt: string | null;
  declined: boolean;
  deadlinePassed: boolean;
  docs: DocState[];
  complete: boolean;
};
