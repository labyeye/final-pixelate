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

export const navGroups = [
  {
    title: "Overview",
    items: [
      {
        href: "/dashboard",
        label: "Dashboard",
        adminOnly: false,
        icon: LayoutDashboard,
      },
      {
        href: "/analytics",
        label: "Analytics",
        adminOnly: false,
        icon: BarChartIcon,
      },
      {
        href: "/account-security",
        label: "Account Security",
        adminOnly: false,
        icon: Lock,
      },
    ],
  },
  {
    title: "Sales",
    items: [
      {
        href: "/clients",
        label: "Clients",
        adminOnly: false,
        icon: Users,
      },
      {
        href: "/quotations",
        label: "Quotations",
        adminOnly: false,
        icon: FileText,
      },
      {
        href: "/social-plans",
        label: "Social Plans",
        adminOnly: false,
        icon: Megaphone,
      },
      {
        href: "/onboarding",
        label: "Onboarding",
        adminOnly: false,
        icon: UserPlus,
      },
      {
        href: "/nda-approval",
        label: "NDA Approval",
        adminOnly: false,
        icon: Lock,
      },
      {
        href: "/agreements",
        label: "Agreements",
        adminOnly: false,
        icon: FileText,
      },
      {
        href: "/brand-guide",
        label: "Brand Guide",
        adminOnly: false,
        icon: Palette,
      },
    ],
  },
  {
    title: "Finance",
    items: [
      {
        href: "/invoicing",
        label: "Invoicing",
        adminOnly: true,
        icon: Receipt,
      },
      {
        href: "/hour-packs",
        label: "Hour Packs",
        adminOnly: true,
        icon: Clock,
      },
      {
        href: "/hosting",
        label: "Hosting",
        adminOnly: true,
        icon: BoxIcon,
      },
      {
        href: "/trash",
        label: "Trash",
        adminOnly: true,
        icon: Trash2,
      },
      {
        href: "/dashboard/payments",
        label: "Payments",
        adminOnly: true,
        icon: DollarIcon,
      },
      {
        href: "/expenses",
        label: "Expenses",
        adminOnly: true,
        icon: Wallet,
      },
      {
        href: "/emi",
        label: "EMI Tracker",
        adminOnly: true,
        icon: CreditCard,
      },
    ],
  },
  {
    title: "Operations",
    items: [
      {
        href: "/projects",
        label: "Projects",
        adminOnly: false,
        icon: Briefcase,
      },
      {
        href: "/my-work",
        label: "My Work",
        adminOnly: false,
        icon: SquareCheck,
      },
      {
        href: "/meetings",
        label: "Meetings",
        adminOnly: false,
        icon: CalendarDays,
      },
      {
        href: "/bookings",
        label: "Shoot Bookings",
        adminOnly: true,
        icon: CalendarDays,
      },
      {
        href: "/portal",
        label: "Client Portal",
        adminOnly: true,
        icon: Palette,
      },
      {
        href: "/tasks",
        label: "Tasks",
        adminOnly: false,
        icon: SquareCheck,
      },
      {
        href: "/services",
        label: "Services",
        adminOnly: true,
        icon: Code,
      },
      {
        href: "/modules",
        label: "Modules",
        adminOnly: true,
        icon: BoxIcon,
      },
      {
        href: "/inventory",
        label: "Inventory",
        adminOnly: false,
        icon: BoxIcon,
      },
    ],
  },
  {
    title: "Marketing",
    items: [
      {
        href: "/reviews",
        label: "Reviews",
        adminOnly: false,
        icon: Star,
      },
      {
        href: "/review-insights",
        label: "Review Insights",
        adminOnly: true,
        icon: BarChartIcon,
      },
      {
        href: "/newsletter",
        label: "Newsletter",
        adminOnly: true,
        icon: Mail,
      },
      {
        href: "/announcement-bar",
        label: "Announcements",
        adminOnly: true,
        icon: Megaphone,
      },
      {
        href: "/blogs",
        label: "Blogs",
        adminOnly: true,
        icon: FileText,
      },
      {
        href: "/work-gallery",
        label: "Work Gallery",
        adminOnly: true,
        icon: ImageIcon,
      },
      {
        href: "/brand-logos",
        label: "Client Logos",
        adminOnly: true,
        icon: ImageIcon,
      },
      {
        href: "/photo-galleries",
        label: "Photos",
        adminOnly: true,
        icon: ImageIcon,
      },
      {
        href: "/reels",
        label: "Reels",
        adminOnly: true,
        icon: PlayCircle,
      },
    ],
  },
  {
    title: "WhatsApp Marketing",
    items: [
      {
        href: "/dashboard/whatsapp-inbox",
        label: "WhatsApp Inbox",
        adminOnly: false,
        icon: WhatsAppIcon,
      },
      {
        href: "/dashboard/whatsapp-send",
        label: "Send Message",
        adminOnly: true,
        icon: WhatsAppIcon,
      },
      {
        href: "/dashboard/whatsapp-webhook",
        label: "Webhook Log",
        adminOnly: false,
        icon: WhatsAppIcon,
      },
      {
        href: "/dashboard/whatsapp-templates",
        label: "WhatsApp Templates",
        adminOnly: true,
        icon: WhatsAppIcon,
      },
    ],
  },
  {
    title: "HR & Support",
    items: [
      {
        href: "/about-us-team",
        label: "About Us Team",
        adminOnly: true,
        icon: Users,
      },
      {
        href: "/careers",
        label: "Careers",
        adminOnly: true,
        icon: UserPlus,
      },
      {
        href: "/developers-and-editors",
        label: "Developers",
        adminOnly: true,
        icon: Code,
      },
      {
        href: "/support",
        label: "Support",
        adminOnly: false,
        icon: Headphones,
      },
    ],
  },
  {
    title: "Admin",
    items: [
      {
        href: "/login-audit",
        label: "Sign-in Audit",
        adminOnly: true,
        icon: Lock,
      },
      {
        href: "/product-health",
        label: "Usage & Health",
        adminOnly: true,
        icon: Lock,
      },
      {
        href: "/change-log",
        label: "Change Log",
        adminOnly: true,
        icon: Lock,
      },
      {
        href: "/infrastructure",
        label: "Servers & VPS",
        adminOnly: true,
        icon: BoxIcon,
      },
      {
        href: "/db-manager",
        label: "Database Manager",
        adminOnly: true,
        icon: Settings2,
      },
      {
        href: "/dashboard/reports",
        label: "Reports",
        adminOnly: true,
        icon: FileText,
      },
      {
        href: "/dashboard/settings",
        label: "Settings",
        adminOnly: true,
        icon: Settings,
      },
      {
        href: "/erp-console",
        label: "ERP Console",
        adminOnly: true,
        icon: Zap,
      },
    ],
  },
  {
    title: "Nest HR",
    items: [
      {
        href: "/nest-hr/insights",
        label: "Insights",
        adminOnly: true,
        icon: BarChartIcon,
      },
      {
        href: "/nest-hr/accounts",
        label: "Accounts & Control",
        adminOnly: true,
        icon: Settings2,
      },
      {
        href: "/nest-hr/metrics",
        label: "Live Metrics",
        adminOnly: true,
        icon: Activity,
      },
      {
        href: "/nest-hr/invoices",
        label: "NestHR Invoices",
        adminOnly: true,
        icon: Receipt,
      },
      {
        href: "/nest-hr/credit-bills",
        label: "WhatsApp Credit Bills",
        adminOnly: true,
        icon: Receipt,
      },
      ...whatsappPages("nest-hr"),
      {
        href: "/nest-hr/offers",
        label: "Offer Codes",
        adminOnly: true,
        icon: Tag,
      },
      {
        href: "/nest-hr/support",
        label: "Support",
        adminOnly: true,
        icon: Headphones,
      },
    ],
  },
  {
    title: "Nest Leads",
    items: [
      {
        href: "/nest-leads/insights",
        label: "Insights",
        adminOnly: true,
        icon: BarChartIcon,
      },
      {
        href: "/nest-leads/accounts",
        label: "Accounts & Control",
        adminOnly: true,
        icon: Settings2,
      },
      {
        href: "/nest-leads/metrics",
        label: "Live Metrics",
        adminOnly: true,
        icon: Activity,
      },
      {
        href: "/nest-leads/invoices",
        label: "NestLeads Invoices",
        adminOnly: true,
        icon: Receipt,
      },
      ...whatsappPages("nest-leads"),
      {
        href: "/nest-leads/offers",
        label: "Offer Codes",
        adminOnly: true,
        icon: Tag,
      },
      {
        href: "/nest-leads/support",
        label: "Support",
        adminOnly: true,
        icon: Headphones,
      },
    ],
  },
  {
    title: "Nest Gym",
    items: [
      { href: "/nest-gym/insights", label: "Insights", adminOnly: true, icon: BarChartIcon },
      {
        href: "/nest-gym/accounts",
        label: "Subscriptions & Accounts",
        adminOnly: true,
        icon: Settings2,
      },
      {
        href: "/nest-gym/metrics",
        label: "Live Metrics",
        adminOnly: true,
        icon: Activity,
      },
      {
        href: "/nest-gym/invoices",
        label: "NestGym Invoices",
        adminOnly: true,
        icon: Receipt,
      },
      item("/nest-gym/credit-bills", "WhatsApp Credit Bills", Receipt),
      ...whatsappPages("nest-gym"),
      {
        href: "/nest-gym/support",
        label: "Support",
        adminOnly: true,
        icon: Headphones,
      },
    ],
  },
  {
    title: "Nest Academy",
    items: [
      { href: "/nest-play/insights", label: "Insights", adminOnly: true, icon: BarChartIcon },
      {
        href: "/nest-play/accounts",
        label: "Subscriptions & Accounts",
        adminOnly: true,
        icon: Settings2,
      },
      {
        href: "/nest-play/invoices",
        label: "NestAcademy Invoices",
        adminOnly: true,
        icon: Receipt,
      },
      {
        href: "/nest-play/coupons",
        label: "NestAcademy Coupons",
        adminOnly: true,
        icon: Ticket,
      },
      {
        href: "/nest-play/metrics",
        label: "Live Metrics",
        adminOnly: true,
        icon: Activity,
      },
      item("/nest-play/credit-bills", "WhatsApp Credit Bills", Receipt),
      ...whatsappPages("nest-play"),
      item("/nest-play/support", "Support", Headphones),
    ],
  },
  {
    title: "Nest Doc",
    items: [
      { href: "/nest-care/insights", label: "Insights", adminOnly: true, icon: BarChartIcon },
      {
        href: "/nest-care/accounts",
        label: "Subscriptions & Accounts",
        adminOnly: true,
        icon: Settings2,
      },
      {
        href: "/nest-care/metrics",
        label: "Live Metrics",
        adminOnly: true,
        icon: Activity,
      },
      item("/nest-care/invoices", "NestDoc Invoices", Receipt),
      item("/nest-care/credit-bills", "WhatsApp Credit Bills", Receipt),
      ...whatsappPages("nest-care"),
      {
        href: "/nest-care/support",
        label: "Support",
        adminOnly: true,
        icon: Headphones,
      },
    ],
  },
  {
    title: "Nest Transport",
    items: [
      item("/nest-transport/insights", "Insights", BarChartIcon),
      item("/nest-transport/accounts", "Accounts & Control", Settings2),
      item("/nest-transport/metrics", "Live Metrics", Activity),
      item("/nest-transport/invoices", "NestTransport Invoices", Receipt),
      item("/nest-transport/credit-bills", "WhatsApp Credit Bills", Receipt),
      ...whatsappPages("nest-transport"),
      item("/nest-transport/offers", "Offer Codes", Tag),
      item("/nest-transport/support", "Support", Headphones),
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
