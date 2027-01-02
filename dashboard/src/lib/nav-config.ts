import { WhatsAppIcon } from "@/components/nest-hr-wa/wa-icon";
import {
  Settings2,
  LayoutDashboard,
  BarChart as BarChartIcon,
  Activity,
  Users,
  Megaphone,
  LifeBuoy,
  UserPlus,
  LogOut,
  Lock,
  Star,
  FileText,
  Receipt,
  SquareCheck,
  Briefcase,
  BoxIcon,
  DollarSign as DollarIcon,
  Code,
  Image as ImageIcon,
  PlayCircle,
  CalendarDays,
  Settings,
  Mail,
  CreditCard,
  Wallet,
  BookOpen,
  Headphones,
  Trash2,
  Zap,
  Rocket,
  MessageCircle,
  Building2,
  Palette,
  Tag,
  Send,
  Ticket,
  Clock,
} from "lucide-react";

export const defaultStaffAllowed = [
  "/dashboard",
  "/account-security",
  "/blogs",
  "/work-gallery",
  "/brand-logos",
  "/meetings",
  "/my-work",
  "/dashboard/bulk-messaging",
  "/dashboard/campaigns",
  "/dashboard/whatsapp-inbox",
  "/dashboard/whatsapp-webhook",
  "/reviews",
  "/quotations",
  "/quotations/create",
  "/social-plans",
];

const item = (href: string, label: string, icon: typeof Users) => ({ href, label, adminOnly: true, icon });
// The WhatsApp campaign pages every product has (components/nest-hr-wa/pages.tsx).
const whatsappPages = (dir: string) =>
  [
    ["lifecycle", "Lifecycle & Renewals"],
    ["engagement", "Engagement & Retention"],
    ["announcements", "Announcements & Offers"],
    ["custom", "Custom Audience"],
    ["single", "Single Message"],
    ["inbox", "Inbox"],
    ["campaigns", "Campaign History"],
  ].map(([page, label]) => ({ ...item(`/${dir}/whatsapp/${page}`, label, WhatsAppIcon as typeof Users), sub: "WhatsApp Campaign" }));

