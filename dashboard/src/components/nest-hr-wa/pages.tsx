"use client";

import { notFound } from "next/navigation";
import { PageShell, Compose, Campaigns, Inbox } from "./shared";
import { playbooks, WA_PRODUCTS, type WaProduct } from "./playbooks";

// The seven WhatsApp pages, the same for every product: /nest-<product>/whatsapp/<page>
export function WaPage({ product, page }: { product: WaProduct; page: string }) {
  const { name } = WA_PRODUCTS[product];
  const p = playbooks(product);
  const pages: Record<string, [title: string, sub: string, body: React.ReactNode]> = {
    lifecycle: ["Lifecycle & Renewals", "Welcome, trial, renewal and win-back messages.", <Compose key="l" product={product} playbooks={p.lifecycle} />],
    engagement: ["Engagement & Retention", "Nudge inactive customers, push onboarding, upsell and ask for feedback.", <Compose key="e" product={product} playbooks={p.engagement} />],
    announcements: ["Announcements & Offers", "Product updates, maintenance notices, offers and greetings.", <Compose key="a" product={product} playbooks={p.announcements} />],
    custom: ["Custom Audience", "Combine any conditions: status, plan, expiry, inactivity, usage, joining date.", <Compose key="c" product={product} />],
    single: ["Single Message", "Send one message to one customer.", <Compose key="s" product={product} single />],
    inbox: ["WhatsApp Inbox", `Replies from ${name} customers. Answer them here.`, <Inbox key="i" product={product} />],
    campaigns: ["Campaign History", "Sent, delivered, read and replied counts for every campaign.", <Campaigns key="h" product={product} />],
  };
  if (!Object.hasOwn(pages, page)) notFound();
  const [title, sub, body] = pages[page];
  return <PageShell title={`${name} · ${title}`} sub={sub}>{body}</PageShell>;
}
