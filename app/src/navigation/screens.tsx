import type { ComponentType } from 'react';
import type { AppStackParams } from './types';
import { PRODUCT_NAME } from '../screens/products/shared';

import DashboardScreen from '../screens/home/DashboardScreen';
import HubScreen from '../screens/home/HubScreen';
import MoreHomeScreen from '../screens/more/MoreHomeScreen';
import NotificationsScreen from '../screens/more/NotificationsScreen';
import ProfileScreen from '../screens/more/ProfileScreen';
import AccountSecurityScreen from '../screens/more/AccountSecurityScreen';
import AnalyticsScreen from '../screens/home/AnalyticsScreen';
import ReportsScreen from '../screens/home/ReportsScreen';
import ClientsScreen from '../screens/crm/ClientsScreen';
import ClientDetailScreen from '../screens/crm/ClientDetailScreen';
import EnquiriesScreen from '../screens/crm/EnquiriesScreen';
import QuotationsScreen from '../screens/sales/QuotationsScreen';
import QuotationDetailScreen from '../screens/sales/QuotationDetailScreen';
import QuotationFormScreen from '../screens/sales/QuotationFormScreen';
import OnboardingScreen from '../screens/sales/OnboardingScreen';
import OnboardingFormScreen from '../screens/sales/OnboardingFormScreen';
import BrandGuideScreen from '../screens/more/BrandGuideScreen';
import InvoicingScreen from '../screens/finance/InvoicingScreen';
import InvoiceDetailScreen from '../screens/finance/InvoiceDetailScreen';
import InvoiceFormScreen from '../screens/finance/InvoiceFormScreen';
import PaymentsScreen from '../screens/finance/PaymentsScreen';
import ExpensesScreen from '../screens/finance/ExpensesScreen';
import EMITrackerScreen from '../screens/finance/EMITrackerScreen';
import TrashScreen from '../screens/more/TrashScreen';
import ProjectDetailScreen from '../screens/operations/ProjectDetailScreen';
import MyWorkScreen from '../screens/operations/MyWorkScreen';
import MeetingsScreen from '../screens/operations/MeetingsScreen';
import BookingsScreen from '../screens/operations/BookingsScreen';
import BookingFormScreen from '../screens/operations/BookingFormScreen';
import PortalScreen from '../screens/operations/PortalScreen';
import ServicesScreen from '../screens/operations/ServicesScreen';
import InventoryScreen from '../screens/operations/InventoryScreen';
import TimelineScreen from '../screens/operations/TimelineScreen';
import NewsletterScreen from '../screens/marketing/NewsletterScreen';
import AnnouncementsScreen from '../screens/marketing/AnnouncementsScreen';
import BlogsScreen from '../screens/marketing/BlogsScreen';
import BlogDetailScreen from '../screens/marketing/BlogDetailScreen';
import WhatsAppInboxScreen from '../screens/marketing/WhatsAppInboxScreen';
import WhatsAppSendScreen from '../screens/marketing/WhatsAppSendScreen';
import BulkMessagingScreen from '../screens/marketing/BulkMessagingScreen';
import CampaignsScreen from '../screens/marketing/CampaignsScreen';
import WhatsAppTemplatesScreen from '../screens/marketing/WhatsAppTemplatesScreen';
import WhatsAppWebhookScreen from '../screens/marketing/WhatsAppWebhookScreen';
import CareersScreen from '../screens/more/CareersScreen';
import CareerDetailScreen from '../screens/more/CareerDetailScreen';
import SupportDetailScreen from '../screens/more/SupportDetailScreen';
import SettingsScreen from '../screens/more/SettingsScreen';
import ERPConsoleScreen from '../screens/more/ERPConsoleScreen';
import LoginAuditScreen from '../screens/admin/LoginAuditScreen';
import ProductHealthScreen from '../screens/admin/ProductHealthScreen';
import ChangeLogScreen from '../screens/admin/ChangeLogScreen';
import DbManagerScreen from '../screens/admin/DbManagerScreen';
import ProductInsightsScreen from '../screens/products/ProductInsightsScreen';
import ProductAccountsScreen from '../screens/products/ProductAccountsScreen';
import ProductAccountDetailScreen from '../screens/products/ProductAccountDetailScreen';
import ProductMetricsScreen from '../screens/products/ProductMetricsScreen';
import ProductInvoicesScreen from '../screens/products/ProductInvoicesScreen';
import ProductOffersScreen from '../screens/products/ProductOffersScreen';
import ProductSupportScreen from '../screens/products/ProductSupportScreen';
import {
  NestHrCampaignsScreen,
  NestHrComposeScreen,
  NestHrInboxScreen,
} from '../screens/products/NestHrWhatsApp';
import {
  AboutTeamScreen,
  AgreementsScreen,
  BrandLogosScreen,
  CreditBillsScreen,
  DevelopersScreen,
  ModulesScreen,
  NDAApprovalScreen,
  PhotosScreen,
  ProjectsScreen,
  ReelsScreen,
  ReviewsScreen,
  SupportScreen,
  TasksScreen,
  UsersScreen,
  WorkGalleryScreen,
} from '../screens/resources';
import {
  ClientHomeScreen,
  ClientInvoicesScreen,
  ClientProgressScreen,
  ClientProjectScreen,
  ClientProjectsScreen,
  ClientQuotationsScreen,
  ClientSupportScreen,
} from '../screens/client';

