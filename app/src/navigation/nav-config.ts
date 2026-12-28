// Mirrors dashboard/src/lib/nav-config.ts: same sections, same page keys (href),
// same access rules. When a page is added there, add it here.
import {
  BarChart3,
  BookOpen,
  Boxes,
  Briefcase,
  Building2,
  CalendarDays,
  Code2,
  CreditCard,
  FileText,
  Headphones,
  History,
  Image as ImageIcon,
  Database,
  Activity,
  KeyRound,
  LayoutDashboard,
  Lock,
  LucideIcon,
  Mail,
  Megaphone,
  MessageCircle,
  Package,
  Palette,
  PlayCircle,
  Receipt,
  Rocket,
  Send,
  Settings,
  SquareCheck,
  Star,
  Tag,
  Ticket,
  Trash2,
  User,
  UserPlus,
  Users,
  Wallet,
  Zap,
} from 'lucide-react-native';
import type { AppStackParams } from './types';
import type { Product } from '../api';

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  route: keyof AppStackParams;
  params?: object;
  adminOnly?: boolean;
};
export type NavGroup = { title: string; color: string; items: NavItem[] };

export const defaultStaffAllowed = [
  '/dashboard',
  '/account-security',
  '/blogs',
  '/work-gallery',
  '/brand-logos',
  '/meetings',
  '/my-work',
  '/dashboard/bulk-messaging',
  '/dashboard/campaigns',
  '/dashboard/whatsapp-inbox',
  '/dashboard/whatsapp-webhook',
  '/reviews',
  '/quotations',
  '/quotations/create',
];

const A = { adminOnly: true };

const productGroup = (
  title: string,
  color: string,
  base: string,
  product: Product,
  pages: [string, string, LucideIcon, keyof AppStackParams, object?][],
): NavGroup => ({
  title,
  color,
  items: pages.map(([path, label, icon, route, params]) => ({
    href: `${base}/${path}`,
    label,
    icon,
    route,
    params: { product, ...params },
    ...A,
  })),
});

