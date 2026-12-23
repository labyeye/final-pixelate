import api from './client';

export type LoginExtra = { code?: string; rememberDevice?: boolean };

export const authAPI = {
  login: (email: string, password: string, extra: LoginExtra = {}) =>
    api.post('/auth/login', { email, password, ...extra }),
  sendOtp: (phone: string) => api.post('/auth/otp', { phone }),
  verifyOtp: (phone: string, otp: string, extra: LoginExtra = {}) =>
    api.post('/auth/otp', { phone, otp, ...extra }),
  resetMethods: (email: string) =>
    api.get(`/auth/forgot?email=${encodeURIComponent(email)}`),
  sendResetCode: (email: string) => api.post('/auth/forgot', { email }),
  resetPassword: (data: {
    email: string;
    password: string;
    otp?: string;
    totp?: string;
  }) => api.post('/auth/forgot', data),
  unlock: (email: string, otp?: string) =>
    api.post('/auth/unlock', otp ? { email, otp } : { email }),
  security: () => api.get('/auth/security'),
  securityAction: (data: object) => api.post('/auth/security', data),
  sessions: () => api.get('/auth/sessions'),
  revokeSession: (id: string) =>
    api.delete(`/auth/sessions?id=${encodeURIComponent(id)}`),
  revokeOtherSessions: () => api.delete('/auth/sessions?all=1'),
  audit: (type: string, email: string) =>
    api.get('/auth/audit', { params: { type, email, limit: 200 } }),
  me: () => api.get('/me'),
  updateMe: (data: any) => api.patch('/me', data),
  uploadAvatar: (form: FormData) =>
    api.post('/upload/avatar', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/me', { action: 'change-password', currentPassword, newPassword }),
};

export const dashboardAPI = {
  report: (params: any) => api.get('/reports', { params, timeout: 30000 }),
};

export const leadsAPI = {
  getAll: () => api.get('/leads'),
  getById: (id: string) => api.get(`/leads/${id}`),
  create: (data: any) => api.post('/leads', data),
  update: (id: string, data: any) => api.patch(`/leads/${id}`, data),
  delete: (id: string) => api.delete(`/leads/${id}`),
};

export const enquiriesAPI = {
  getAll: () => api.get('/enquiries'),
  // Backend only accepts status/budget updates via ?id= query param, not a path param.
  update: (id: string, data: { status?: string; budget?: number }) =>
    api.patch(`/enquiries?id=${id}`, data),
  delete: (id: string) => api.delete(`/enquiries?id=${id}`),
};

export const clientsAPI = {
  getAll: () => api.get('/clients'),
  getById: (id: string) => api.get(`/clients/${id}`),
  create: (data: any) => api.post('/clients', data),
  update: (id: string, data: any) => api.put(`/clients/${id}`, data),
  delete: (id: string) => api.delete(`/clients/${id}`),
};

export const projectsAPI = {
  getAll: () => api.get('/projects'),
  getById: (id: string) => api.get(`/projects/${id}`),
  create: (data: any) => api.post('/projects', data),
  update: (id: string, data: any) => api.put(`/projects/${id}`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
};

export const tasksAPI = {
  getAll: () => api.get('/tasks'),
  getById: (id: string) => api.get(`/tasks/${id}`),
  create: (data: any) => api.post('/tasks', data),
  update: (id: string, data: any) => api.put(`/tasks/${id}`, data),
  delete: (id: string) => api.delete(`/tasks/${id}`),
};

export const invoicesAPI = {
  getAll: () => api.get('/invoices'),
  getById: (id: string) => api.get(`/invoices/${id}`),
  create: (data: any) => api.post('/invoices', data),
  update: (id: string, data: any) => api.put(`/invoices/${id}`, data),
  delete: (id: string) => api.delete(`/invoices/${id}`),
  recordPayment: (id: string, data: any) =>
    api.post('/payments', { ...data, invoiceId: id }),
};

// The server keeps payments inside each invoice, so a payment is addressed by
// its invoice and its position in paymentHistory.
export const paymentsAPI = {
  create: (data: any) => api.post('/payments', data),
  update: (invoiceId: string, index: number, data: any) =>
    api.patch(`/payments/${invoiceId}`, { ...data, invoiceId, index }),
  delete: (invoiceId: string, index: number) =>
    api.delete(`/payments/${invoiceId}?invoiceId=${invoiceId}&index=${index}`),
  proofs: () => api.get('/payment-proofs'),
  reviewProof: (id: string, data: any) => api.patch(`/payment-proofs/${id}`, data),
  uploadProof: (form: FormData) =>
    api.post('/payment-proofs', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    }),
};

export const servicesAPI = {
  getAll: () => api.get('/services'),
  getById: (id: string) => api.get(`/services/${id}`),
  create: (data: any) => api.post('/services', data),
  update: (id: string, data: any) => api.put(`/services/${id}`, data),
  delete: (id: string) => api.delete(`/services/${id}`),
};

export const expensesAPI = {
  getAll: () => api.get('/expenses'),
  create: (data: any) => api.post('/expenses', data),
  update: (id: string, data: any) => api.put(`/expenses/${id}`, data),
  delete: (id: string) => api.delete(`/expenses/${id}`),
};

export const emiAPI = {
  getAll: () => api.get('/emi'),
  create: (data: any) => api.post('/emi', data),
  update: (id: string, data: any) => api.put(`/emi/${id}`, data),
  delete: (id: string) => api.delete(`/emi/${id}`),
};

export const quotationsAPI = {
  getAll: () => api.get('/quotations'),
  getById: (id: string) => api.get(`/quotations/${id}`),
  create: (data: any) => api.post('/quotations', data),
  update: (id: string, data: any) => api.put(`/quotations/${id}`, data),
  delete: (id: string) => api.delete(`/quotations/${id}`),
};

export const onboardingAPI = {
  getAll: () => api.get('/onboarding'),
  getById: (id: string) => api.get(`/onboarding/${id}`),
  create: (data: any) => api.post('/onboarding', data),
  update: (id: string, data: any) => api.put(`/onboarding/${id}`, data),
  delete: (id: string) => api.delete(`/onboarding/${id}`),
};

export const ndaAPI = {
  getAll: () => api.get('/nda-approvals'),
  create: (data: any) => api.post('/nda-approvals', data),
};

export const reviewsAPI = {
  getAll: () => api.get('/reviews'),
  create: (data: any) => api.post('/reviews', data),
  update: (id: string, data: any) => api.patch(`/reviews/${id}`, data),
  delete: (id: string) => api.delete(`/reviews/${id}`),
};

export const blogsAPI = {
  getAll: () => api.get('/blogs'),
  getById: (id: string) => api.get(`/blogs/${id}`),
  create: (data: any) => api.post('/blogs', data),
  update: (id: string, data: any) => api.put(`/blogs/${id}`, data),
  delete: (id: string) => api.delete(`/blogs/${id}`),
};

export const supportAPI = {
  getAll: () => api.get('/support-tickets'),
  getById: (id: string) => api.get(`/support-tickets/${id}`),
  create: (data: any) => api.post('/support-tickets', data),
  update: (id: string, data: any) => api.patch(`/support-tickets/${id}`, data),
  delete: (id: string) => api.delete(`/support-tickets/${id}`),
};

export const whatsappAPI = {
  getInbox: () => api.get('/whatsapp/messages'),
  getThread: (phone: string) => api.get('/whatsapp/messages', { params: { phone } }),
  markRead: (phone: string) => api.patch('/whatsapp/messages', { phone }),
  reply: (data: { phone: string; contactName?: string; text: string }) =>
    api.post('/whatsapp/messages', data),
  bulkSend: (data: any) => api.post('/whatsapp/bulk-send', data),
  getDeliveryLog: (status?: string) =>
    api.get(`/whatsapp/delivery-log?status=${status || 'all'}&limit=200`),
};

export const whatsappTemplatesAPI = {
  getAll: () => api.get('/whatsapp-templates'),
  getById: (id: string) => api.get(`/whatsapp-templates/${id}`),
  create: (data: any) => api.post('/whatsapp-templates', data),
  update: (id: string, data: any) => api.patch(`/whatsapp-templates/${id}`, data),
  delete: (id: string) => api.delete(`/whatsapp-templates/${id}`),
  syncFromMeta: () => api.get('/whatsapp-templates/sync'),
  submitToMeta: (id: string, name: string) =>
    api.post(`/whatsapp-templates/${id}/submit`, { name }),
};

export const campaignsAPI = {
  getAll: () => api.get('/campaigns'),
  getById: (id: string) => api.get(`/campaigns/${id}`),
};

export const inventoryAPI = {
  getAll: () => api.get('/inventory'),
  create: (data: any) => api.post('/inventory', data),
  update: (id: string, data: any) => api.put(`/inventory/${id}`, data),
  delete: (id: string) => api.delete(`/inventory/${id}`),
};

export const careersAPI = {
  getAll: () => api.get('/careers'),
  getById: (id: string) => api.get(`/careers/${id}`),
  create: (data: any) => api.post('/careers', data),
  update: (id: string, data: any) => api.put(`/careers/${id}`, data),
  delete: (id: string) => api.delete(`/careers/${id}`),
  getApplications: (id: string) => api.get(`/applications?jobId=${id}`),
  setApplicationStatus: (id: string, status: string) =>
    api.patch(`/applications/${id}`, { status }),
};

export const usersAPI = {
  getAll: () => api.get('/users'),
  getById: (id: string) => api.get(`/users/${id}`),
  update: (id: string, data: any) => api.put(`/users/${id}`, data),
  changePassword: (id: string, data: any) =>
    api.post(`/users/${id}/change-password`, data),
  create: (data: any) => api.post('/users', data),
  delete: (id: string) => api.delete(`/users/${id}`),
  directory: () => api.get('/users/directory'),
};

export const settingsAPI = {
  get: () => api.get('/settings'),
  update: (data: any) => api.put('/settings', data),
};

export const newsletterAPI = {
  send: (form: FormData) =>
    api.post('/newsletter', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    }),
};