type Title = string | ((params: any) => string);
type Def = [keyof AppStackParams, ComponentType<any>, Title, boolean?];

const product = (suffix: string) => (p: any) =>
  `${PRODUCT_NAME[p.product as keyof typeof PRODUCT_NAME]} ${suffix}`;

/** name, component, title, draws its own header */
export const SCREENS: Def[] = [
  ['Dashboard', DashboardScreen, 'Dashboard', true],
  ['Hub', HubScreen, p => p.group],
  ['MoreHome', MoreHomeScreen, 'More', true],
  ['Notifications', NotificationsScreen, 'Notifications'],
  ['Profile', ProfileScreen, 'Profile'],
  ['AccountSecurity', AccountSecurityScreen, 'Account Security'],
  ['Analytics', AnalyticsScreen, 'Analytics'],
  ['Reports', ReportsScreen, 'Reports'],

  ['Clients', ClientsScreen, 'Clients'],
  ['ClientDetail', ClientDetailScreen, 'Client'],
  ['Enquiries', EnquiriesScreen, 'Website Enquiries'],
  ['Quotations', QuotationsScreen, 'Quotations'],
  ['QuotationDetail', QuotationDetailScreen, 'Quotation'],
  ['QuotationForm', QuotationFormScreen, p => (p?.id ? 'Edit Quotation' : 'New Quotation')],
  ['Onboarding', OnboardingScreen, 'Onboarding'],
  ['OnboardingForm', OnboardingFormScreen, 'Onboarding Form'],
  ['NDAApproval', NDAApprovalScreen, 'NDA Approval'],
  ['Agreements', AgreementsScreen, 'Agreements'],
  ['BrandGuide', BrandGuideScreen, 'Brand Guides'],

  ['Invoicing', InvoicingScreen, 'Invoicing'],
  ['InvoiceDetail', InvoiceDetailScreen, 'Invoice'],
  ['InvoiceForm', InvoiceFormScreen, p => (p?.id ? 'Edit Invoice' : 'New Invoice')],
  ['Payments', PaymentsScreen, 'Payments'],
  ['Expenses', ExpensesScreen, 'Expenses'],
  ['EMITracker', EMITrackerScreen, 'EMI Tracker'],
  ['Trash', TrashScreen, 'Trash'],

  ['Projects', ProjectsScreen, 'Projects'],
  ['ProjectDetail', ProjectDetailScreen, 'Project'],
  ['MyWork', MyWorkScreen, 'My Work'],
  ['Tasks', TasksScreen, 'Tasks'],
  ['Meetings', MeetingsScreen, 'Meetings'],
  ['Bookings', BookingsScreen, 'Bookings'],
  ['BookingForm', BookingFormScreen, 'New Booking'],
  ['Portal', PortalScreen, 'Client Choice Portal'],
  ['Services', ServicesScreen, 'Services'],
  ['Modules', ModulesScreen, 'Modules'],
  ['Inventory', InventoryScreen, 'Inventory'],
  ['Timeline', TimelineScreen, 'Project Timeline'],

  ['Reviews', ReviewsScreen, 'Reviews'],
  ['Newsletter', NewsletterScreen, 'Newsletter'],
  ['Announcements', AnnouncementsScreen, 'Announcement Bar'],
  ['Blogs', BlogsScreen, 'Blogs'],
  ['BlogDetail', BlogDetailScreen, 'Blog'],
  ['WorkGallery', WorkGalleryScreen, 'Work Gallery'],
  ['BrandLogos', BrandLogosScreen, 'Client Logos'],
  ['Photos', PhotosScreen, 'Photos'],
  ['Reels', ReelsScreen, 'Reels'],

  ['WhatsAppInbox', WhatsAppInboxScreen, 'WhatsApp Inbox'],
  ['WhatsAppSend', WhatsAppSendScreen, 'Send WhatsApp'],
  ['BulkMessaging', BulkMessagingScreen, 'Bulk Messaging'],
  ['Campaigns', CampaignsScreen, 'Campaign Insights'],
  ['WhatsAppTemplates', WhatsAppTemplatesScreen, 'WhatsApp Templates'],
  ['WhatsAppWebhook', WhatsAppWebhookScreen, 'Delivery Log'],

  ['AboutTeam', AboutTeamScreen, 'About Us Team'],
  ['Careers', CareersScreen, 'Careers'],
  ['CareerDetail', CareerDetailScreen, 'Job Posting'],
  ['Developers', DevelopersScreen, 'Developers'],
  ['Support', SupportScreen, 'Support'],
  ['SupportDetail', SupportDetailScreen, 'Ticket'],

  ['LoginAudit', LoginAuditScreen, 'Login Audit'],
  ['ProductHealth', ProductHealthScreen, 'Product Health'],
  ['ChangeLog', ChangeLogScreen, 'Change Log'],
  ['DbManager', DbManagerScreen, 'DB Manager'],
  ['Users', UsersScreen, 'Login Users'],
  ['Settings', SettingsScreen, 'Settings'],
  ['ERPConsole', ERPConsoleScreen, 'ERP Console'],

  ['ProductInsights', ProductInsightsScreen, product('Insights')],
  ['ProductAccounts', ProductAccountsScreen, product('Accounts')],
  ['ProductAccountDetail', ProductAccountDetailScreen, p => p.name],
  ['ProductMetrics', ProductMetricsScreen, product('Metrics')],
  ['ProductInvoices', ProductInvoicesScreen, product('Invoices')],
  ['ProductOffers', ProductOffersScreen, p => product(p.product === 'play' ? 'Coupons' : 'Offer Codes')(p)],
  ['ProductSupport', ProductSupportScreen, product('Support')],
  ['CreditBills', CreditBillsScreen, 'Nest HR Credit Bills'],
  ['NestHrCompose', NestHrComposeScreen, p => `WhatsApp · ${p.mode[0].toUpperCase()}${p.mode.slice(1)}`],
  ['NestHrInbox', NestHrInboxScreen, 'Nest HR Inbox'],
  ['NestHrCampaigns', NestHrCampaignsScreen, 'Campaign History'],

  ['ClientHome', ClientHomeScreen, 'Overview', true],
  ['ClientProjects', ClientProjectsScreen, 'My Projects'],
  ['ClientProject', ClientProjectScreen, 'Project'],
  ['ClientProgress', ClientProgressScreen, 'Progress'],
  ['ClientInvoices', ClientInvoicesScreen, 'Invoices & Payments'],
  ['ClientQuotations', ClientQuotationsScreen, 'Quotations'],
  ['ClientSupport', ClientSupportScreen, 'Support'],
];
