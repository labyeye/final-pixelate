"use client";

import { PageShell, Campaigns } from "@/components/nest-hr-wa/shared";

export default function Page() {
  return (
    <PageShell title="Campaign History" sub="Sent, delivered, read and replied counts for every campaign.">
      <Campaigns product="hrms" />
    </PageShell>
  );
}