// Agency pages first, then one group per product. Keep whatsappPages last in a
// group: the mobile menu prints items in order, under its "WhatsApp Campaign" heading.
export const navGroups = [
  {
    title: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", adminOnly: false, icon: LayoutDashboard },
      { href: "/my-work", label: "My Work", adminOnly: false, icon: SquareCheck },
      { href: "/analytics", label: "Analytics", adminOnly: false, icon: BarChartIcon },
      { href: "/dashboard/reports", label: "Reports", adminOnly: true, icon: FileText },
    ],
  },
  {
    title: "Sales",
    items: [
      { href: "/quotations", label: "Quotations", adminOnly: false, icon: FileText },
      { href: "/social-plans", label: "Social Plans", adminOnly: false, icon: Megaphone },
      { href: "/services", label: "Services", adminOnly: true, icon: Code },
      { href: "/modules", label: "Modules", adminOnly: true, icon: BoxIcon },
    ],
  },
  {
    title: "Clients",
    items: [
      { href: "/clients", label: "Clients", adminOnly: false, icon: Users },
      { href: "/onboarding", label: "Onboarding", adminOnly: false, icon: UserPlus },
      { href: "/nda-approval", label: "NDA Approval", adminOnly: false, icon: Lock },
      { href: "/agreements", label: "Agreements", adminOnly: false, icon: FileText },
      { href: "/brand-guide", label: "Brand Guide", adminOnly: false, icon: Palette },
      { href: "/portal", label: "Client Portal", adminOnly: true, icon: Palette },
      { href: "/support", label: "Support", adminOnly: false, icon: Headphones },
    ],
  },
  {
    title: "Projects & Work",
    items: [
      { href: "/projects", label: "Projects", adminOnly: false, icon: Briefcase },
      { href: "/tasks", label: "Tasks", adminOnly: false, icon: SquareCheck },
      { href: "/meetings", label: "Meetings", adminOnly: false, icon: CalendarDays },
      { href: "/bookings", label: "Shoot Bookings", adminOnly: true, icon: CalendarDays },
      { href: "/inventory", label: "Inventory", adminOnly: false, icon: BoxIcon },
    ],
  },
  {
    title: "Finance",
    items: [
      { href: "/invoicing", label: "Invoicing", adminOnly: true, icon: Receipt },
      { href: "/dashboard/payments", label: "Payments", adminOnly: true, icon: DollarIcon },
      { href: "/hour-packs", label: "Hour Packs", adminOnly: true, icon: Clock },
      { href: "/expenses", label: "Expenses", adminOnly: true, icon: Wallet },
      { href: "/emi", label: "EMI Tracker", adminOnly: true, icon: CreditCard },
    ],
  },
  {
    title: "Marketing",
    items: [
      { href: "/reviews", label: "Reviews", adminOnly: false, icon: Star },
      { href: "/review-insights", label: "Review Insights", adminOnly: true, icon: BarChartIcon },
      { href: "/newsletter", label: "Newsletter", adminOnly: true, icon: Mail },
    ],
  },
  {
    title: "WhatsApp",
    items: [
      { href: "/dashboard/whatsapp-inbox", label: "WhatsApp Inbox", adminOnly: false, icon: WhatsAppIcon },
      { href: "/dashboard/whatsapp-send", label: "Send Message", adminOnly: true, icon: WhatsAppIcon },
      { href: "/dashboard/whatsapp-templates", label: "WhatsApp Templates", adminOnly: true, icon: WhatsAppIcon },
      { href: "/dashboard/whatsapp-webhook", label: "Webhook Log", adminOnly: false, icon: WhatsAppIcon },
    ],
  },
  {
    title: "Website Content",
    items: [
      { href: "/announcement-bar", label: "Announcements", adminOnly: true, icon: Megaphone },
      { href: "/blogs", label: "Blogs", adminOnly: true, icon: FileText },
      { href: "/work-gallery", label: "Work Gallery", adminOnly: true, icon: ImageIcon },
      { href: "/brand-logos", label: "Client Logos", adminOnly: true, icon: ImageIcon },
      { href: "/photo-galleries", label: "Photos", adminOnly: true, icon: ImageIcon },
      { href: "/reels", label: "Reels", adminOnly: true, icon: PlayCircle },
      { href: "/about-us-team", label: "About Us Team", adminOnly: true, icon: Users },
    ],
  },
  {
    title: "Team & Hiring",
    items: [
      { href: "/careers", label: "Careers", adminOnly: true, icon: UserPlus },
      { href: "/offboarding", label: "Offboarding", adminOnly: true, icon: LogOut },
      { href: "/developers-and-editors", label: "Developers", adminOnly: true, icon: Code },
    ],
  },
  {
    title: "Hosting & Servers",
    items: [
      { href: "/hosting", label: "Hosting", adminOnly: true, icon: BoxIcon },
      { href: "/infrastructure", label: "Servers & VPS", adminOnly: true, icon: BoxIcon },
      { href: "/db-manager", label: "Database Manager", adminOnly: true, icon: Settings2 },
      { href: "/product-health", label: "Usage & Health", adminOnly: true, icon: Activity },
    ],
  },
  {
    title: "Security & Settings",
    items: [
      { href: "/account-security", label: "Account Security", adminOnly: false, icon: Lock },
      { href: "/login-audit", label: "Sign-in Audit", adminOnly: true, icon: Lock },
      { href: "/change-log", label: "Change Log", adminOnly: true, icon: Clock },
      { href: "/erp-console", label: "ERP Console", adminOnly: true, icon: Zap },
      { href: "/trash", label: "Trash", adminOnly: true, icon: Trash2 },
      { href: "/dashboard/settings", label: "Settings", adminOnly: true, icon: Settings },
    ],
  },
  {
    title: "Nest HR",
    section: "Products",
    items: [
      { href: "/nest-hr/insights", label: "Insights", adminOnly: true, icon: BarChartIcon },
      { href: "/nest-hr/metrics", label: "Live Metrics", adminOnly: true, icon: Activity },
      { href: "/nest-hr/accounts", label: "Accounts & Control", adminOnly: true, icon: Settings2 },
      { href: "/nest-hr/invoices", label: "NestHR Invoices", adminOnly: true, icon: Receipt },
      { href: "/nest-hr/credit-bills", label: "WhatsApp Credit Bills", adminOnly: true, icon: Receipt },
      { href: "/nest-hr/offers", label: "Offer Codes", adminOnly: true, icon: Tag },
      { href: "/nest-hr/support", label: "Support", adminOnly: true, icon: Headphones },
      ...whatsappPages("nest-hr"),
    ],
  },
  {
    title: "Nest Leads",
    section: "Products",
    items: [
      { href: "/nest-leads/insights", label: "Insights", adminOnly: true, icon: BarChartIcon },
      { href: "/nest-leads/metrics", label: "Live Metrics", adminOnly: true, icon: Activity },
      { href: "/nest-leads/accounts", label: "Accounts & Control", adminOnly: true, icon: Settings2 },
      { href: "/nest-leads/invoices", label: "NestLeads Invoices", adminOnly: true, icon: Receipt },
      { href: "/nest-leads/offers", label: "Offer Codes", adminOnly: true, icon: Tag },
      { href: "/nest-leads/support", label: "Support", adminOnly: true, icon: Headphones },
      ...whatsappPages("nest-leads"),
    ],
  },
  {
    title: "Nest Gym",
    section: "Products",
    items: [
      { href: "/nest-gym/insights", label: "Insights", adminOnly: true, icon: BarChartIcon },
      { href: "/nest-gym/metrics", label: "Live Metrics", adminOnly: true, icon: Activity },
      { href: "/nest-gym/accounts", label: "Subscriptions & Accounts", adminOnly: true, icon: Settings2 },
      { href: "/nest-gym/invoices", label: "NestGym Invoices", adminOnly: true, icon: Receipt },
      { href: "/nest-gym/credit-bills", label: "WhatsApp Credit Bills", adminOnly: true, icon: Receipt },
      { href: "/nest-gym/support", label: "Support", adminOnly: true, icon: Headphones },
      ...whatsappPages("nest-gym"),
    ],
  },
  {
    title: "Nest Academy",
    section: "Products",
    items: [
      { href: "/nest-play/insights", label: "Insights", adminOnly: true, icon: BarChartIcon },
      { href: "/nest-play/metrics", label: "Live Metrics", adminOnly: true, icon: Activity },
      { href: "/nest-play/accounts", label: "Subscriptions & Accounts", adminOnly: true, icon: Settings2 },
      { href: "/nest-play/invoices", label: "NestAcademy Invoices", adminOnly: true, icon: Receipt },
      { href: "/nest-play/credit-bills", label: "WhatsApp Credit Bills", adminOnly: true, icon: Receipt },
      { href: "/nest-play/coupons", label: "NestAcademy Coupons", adminOnly: true, icon: Ticket },
      { href: "/nest-play/support", label: "Support", adminOnly: true, icon: Headphones },
      ...whatsappPages("nest-play"),
    ],
  },
  {
    title: "Nest Doc",
    section: "Products",
    items: [
      { href: "/nest-care/insights", label: "Insights", adminOnly: true, icon: BarChartIcon },
      { href: "/nest-care/metrics", label: "Live Metrics", adminOnly: true, icon: Activity },
      { href: "/nest-care/accounts", label: "Subscriptions & Accounts", adminOnly: true, icon: Settings2 },
      { href: "/nest-care/invoices", label: "NestDoc Invoices", adminOnly: true, icon: Receipt },
      { href: "/nest-care/credit-bills", label: "WhatsApp Credit Bills", adminOnly: true, icon: Receipt },
      { href: "/nest-care/support", label: "Support", adminOnly: true, icon: Headphones },
      ...whatsappPages("nest-care"),
    ],
  },
  {
    title: "Nest Transport",
    section: "Products",
    items: [
      { href: "/nest-transport/insights", label: "Insights", adminOnly: true, icon: BarChartIcon },
      { href: "/nest-transport/metrics", label: "Live Metrics", adminOnly: true, icon: Activity },
      { href: "/nest-transport/accounts", label: "Accounts & Control", adminOnly: true, icon: Settings2 },
      { href: "/nest-transport/invoices", label: "NestTransport Invoices", adminOnly: true, icon: Receipt },
      { href: "/nest-transport/credit-bills", label: "WhatsApp Credit Bills", adminOnly: true, icon: Receipt },
      { href: "/nest-transport/offers", label: "Offer Codes", adminOnly: true, icon: Tag },
      { href: "/nest-transport/support", label: "Support", adminOnly: true, icon: Headphones },
      ...whatsappPages("nest-transport"),
    ],
  },
];

