"use client";

import { PageShell, Compose } from "@/components/nest-hr-wa/shared";

export default function Page() {
  return (
    <PageShell title="Custom Audience" sub="Combine any conditions: status, plan, expiry, inactivity, usage, joining date.">
      <Compose product="hrms" />
    </PageShell>
  );
}
