const STATUS_PRESENTATION: Record<
  string,
  { label: string; className: string }
> = {
  active: { label: "Active", className: "border-green-300 bg-green-100 text-green-700" },
  accepted: { label: "Accepted", className: "border-green-300 bg-green-100 text-green-700" },
  approved: { label: "Approved", className: "border-green-300 bg-green-100 text-green-700" },
  backlog: { label: "Backlog", className: "border-slate-300 bg-slate-100 text-slate-700" },
  closed: { label: "Closed", className: "border-slate-300 bg-slate-100 text-slate-700" },
  completed: { label: "Completed", className: "border-green-300 bg-green-100 text-green-700" },
  cancelled: { label: "Cancelled", className: "border-red-300 bg-red-100 text-red-700" },
  canceled: { label: "Cancelled", className: "border-red-300 bg-red-100 text-red-700" },
  draft: { label: "Draft", className: "border-slate-300 bg-slate-100 text-slate-700" },
  due: { label: "Due", className: "border-amber-300 bg-amber-100 text-amber-800" },
  expired: { label: "Expired", className: "border-red-300 bg-red-100 text-red-700" },
  failed: { label: "Failed", className: "border-red-300 bg-red-100 text-red-700" },
  in_progress: { label: "In Progress", className: "border-amber-300 bg-amber-100 text-amber-800" },
  "in progress": { label: "In Progress", className: "border-amber-300 bg-amber-100 text-amber-800" },
  in_review: { label: "In Review", className: "border-amber-300 bg-amber-100 text-amber-800" },
  issues: { label: "Issues", className: "border-red-300 bg-red-100 text-red-700" },
  inactive: { label: "Inactive", className: "border-slate-300 bg-slate-100 text-slate-700" },
  new: { label: "New", className: "border-blue-300 bg-blue-100 text-blue-700" },
  not_started: { label: "Not Started", className: "border-slate-300 bg-slate-100 text-slate-700" },
  overdue: { label: "Overdue", className: "border-red-300 bg-red-100 text-red-700" },
  paid: { label: "Paid", className: "border-green-300 bg-green-100 text-green-700" },
  partial: { label: "Partial", className: "border-amber-300 bg-amber-100 text-amber-800" },
  pending: { label: "Pending", className: "border-amber-300 bg-amber-100 text-amber-800" },
  rejected: { label: "Rejected", className: "border-red-300 bg-red-100 text-red-700" },
  resolved: { label: "Resolved", className: "border-green-300 bg-green-100 text-green-700" },
  sent: { label: "Sent", className: "border-blue-300 bg-blue-100 text-blue-700" },
  suspended: { label: "Suspended", className: "border-red-300 bg-red-100 text-red-700" },
  todo: { label: "To Do", className: "border-slate-300 bg-slate-100 text-slate-700" },
  trial: { label: "Trial", className: "border-amber-300 bg-amber-100 text-amber-800" },
  trialing: { label: "Trial", className: "border-amber-300 bg-amber-100 text-amber-800" },
};

function normalizeStatus(status: string) {
  return status.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function labelForUnknownStatus(status: string) {
  return status
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function getStatusPresentation(status?: string | null) {
  if (!status?.trim()) {
    return {
      label: "—",
      className: "border-slate-300 bg-slate-100 text-slate-700",
    };
  }

  const normalized = normalizeStatus(status);
  return (
    STATUS_PRESENTATION[normalized] ?? {
      label: labelForUnknownStatus(status),
      className: "border-slate-300 bg-slate-100 text-slate-700",
    }
  );
}
