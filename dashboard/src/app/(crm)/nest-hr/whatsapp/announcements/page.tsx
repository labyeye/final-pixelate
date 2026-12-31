"use client";

import { PageShell, Compose } from "@/components/nest-hr-wa/shared";
import { playbooks } from "@/components/nest-hr-wa/playbooks";

export default function Page() {
  return (
    <PageShell title="Announcements & Offers" sub="Product updates, maintenance notices, offers and greetings.">
      <Compose product="hrms" playbooks={playbooks("hrms").announcements} />
    </PageShell>
  );
}
