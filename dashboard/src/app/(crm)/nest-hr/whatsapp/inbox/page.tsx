"use client";

import { PageShell, Inbox } from "@/components/nest-hr-wa/shared";

export default function Page() {
  return (
    <PageShell title="WhatsApp Inbox" sub="Replies from Nest HR customers. Answer them here.">
      <Inbox product="hrms" />
    </PageShell>
  );
}