export const teamAPI = {
  getAll: () => api.get('/team-members'),
  create: (data: any) => api.post('/team-members', data),
  update: (id: string, data: any) => api.put(`/team-members/${id}`, data),
  delete: (id: string) => api.delete(`/team-members/${id}`),
};

export const aboutTeamAPI = {
  getAll: () => api.get('/about-team'),
  create: (data: any) => api.post('/about-team', data),
  update: (id: string, data: any) => api.put('/about-team', { ...data, _id: id }),
  delete: (id: string) => api.delete(`/about-team?id=${id}`),
};

export const workGalleryAPI = {
  getAll: () => api.get('/work-gallery?full=1'),
  create: (data: any) => api.post('/work-gallery', data),
  update: (id: string, data: any) => api.put(`/work-gallery/${id}`, data),
  delete: (id: string) => api.delete(`/work-gallery/${id}`),
};

export const photosAPI = {
  getAll: () => api.get('/photos'),
  create: (data: any) => api.post('/photos', data),
  update: (id: string, data: any) => api.put(`/photos/${id}`, data),
  delete: (id: string) => api.delete(`/photos/${id}`),
};

export const reelsAPI = {
  getAll: () => api.get('/reels'),
  create: (data: any) => api.post('/reels', data),
  update: (id: string, data: any) => api.put(`/reels/${id}`, data),
  delete: (id: string) => api.delete(`/reels/${id}`),
};