export const navGroups: NavGroup[] = [
  {
    title: 'Overview',
    color: '#044bab',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, route: 'Dashboard' },
      { href: '/analytics', label: 'Analytics', icon: BarChart3, route: 'Analytics' },
      { href: '/account-security', label: 'Account Security', icon: Lock, route: 'AccountSecurity' },
    ],
  },
  {
    title: 'Sales',
    color: '#FA731A',
    items: [
      { href: '/clients', label: 'Clients', icon: Users, route: 'Clients' },
      { href: '/quotations', label: 'Quotations', icon: FileText, route: 'Quotations' },
      { href: '/onboarding', label: 'Onboarding', icon: UserPlus, route: 'Onboarding' },
      { href: '/nda-approval', label: 'NDA Approval', icon: Lock, route: 'NDAApproval' },
      { href: '/agreements', label: 'Agreements', icon: FileText, route: 'Agreements' },
      { href: '/brand-guide', label: 'Brand Guide', icon: Palette, route: 'BrandGuide' },
    ],
  },
  {
    title: 'Finance',
    color: '#00A878',
    items: [
      { href: '/invoicing', label: 'Invoicing', icon: Receipt, route: 'Invoicing', ...A },
      { href: '/trash', label: 'Trash', icon: Trash2, route: 'Trash', ...A },
      { href: '/dashboard/payments', label: 'Payments', icon: CreditCard, route: 'Payments', ...A },
      { href: '/expenses', label: 'Expenses', icon: Wallet, route: 'Expenses', ...A },
      { href: '/emi', label: 'EMI Tracker', icon: CreditCard, route: 'EMITracker', ...A },
    ],
  },
  {
    title: 'Operations',
    color: '#7C3AED',
    items: [
      { href: '/projects', label: 'Projects', icon: Briefcase, route: 'Projects' },
      { href: '/my-work', label: 'My Work', icon: SquareCheck, route: 'MyWork' },
      { href: '/meetings', label: 'Meetings', icon: CalendarDays, route: 'Meetings' },
      { href: '/bookings', label: 'Bookings', icon: BookOpen, route: 'Bookings', ...A },
      { href: '/portal', label: 'Client Choice Portal', icon: KeyRound, route: 'Portal', ...A },
      { href: '/tasks', label: 'Tasks', icon: SquareCheck, route: 'Tasks' },
      { href: '/services', label: 'Services', icon: Code2, route: 'Services', ...A },
      { href: '/modules', label: 'Modules', icon: Boxes, route: 'Modules', ...A },
      { href: '/inventory', label: 'Inventory', icon: Package, route: 'Inventory' },
    ],
  },
  {
    title: 'Marketing',
    color: '#DB2777',
    items: [
      { href: '/reviews', label: 'Reviews', icon: Star, route: 'Reviews' },
      { href: '/newsletter', label: 'Newsletter', icon: Mail, route: 'Newsletter', ...A },
      { href: '/announcement-bar', label: 'Announcement Bar', icon: Megaphone, route: 'Announcements', ...A },
      { href: '/blogs', label: 'Blogs', icon: FileText, route: 'Blogs', ...A },
      { href: '/work-gallery', label: 'Work Gallery', icon: ImageIcon, route: 'WorkGallery', ...A },
      { href: '/brand-logos', label: 'Client Logos', icon: ImageIcon, route: 'BrandLogos', ...A },
      { href: '/photo-galleries', label: 'Photos', icon: ImageIcon, route: 'Photos', ...A },
      { href: '/reels', label: 'Reels', icon: PlayCircle, route: 'Reels', ...A },
    ],
  },
  {
    title: 'WhatsApp Marketing',
    color: '#16A34A',
    items: [
      { href: '/dashboard/whatsapp-inbox', label: 'WhatsApp Inbox', icon: MessageCircle, route: 'WhatsAppInbox' },
      { href: '/dashboard/whatsapp-send', label: 'Send Template', icon: Send, route: 'WhatsAppSend', ...A },
      { href: '/dashboard/bulk-messaging', label: 'Bulk Messaging', icon: Send, route: 'BulkMessaging' },
      { href: '/dashboard/campaigns', label: 'Campaign Insights', icon: BarChart3, route: 'Campaigns' },
      { href: '/dashboard/whatsapp-webhook', label: 'Delivery Log', icon: Activity, route: 'WhatsAppWebhook' },
      { href: '/dashboard/whatsapp-templates', label: 'Templates', icon: FileText, route: 'WhatsAppTemplates', ...A },
    ],
  },
  {
    title: 'HR & Support',
    color: '#F59E0B',
    items: [
      { href: '/about-us-team', label: 'About Us Team', icon: Users, route: 'AboutTeam', ...A },
      { href: '/careers', label: 'Careers', icon: UserPlus, route: 'Careers', ...A },
      { href: '/developers-and-editors', label: 'Developers', icon: Code2, route: 'Developers', ...A },
      { href: '/support', label: 'Support', icon: Headphones, route: 'Support' },
    ],
  },
  {
    title: 'Admin',
    color: '#374151',
    items: [
      { href: '/login-audit', label: 'Login Audit', icon: Lock, route: 'LoginAudit', ...A },
      { href: '/product-health', label: 'Product Health', icon: Activity, route: 'ProductHealth', ...A },
      { href: '/change-log', label: 'Change Log', icon: History, route: 'ChangeLog', ...A },
      { href: '/db-manager', label: 'DB Manager', icon: Database, route: 'DbManager', ...A },
      { href: '/dashboard/reports', label: 'Reports', icon: BarChart3, route: 'Reports', ...A },
      { href: '/enquiries', label: 'Website Enquiries', icon: Mail, route: 'Enquiries', ...A },
      { href: '/users', label: 'Login Users', icon: KeyRound, route: 'Users', ...A },
      { href: '/dashboard/settings', label: 'Settings', icon: Settings, route: 'Settings', ...A },
      { href: '/erp-console', label: 'ERP Console', icon: Zap, route: 'ERPConsole', ...A },
    ],
  },
  productGroup('Nest HR', '#044bab', '/nest-hr', 'hr', [
    ['insights', 'Insights', BarChart3, 'ProductInsights'],
    ['accounts', 'Accounts', Building2, 'ProductAccounts'],
    ['metrics', 'Metrics', Activity, 'ProductMetrics'],
    ['invoices', 'Invoices', Receipt, 'ProductInvoices'],
    ['credit-bills', 'Credit Bills', CreditCard, 'CreditBills'],
    ['whatsapp/lifecycle', 'WhatsApp · Lifecycle', MessageCircle, 'NestHrCompose', { mode: 'lifecycle' }],
    ['whatsapp/engagement', 'WhatsApp · Engagement', MessageCircle, 'NestHrCompose', { mode: 'engagement' }],
    ['whatsapp/announcements', 'WhatsApp · Announcements', Megaphone, 'NestHrCompose', { mode: 'announcements' }],
    ['whatsapp/custom', 'WhatsApp · Custom', Send, 'NestHrCompose', { mode: 'custom' }],
    ['whatsapp/single', 'WhatsApp · Single Customer', User, 'NestHrCompose', { mode: 'single' }],
    ['whatsapp/inbox', 'WhatsApp · Inbox', MessageCircle, 'NestHrInbox'],
    ['whatsapp/campaigns', 'WhatsApp · Campaign History', History, 'NestHrCampaigns'],
    ['offers', 'Offer Codes', Tag, 'ProductOffers'],
    ['support', 'Support', Headphones, 'ProductSupport'],
  ]),
  productGroup('Nest Leads', '#7C3AED', '/nest-leads', 'leads', [
    ['insights', 'Insights', BarChart3, 'ProductInsights'],
    ['accounts', 'Accounts', Building2, 'ProductAccounts'],
    ['metrics', 'Metrics', Activity, 'ProductMetrics'],
    ['invoices', 'Invoices', Receipt, 'ProductInvoices'],
    ['offers', 'Offer Codes', Tag, 'ProductOffers'],
    ['support', 'Support', Headphones, 'ProductSupport'],
  ]),
  productGroup('Nest Gym', '#FA731A', '/nest-gym', 'gym', [
    ['insights', 'Insights', BarChart3, 'ProductInsights'],
    ['accounts', 'Accounts', Building2, 'ProductAccounts'],
    ['metrics', 'Metrics', Activity, 'ProductMetrics'],
    ['invoices', 'Invoices', Receipt, 'ProductInvoices'],
    ['support', 'Support', Headphones, 'ProductSupport'],
  ]),
  productGroup('Nest Academy', '#00A878', '/nest-play', 'play', [
    ['insights', 'Insights', BarChart3, 'ProductInsights'],
    ['accounts', 'Accounts', Building2, 'ProductAccounts'],
    ['invoices', 'Invoices', Receipt, 'ProductInvoices'],
    ['coupons', 'Coupons', Ticket, 'ProductOffers'],
    ['metrics', 'Metrics', Activity, 'ProductMetrics'],
  ]),
  productGroup('Nest Doc', '#DB2777', '/nest-care', 'care', [
    ['insights', 'Insights', BarChart3, 'ProductInsights'],
    ['accounts', 'Accounts', Building2, 'ProductAccounts'],
    ['metrics', 'Metrics', Activity, 'ProductMetrics'],
  ]),
];

