import type { Metadata } from "next";
import { joinState, openJoinLink } from "@/lib/application-onboarding";
import { JoinFlow } from "./join-flow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Join Pixelate Nest", robots: "noindex, nofollow", referrer: "no-referrer" };

/** Public page: a selected candidate accepts the offer, signs the NDA and uploads documents. No login; the link is private. */
export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const record = await openJoinLink(token);
  return (
    <div className="min-h-screen bg-background px-4 py-6 font-headline sm:py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/images/Logo_Color_Name_Large.png" alt="Pixelate Nest" className="h-14 w-auto object-contain" />
        {record ? (
          <JoinFlow token={token} initial={await joinState(record)} />
        ) : (
          <div>
            <h1 className="text-lg font-bold">This link is no longer valid.</h1>
            <p className="text-muted-foreground">Please ask Pixelate Nest to send you a new one.</p>
          </div>
        )}
      </div>
    </div>
  );
}
