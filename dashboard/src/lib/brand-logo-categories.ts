// Where a client logo strip can appear on the website.
// "general" = every page that has no more specific category (home, about, contact, ...).
export const BRAND_LOGO_CATEGORIES: { value: string; label: string; group: string }[] = [
  { value: "general", label: "General (Home, About, Contact, other pages)", group: "General" },
  { value: "web-development", label: "Web Development", group: "Services" },
  { value: "app-development", label: "App Development", group: "Services" },
  { value: "software-development", label: "Software Development", group: "Services" },
  { value: "digital-marketing", label: "Digital Marketing", group: "Services" },
  { value: "video-editing", label: "Video Editing", group: "Services" },
  { value: "uiux-branding", label: "UI/UX & Branding", group: "Services" },
  { value: "hosting-maintenance", label: "Hosting & Maintenance", group: "Services" },
  { value: "attendance", label: "Attendance & Payroll (NestHR)", group: "Products" },
  { value: "lead", label: "Lead Management", group: "Products" },
  { value: "gym", label: "Gym Management", group: "Products" },
  { value: "academy", label: "Academy Management", group: "Products" },
  { value: "clinic", label: "Clinic Management", group: "Products" },
  { value: "counter-billing", label: "Counter Billing", group: "Products" },
  { value: "fmcg", label: "FMCG, Retail & Wholesale", group: "Products" },
  { value: "gst-billing", label: "GST Billing", group: "Products" },
  { value: "hotel", label: "Hotel Management", group: "Products" },
  { value: "library", label: "Library Management", group: "Products" },
  { value: "school", label: "School Management", group: "Products" },
  { value: "transport", label: "Transport Management", group: "Products" },
];

export const BRAND_LOGO_CATEGORY_VALUES = BRAND_LOGO_CATEGORIES.map((c) => c.value);
