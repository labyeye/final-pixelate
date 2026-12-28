import type { Product } from '../api';

export type RootStackParams = {
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParams = {
  Login: undefined;
  ForgotPassword: { email?: string } | undefined;
};

export type ComposeMode =
  | 'lifecycle'
  | 'engagement'
  | 'announcements'
  | 'custom'
  | 'single';

/** Every tab holds a stack with all of these, so any screen can open any other. */
export type AppStackParams = {
  Dashboard: undefined;
  Hub: { group: string };
  MoreHome: undefined;
  Notifications: undefined;
  Profile: undefined;
  AccountSecurity: undefined;
  Analytics: undefined;
  Reports: undefined;

  Clients: undefined;
  ClientDetail: { id: string };
  Enquiries: undefined;
  Quotations: undefined;
  QuotationDetail: { id: string };
  QuotationForm: { id?: string };
  Onboarding: undefined;
  OnboardingForm: { id?: string };
  NDAApproval: undefined;
  Agreements: undefined;
  BrandGuide: undefined;

  Invoicing: undefined;
  InvoiceDetail: { id: string };
  InvoiceForm: { id?: string; projectId?: string };
  Payments: undefined;
  Expenses: undefined;
  EMITracker: undefined;
  Trash: undefined;

  Projects: undefined;
  ProjectDetail: { id: string };
  MyWork: undefined;
  Tasks: undefined;
  Meetings: undefined;
  Bookings: undefined;
  BookingForm: undefined;
  Portal: undefined;
  Services: undefined;
  Modules: undefined;
  Inventory: undefined;
  Timeline: undefined;

  Reviews: undefined;
  Newsletter: undefined;
  Announcements: undefined;
  Blogs: undefined;
  BlogDetail: { id: string };
  WorkGallery: undefined;
  BrandLogos: undefined;
  Photos: undefined;
  Reels: undefined;

  WhatsAppInbox: undefined;
  WhatsAppSend: undefined;
  BulkMessaging: undefined;
  Campaigns: undefined;
  WhatsAppTemplates: undefined;
  WhatsAppWebhook: undefined;

  AboutTeam: undefined;
  Careers: undefined;
  CareerDetail: { id: string };
  Developers: undefined;
  Support: undefined;
  SupportDetail: { id: string };

  LoginAudit: undefined;
  ProductHealth: undefined;
  ChangeLog: undefined;
  DbManager: undefined;
  Users: undefined;
  Settings: undefined;
  ERPConsole: undefined;

  ProductInsights: { product: Product };
  ProductAccounts: { product: Product };
  ProductAccountDetail: { product: Product; id: string; name: string };
  ProductMetrics: { product: Product };
  ProductInvoices: { product: Product };
  ProductOffers: { product: Product };
  ProductSupport: { product: Product };
  CreditBills: undefined;
  NestHrCompose: { mode: ComposeMode };
  NestHrInbox: undefined;
  NestHrCampaigns: undefined;

  ClientHome: undefined;
  ClientProjects: undefined;
  ClientProject: { id: string };
  ClientProgress: undefined;
  ClientInvoices: undefined;
  ClientQuotations: undefined;
  ClientSupport: undefined;
};

export type HomeStackParams = AppStackParams;
export type CRMStackParams = AppStackParams;
export type OperationsStackParams = AppStackParams;
export type FinanceStackParams = AppStackParams;
export type MoreStackParams = AppStackParams;
