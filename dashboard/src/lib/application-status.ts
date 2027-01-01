// Hiring stages, in order. "hired" = offer accepted, "joined" = first day done.
export const APPLICATION_STATUSES = [
  "pending", "reviewing", "shortlisted", "interview", "offered", "hired", "joined", "rejected",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  pending: "Pending",
  reviewing: "Reviewing",
  shortlisted: "Shortlisted",
  interview: "Interview",
  offered: "Offered",
  hired: "Hired",
  joined: "Joined",
  rejected: "Rejected",
};

export const isApplicationStatus = (v: unknown): v is ApplicationStatus =>
  APPLICATION_STATUSES.includes(v as ApplicationStatus);
