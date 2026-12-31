// The usage reports (Overview, Usage & adoption, Accounts & features, Live) are the same for each product.
// Only the wording differs, and it lives here. Backends share the field names (employees, employeesActive, records...).
export type ReportProduct = "hrms" | "leads" | "gym" | "play" | "care" | "transport";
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

const shared = (w: { team: string; client: string; first: string; next: string; records: Words["records"]; publicFigures: Words["publicFigures"] }): Words => ({
  people: "Team members",
  peopleNote: w.team,
  activeNote: "Opened the product in the last 30 days",
  peopleAdded: "Team members added",
  plans: { paid: "Paid", free: "Not paid online", trial: "Trial" },
  records: w.records,
  publicFigures: w.publicFigures,
  todo: {
    notStarted: "Signed up but recorded nothing in the last 12 months. Offer help with setup.",
    upgrade: "Using it properly on trial, or on a plan with no online payment. Pitch the paid plan, or check if they paid another way.",
    oneFeature: `Active, but on a single feature. Show them ${w.next}.`,
  },
  firstFeature: w.first,
  proper: "Something recorded on a third of days, in at least two features",
  days: "Days in use",
  activity: {
    title: `Activity by ${w.client}`,
    note: "Active = at least one team member opened the product in this window. Covers web and app together.",
    marked: "Opened the product", last: "Last opened",
  },
});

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
  // The four below share one backend report (utils/crmReports): "employeesActive" and "marked" = team members who opened
  // the product, "days" = days on which anybody recorded something.
  gym: shared({
    team: "Team logins of all gyms, without members", client: "gym", first: "attendance",
    records: [["members", "Members"], ["memberships", "Memberships sold"], ["invoices", "Bills and receipts"], ["attendance", "Member check-ins"], ["messages", "WhatsApp messages sent"]],
    publicFigures: [["companies", "gyms registered"], ["members", "members managed"], ["memberships", "memberships sold"], ["attendance", "check-ins recorded"], ["invoices", "bills and receipts made"]],
    next: "attendance, billing or workout plans",
  }),
  play: shared({
    team: "Team logins of all academies, without parents", client: "academy", first: "studentAttendance",
    records: [["students", "Students"], ["studentAttendance", "Student attendance"], ["fees", "Fee subscriptions"], ["events", "Events"], ["bookings", "Facility bookings"]],
    publicFigures: [["companies", "academies registered"], ["students", "students managed"], ["studentAttendance", "attendance entries recorded"], ["fees", "fee subscriptions handled"], ["events", "events organised"]],
    next: "student attendance, fees or events",
  }),
  care: shared({
    team: "Team logins of all clinics, without patients", client: "clinic", first: "appointments",
    records: [["patients", "Patients"], ["appointments", "Appointments"], ["consultations", "Consultations"], ["invoices", "Invoices"], ["lab", "Lab orders"]],
    publicFigures: [["companies", "clinics registered"], ["patients", "patients registered"], ["appointments", "appointments booked"], ["consultations", "consultations recorded"], ["invoices", "invoices made"]],
    next: "appointments, consultations or billing",
  }),
  transport: shared({
    team: "Logins of all organizations, drivers included", client: "organization", first: "tripUpdates",
    records: [["vehicles", "Vehicles"], ["passengers", "Passengers"], ["trips", "Trips"], ["fuel", "Fuel logs"], ["documents", "Documents"]],
    publicFigures: [["companies", "organizations registered"], ["vehicles", "vehicles managed"], ["passengers", "passengers managed"], ["trips", "trips planned"], ["fuel", "fuel entries recorded"]],
    next: "trips, live tracking or fuel logs",
  }),
};
