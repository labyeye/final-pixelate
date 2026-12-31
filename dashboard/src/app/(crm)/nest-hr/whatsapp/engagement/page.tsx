"use client";

import { PageShell, Compose } from "@/components/nest-hr-wa/shared";
import { playbooks } from "@/components/nest-hr-wa/playbooks";

export default function Page() {
  return (
    <PageShell title="Engagement & Retention" sub="Nudge inactive customers, push onboarding, upsell and ask for feedback.">
      <Compose product="hrms" playbooks={playbooks("hrms").engagement} />
    </PageShell>
  );
}
