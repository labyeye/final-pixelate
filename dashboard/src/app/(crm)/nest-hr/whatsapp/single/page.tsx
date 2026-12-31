"use client";

import { PageShell, Compose } from "@/components/nest-hr-wa/shared";

export default function Page() {
  return (
    <PageShell title="Single Message" sub="Send one message to one Nest HR customer.">
      <Compose product="hrms" single />
    </PageShell>
  );
}
