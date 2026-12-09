"use client";

import { PageShell, Compose } from "@/components/nest-hr-wa/shared";
import { announcements } from "@/components/nest-hr-wa/playbooks";

export default function Page() {
  return (
    <PageShell title="Announcements & Offers" sub="Product updates, maintenance notices, offers and greetings.">
      <Compose playbooks={announcements} />
    </PageShell>
  );
}
