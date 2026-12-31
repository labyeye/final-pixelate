"use client";

import { PageShell, Compose } from "@/components/nest-hr-wa/shared";
import { playbooks } from "@/components/nest-hr-wa/playbooks";

export default function Page() {
  return (
    <PageShell title="Lifecycle & Renewals" sub="Welcome, trial, renewal and win-back messages to Nest HR customers.">
      <Compose product="hrms" playbooks={playbooks("hrms").lifecycle} />
    </PageShell>
  );
}