export const clientItems: NavItem[] = [
  { href: '/client-portal', label: 'Overview', icon: LayoutDashboard, route: 'ClientHome' },
  { href: '/client/projects', label: 'My Projects', icon: Briefcase, route: 'ClientProjects' },
  { href: '/client/development', label: 'Progress', icon: Rocket, route: 'ClientProgress' },
  { href: '/client/invoices', label: 'Invoices & Payments', icon: Receipt, route: 'ClientInvoices' },
  { href: '/client/quotations', label: 'Quotations', icon: FileText, route: 'ClientQuotations' },
  { href: '/client/support', label: 'Support', icon: Headphones, route: 'ClientSupport' },
  { href: '/profile', label: 'My Profile', icon: User, route: 'Profile' },
  { href: '/account-security', label: 'Account Security', icon: Lock, route: 'AccountSecurity' },
];

type Viewer = { role?: string; allowedPages?: string[] } | null | undefined;

export const canSee = (user: Viewer, item: NavItem) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'staff')
    return (user.allowedPages ?? defaultStaffAllowed).includes(item.href);
  return !item.adminOnly;
};

/** The menu for one person: the same pages they see in the dashboard sidebar. */
export const visibleGroups = (user: Viewer): NavGroup[] => {
  if (user?.role === 'client')
    return [{ title: 'My Portal', color: '#044bab', items: clientItems }];
  return navGroups
    .filter(g => !(user?.role === 'staff' && g.title === 'Nest HR'))
    .map(g => ({ ...g, items: g.items.filter(i => canSee(user, i)) }))
    .filter(g => g.items.length);
};

export const canOpen = (user: Viewer, route: keyof AppStackParams) =>
  visibleGroups(user).some(g => g.items.some(i => i.route === route));
