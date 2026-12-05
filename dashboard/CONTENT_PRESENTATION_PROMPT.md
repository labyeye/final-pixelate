# Task: improve how content is presented across the Pixelate Nest dashboard

App: `final-pixelate/dashboard` (Next.js, Turbopack, `npm run dev` on port 9002, often already running).

## Do not change the design
- Keep the neo-brutalism skin: black borders, hard shadows, colours, sidebar, DM Sans.
- Keep the app-wide `font-weight: 400 !important` rule at the end of `src/app/globals.css`. It is deliberate. Build hierarchy with size, colour, spacing and order, not bold.
- No new dependencies. Do not change API contracts or database models unless a number cannot be computed otherwise; ask first.
- The project is not a git repository. Copy `src` to a backup folder before editing.

## Rules for every page
1. **True numbers only.** No hardcoded percentages or trends. Show a change only if it is calculated, and name the period. A failed request shows an error with Retry, never a silent 0 or a missing section.
2. **Money.** One shared formatter based on `src/lib/currency.ts`: `en-IN` grouping, no paise on summary cards, paise in invoices and ledgers, negatives as `-₹1,79,870`. Replace bare `toLocaleString()` on money. Do not change PDF output.
3. **Dates** as `05 Dec 2026`. **Statuses** with one label and colour mapping across pages.
4. **Order:** needs action (overdue, due, pending, expiring) first, then key numbers, then trends, then reference lists.
5. **Summary cards:** at most 4 primary per row, no orphan card in the grid. The most important is larger or coloured; a loss is red.
6. **Tables:** newest or most urgent first, numbers right-aligned, search and status filter where the list can exceed about 20 rows, paginate beyond about 50.
7. **States:** every data view has loading, empty (with the next action) and error states.
8. **Headings:** one page title at `text-2xl` or `text-3xl`, replacing `text-4xl` to `text-6xl` page titles. Use the same header layout everywhere.
9. **Charts:** only when there is enough data to compare. Use bars for monthly totals, not a smoothed line. Otherwise show the number.

## Home page (`src/app/(crm)/dashboard/page.tsx`), do this first
- Remove the hardcoded `+1.1%`, `+2.4%`, `+4.2%`, `-0.8%`.
- Revenue currently sums every invoice, including DUE. Count money actually received and show Due as its own card. Check the invoice and payment models for partial payments, and apply the same definition in `analytics/page.tsx` and `clients/[id]/page.tsx`.
- Primary cards: Revenue, Expense, Net Profit, Due. Other counts go in a smaller row.
- Add a "Needs attention" block: due invoices, overdue tasks, expiring subscriptions.
- Replace the large "Our Team" cards (phone numbers, earnings) with a compact list or a link.
- The NestHR overview did not appear on screen. Find out whether `/api/nesthr-stats` is failing and report why.
- The dev overlay showed "1 Issue". Find and fix or report it.
- Check the staff view of this page too.

## Check every page and module
Go through every `page.tsx` under `src/app/(crm)` and every item in `src/lib/nav-config.ts`:
- Overview: dashboard, analytics, account-security
- Products: nest-hr, nest-leads, nest-gym, nest-play (Academy), nest-care (Doc). Many of these are thin wrappers, so fix the shared components: `accounts-admin`, `product-metrics`, `product-insights`, `support/ProductSupportPage`. Invoice, offer and subscription pages are near duplicates; apply the same fix to each.
- Sales: clients, clients/[id], quotations (list, create, view), onboarding, nda-approval, agreements, brand-guide
- Finance: invoicing, trash, dashboard/payments, expenses, emi
- Operations: projects, portal, tasks, services, inventory, timeline
- Marketing: reviews, newsletter, announcement-bar, blogs, work-gallery, photo-galleries, reels
- WhatsApp: whatsapp-send, whatsapp-webhook, whatsapp-templates
- HR and support: about-us-team, careers, developers-and-editors, support
- Admin: login-audit, db-manager, dashboard/reports, dashboard/settings, erp-console, users, profile
- Client portal: client-portal, client/development, client/support

Heaviest pages by size and density: dashboard/payments, whatsapp-templates, dashboard/reports, emi, invoicing, analytics.

## How to work
1. First produce an audit table: page, problems found (by rule number), proposed fix. Open each page in the running app as well as reading the code. The user logs in themselves; never ask for the password.
2. Stop and wait for approval.
3. Implement one module at a time: shared helpers and components first, then Home, Finance, Sales, Products, the rest.
4. After each module run the type check and view the changed pages. Do not send messages, delete records or change live data while testing.
5. Report what changed, what was verified and what was not.