export const clientPortalGroups = [
  {
    title: "Client Portal Exclusive",
    items: [
      { href: "/client/development", label: "Development", icon: Rocket },
      { href: "/client/support", label: "Support", icon: Headphones },
    ],
  },
  {
    title: "Management",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/analytics", label: "Analytics", icon: BarChartIcon },
    ],
  },
  {
    title: "Marketing",
    items: [
      { href: "/reviews", label: "Reviews", icon: Star },
      { href: "/work-gallery", label: "Work Gallery", icon: ImageIcon },
      { href: "/brand-logos", label: "Client Logos", icon: ImageIcon },
      { href: "/photo-galleries", label: "Photos", icon: ImageIcon },
      { href: "/reels", label: "Reels", icon: PlayCircle },
      { href: "/blogs", label: "Blogs", icon: FileText },
    ],
  },
  {
    title: "Sales",
    items: [
      { href: "/clients", label: "Clients", icon: Users },
      { href: "/quotations", label: "Quotations", icon: FileText },
      { href: "/onboarding", label: "Onboarding", icon: UserPlus },
      { href: "/nda-approval", label: "NDA Approval", icon: Lock },
      { href: "/agreements", label: "Agreements", icon: FileText },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/projects", label: "Projects", icon: Briefcase },
      { href: "/tasks", label: "Tasks", icon: SquareCheck },
      { href: "/services", label: "Services", icon: Code },
      { href: "/modules", label: "Modules", icon: BoxIcon },
      { href: "/inventory", label: "Inventory", icon: BoxIcon },
    ],
  },
  {
    title: "Finance",
    items: [
      { href: "/invoicing", label: "Invoicing", icon: Receipt },
      { href: "/dashboard/payments", label: "Payments", icon: DollarIcon },
      { href: "/expenses", label: "Expenses", icon: Wallet },
    ],
  },
  {
    title: "HR & Support",
    items: [
      { href: "/about-us-team", label: "About Us Team", icon: Users },
      { href: "/careers", label: "Careers", icon: UserPlus },
      { href: "/developers-and-editors", label: "Developers", icon: Code },
      { href: "/support", label: "Support", icon: Headphones },
    ],
  },
];

export const clientNavItems = clientPortalGroups.flatMap((g) => g.items);

export const defaultClientAllowed = ["/invoicing", "/projects", "/support"];

export const clientSpecificNavItems = [
  { href: "/client-portal", label: "Overview", icon: LayoutDashboard },
  { href: "/client/projects", label: "My Projects", icon: Briefcase },
  { href: "/client/shoots", label: "My Shoots", icon: CalendarDays },
  { href: "/client/hosting", label: "My Hosting", icon: BoxIcon },
  { href: "/client/development", label: "Progress", icon: Rocket },
  { href: "/client/invoices", label: "Invoices & Payments", icon: Receipt },
  { href: "/client/quotations", label: "Quotations", icon: FileText },
  { href: "/client/support", label: "Support", icon: Headphones },
  { href: "/profile", label: "My Profile", icon: Users },
  { href: "/account-security", label: "Account Security", icon: Lock },
];
