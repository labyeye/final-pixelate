// The usage reports (Overview, Usage & adoption, Accounts & features, Live) are the same for each product.
// Only the wording differs, and it lives here. Backends share the field names (employees, employeesActive, records...).
export type ReportProduct = "hrms" | "leads";
export type PlanKey = "paid" | "free" | "trial";

type Words = {
  people: string; // column and tile heading
  peopleNote: string;
  activeNote: string;
  peopleAdded: string;
  plans: Record<PlanKey, string>;
  records: [key: string, label: string][];
  publicFigures: [key: string, label: string][]; // safe to show outside; "companies", "employees", "employeesActive" or a record
  todo: { notStarted: string; upgrade: string; oneFeature: string };
  firstFeature: string;
  proper: string;
  days: string;
  activity: { title: string; note: string; marked: string; last: string; newLeads?: string };
};

export const WORDS: Record<ReportProduct, Words> = {
  hrms: {
    people: "Employees",
    peopleNote: "In all companies, without super admins",
    activeNote: "Marked attendance in the last 30 days",
    peopleAdded: "Employees added",
    plans: { paid: "Paid", free: "Free", trial: "Trial" },
    records: [["checkIns", "Check-ins"], ["payslips", "Payslips"], ["leaves", "Leave requests"], ["tasks", "Tasks"], ["km", "Km tracked by GPS"]],
    publicFigures: [
      ["companies", "companies registered"], ["employees", "employees managed"], ["employeesActive", "employees marked attendance in the last 30 days"],
      ["checkIns", "attendance check-ins recorded"], ["payslips", "payslips processed"], ["leaves", "leave requests handled"],
    ],
    todo: {
      notStarted: "Signed up but recorded nothing in the last 12 months. Offer help with setup.",
      upgrade: "On free or trial and using it properly. Pitch the paid plan.",
      oneFeature: "Active, but on a single feature. Show them payroll, leave or tasks.",
    },
    firstFeature: "attendance",
    proper: "Attendance on a third of days, plus one more feature",
    days: "Attendance days",
    activity: {
      title: "Attendance activity by company",
      note: "Active = at least one employee checked in or out in this window. Employees = everyone except super admins. Covers web and app together.",
      marked: "Marked attendance", last: "Last marked",
    },
  },
  leads: {
    people: "Team members",
    peopleNote: "Active logins in all companies, owners included",
    activeNote: "Updated a lead in the last 30 days",
    peopleAdded: "Team members added",
    plans: { paid: "Paid", free: "Not paid online", trial: "Trial" },
    records: [["leads", "Leads"], ["followUps", "Lead follow-ups"], ["quotations", "Quotations"], ["messages", "WhatsApp messages sent"], ["calls", "Calls"]],
    publicFigures: [
      ["companies", "companies registered"], ["leads", "leads managed"], ["followUps", "lead follow-ups recorded"],
      ["messages", "WhatsApp messages sent"], ["quotations", "quotations created"], ["calls", "calls made"],
    ],
    todo: {
      notStarted: "Signed up, but nobody recorded anything in the last 12 months. Leads may still be arriving by themselves. Offer help with setup.",
      upgrade: "Using it properly on trial, or on a plan with no online payment. Pitch the paid plan, or check if they paid another way.",
      oneFeature: "Active, but on a single feature. Show them WhatsApp, quotations or tasks.",
    },
    firstFeature: "followUps",
    proper: "Lead follow-ups on a third of days, plus one more feature",
    days: "Follow-up days",
    activity: {
      title: "Lead follow-ups by company",
      note: "Active = at least one person updated a lead or added a note in this window. Team = every active login, the owner included. Covers web and app together.",
      marked: "Worked on leads", last: "Last follow-up", newLeads: "New leads",
    },
  },
};