export const trashAPI = {
  getAll: () => api.get('/trash'),
  restore: (id: string) => api.patch(`/trash/${id}`, {}),
  deletePermanently: (id: string) => api.delete(`/trash/${id}`),
};

export const erpAPI = {
  getEvents: () => api.get('/erp-events'),
};

export const brandGuideAPI = {
  getAll: () => api.get('/brand-guides'),
  create: (data: any) => api.post('/brand-guides', data),
  update: (id: string, data: any) => api.put(`/brand-guides/${id}`, data),
  delete: (id: string) => api.delete(`/brand-guides/${id}`),
  uploadPdf: (formData: any) =>
    api.post('/upload-brand-guide-pdf', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  parsePdf: (pdfBase64: string) =>
    api.post('/parse-brand-guide-pdf', { pdfBase64 }),
  sendEmail: (data: any) => api.post('/send-brand-guide-email', data),
  /** Hands the stored PDF to WhatsApp; answers with its media id. */
  uploadToWhatsApp: (pdfUrl: string, filename: string) =>
    api.post('/upload-whatsapp-media', { pdfUrl, filename }, { timeout: 60000 }),
  sendWhatsApp: (data: any) => api.post('/send-brand-guide-whatsapp', data),
};

// Nest products (HR / Leads / Play) are sold from this CRM; each one has the
// same set of admin endpoints under a product-specific prefix.
export type Product = 'hr' | 'leads' | 'gym' | 'play' | 'care';

const PRODUCT_PATHS: Record<
  Product,
  { key: string; invoices?: string; offers?: string; support?: string }
> = {
  hr: { key: 'hrms', invoices: 'nesthr-invoices', offers: 'hrms-offers', support: 'hrms' },
  leads: { key: 'leads', invoices: 'nestleads-invoices', offers: 'nestleads-offers', support: 'nestleads' },
  gym: { key: 'gym', invoices: 'nestgym-invoices', support: 'nestgym' },
  play: { key: 'play', invoices: 'nestplay-invoices', offers: 'nestplay-offer-codes' },
  care: { key: 'care' },
};

export const productsAPI = {
  hasInvoices: (p: Product) => !!PRODUCT_PATHS[p].invoices,
  getInvoices: (p: Product, status = 'all') =>
    api.get(
      `/${PRODUCT_PATHS[p].invoices}${status !== 'all' ? `?status=${status}` : ''}`,
    ),
  getOffers: (p: Product) => api.get(`/${PRODUCT_PATHS[p].offers}`),
  getOffer: (p: Product, id: string) =>
    api.get(`/${PRODUCT_PATHS[p].offers}/${id}`),
  createOffer: (p: Product, data: any) =>
    api.post(`/${PRODUCT_PATHS[p].offers}`, data),
  updateOffer: (p: Product, id: string, data: any) =>
    api.patch(`/${PRODUCT_PATHS[p].offers}/${id}`, data),
  deleteOffer: (p: Product, id: string) =>
    api.delete(`/${PRODUCT_PATHS[p].offers}/${id}`),
  getTickets: (p: Product) =>
    api.get(`/support-tickets?source=${PRODUCT_PATHS[p].support}`),
  updateTicket: (id: string, data: any) =>
    api.patch(`/support-tickets/${id}`, data),
};

export const whatsappSendAPI = {
  getApprovedTemplates: () => api.get('/whatsapp-templates?status=APPROVED'),
  sendTemplate: (data: {
    phone: string;
    templateName: string;
    templateLang: string;
    components: any[];
  }) => api.post('/whatsapp/send-template', data),
};

// ── Product accounts (every Nest product shares these) ────────────────────
const accountsPath = (p: Product, id?: string) =>
  `/product-accounts/${PRODUCT_PATHS[p].key}${id ? `/${id}` : ''}`;

export const accountsAPI = {
  list: (p: Product) => api.get(accountsPath(p), { timeout: 30000 }),
  get: (p: Product, id: string) => api.get(accountsPath(p, id), { timeout: 30000 }),
  create: (p: Product, data: any) => api.post(accountsPath(p), data),
  update: (p: Product, id: string, data: any) => api.patch(accountsPath(p, id), data),
  setSubscription: (p: Product, id: string, data: any) =>
    api.put(`${accountsPath(p, id)}/subscription`, data),
  credits: (p: Product, id: string) => api.get(`${accountsPath(p, id)}/credits`),
  addCredits: (p: Product, id: string, data: any) =>
    api.post(`${accountsPath(p, id)}/credits`, data),
  setCredits: (p: Product, id: string, data: any) =>
    api.put(`${accountsPath(p, id)}/credits`, data),
  addUser: (p: Product, id: string, data: any) =>
    api.post(`${accountsPath(p, id)}/users`, data),
  updateUser: (p: Product, uid: string, data: any) =>
    api.patch(`${accountsPath(p)}/users/${uid}`, data),
  removeUser: (p: Product, uid: string) => api.delete(`${accountsPath(p)}/users/${uid}`),
  deletions: (p: Product, id?: string) =>
    api.get('/account-deletions', { params: { product: PRODUCT_PATHS[p].key, id } }),
  deletion: (p: Product, data: { action: string; id: string; confirm?: string }) =>
    api.post('/account-deletions', { ...data, product: PRODUCT_PATHS[p].key }),
  metrics: (p: Product, params: any) =>
    api.get('/product-metrics', {
      params: { product: PRODUCT_PATHS[p].key, ...params },
      timeout: 30000,
    }),
  health: (p: Product) =>
    api.get('/product-health', {
      params: { product: PRODUCT_PATHS[p].key },
      timeout: 30000,
    }),
};

// ── Modules that mirror the dashboard one to one ──────────────────────────
const crud = (path: string) => ({
  getAll: () => api.get(path),
  create: (data: any) => api.post(path, data),
  update: (id: string, data: any) => api.put(`${path}/${id}`, data),
  delete: (id: string) => api.delete(`${path}/${id}`),
});

export const modulesAPI = crud('/modules');
export const brandLogosAPI = {
  ...crud('/brand-logos'),
  getAll: () => api.get('/brand-logos?all=1'),
};
export const agreementsAPI = {
  getAll: () => api.get('/agreements'),
  create: (data: any) => api.post('/agreements', data),
  update: (id: string, data: any) => api.patch(`/agreements/${id}`, data),
};

export const milestonesAPI = {
  mine: () => api.get('/my-work'),
  forProject: (id: string) => api.get(`/projects/${id}/milestones`),
  add: (id: string, data: any) => api.post(`/projects/${id}/milestones`, data),
  act: (id: string, data: any) => api.patch(`/milestones/${id}/work`, data),
  delete: (id: string) => api.delete(`/milestones/${id}/work`),
};
export const projectReviewAPI = (id: string, data: any) =>
  api.post(`/projects/${id}/review`, data);

export const meetingsAPI = {
  getAll: (sync = false) => api.get(`/meetings${sync ? '?sync=1' : ''}`, { timeout: 30000 }),
  create: (data: any) => api.post('/meetings', data, { timeout: 30000 }),
  update: (id: string, data: any) => api.patch(`/meetings/${id}`, data, { timeout: 30000 }),
};

export const bookingsAPI = {
  getAll: () => api.get('/bookings'),
  options: () => api.get('/bookings/options'),
  create: (data: any) => api.post('/bookings', data),
  setStatus: (id: string, status: string) => api.patch(`/bookings/${id}`, { status }),
  retryInvoice: (id: string) => api.post(`/bookings/${id}/invoice`, {}),
};

export const portalAPI = {
  assets: () => api.get('/portal-assets'),
  createAsset: (data: any) => api.post('/portal-assets', data),
  updateAsset: (id: string, data: any) => api.put(`/portal-assets?id=${id}`, data),
  deleteAsset: (id: string) => api.delete(`/portal-assets?id=${id}`),
  passes: () => api.get('/portal-passes'),
  createPass: (data: any) => api.post('/portal-passes', data),
  revokePass: (id: string) => api.delete(`/portal-passes?id=${id}`),
};

export const announcementAPI = {
  get: () => api.get('/announcement'),
  save: (data: { text: string; enabled: boolean }) => api.put('/announcement', data),
};

export const notificationsAPI = {
  unread: () => api.get('/notifications'),
  read: (id: string) => api.patch('/notifications', { id }),
  readAll: () => api.patch('/notifications', { all: true }),
};

export const changeLogAPI = {
  list: (params: { q: string; entity: string; day: string }) =>
    api.get('/change-log', { params }),
};

export const dbManagerAPI = {
  get: (params: any) => api.get('/db-manager', { params }),
  write: (data: any) => api.post('/db-manager', data),
};

export const accessAPI = {
  staff: () => api.get('/settings/sidebar'),
  saveStaff: (data: any) => api.post('/settings/sidebar', data),
  client: () => api.get('/settings/client-sidebar'),
  saveClient: (allowedClientPages: string[]) =>
    api.post('/settings/client-sidebar', { allowedClientPages }),
};

export const nestHrWaAPI = {
  view: (params: any) => api.get('/nest-hr-wa', { params }),
  send: (data: any) => api.post('/nest-hr-wa', data, { timeout: 120000 }),
};
export const creditBillsAPI = {
  getAll: () => api.get('/nesthr-credit-bills'),
};
export const quotationActions = {
  welcomeMail: (id: string) => api.post(`/quotations/${id}/welcome`, {}),
  welcomeLetter: (id: string, channel: string) =>
    api.post(`/quotations/${id}/welcome-letter`, { channels: [channel] }),
  convert: (id: string) => api.post(`/quotations/${id}/convert`, {}),
};
export const deliverablesAPI = {
  forProject: (projectId: string) => api.get('/deliverables', { params: { projectId } }),
  create: (data: any) => api.post('/deliverables', data),
};

export const fixedExpensesAPI = {
  ...crud('/fixed-expenses'),
  setPayment: (id: string, data: any) => api.post(`/fixed-expenses/${id}/payment`, data),
};
