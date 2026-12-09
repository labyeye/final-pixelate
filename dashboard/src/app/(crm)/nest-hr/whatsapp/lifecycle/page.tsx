"use client";

import { PageShell, Compose } from "@/components/nest-hr-wa/shared";
import { lifecycle } from "@/components/nest-hr-wa/playbooks";

export default function Page() {
  return (
    <PageShell title="Lifecycle & Renewals" sub="Welcome, trial, renewal and win-back messages to Nest HR customers.">
      <Compose playbooks={lifecycle} />
    </PageShell>
  );
}
