// Runs once when the Next.js server process boots (dev and prod, PM2 restarts
// included). Pings each connected product's backend so a misconfigured URL/
// secret or a down backend shows up immediately in the server logs instead of
// only surfacing later as a "Fetch Failed" toast somewhere in the CRM UI.
type ProductCheck = {
  label: string;
  backendUrl: string;
  secret: string;
};

async function checkProduct({ label, backendUrl, secret }: ProductCheck) {
  if (!backendUrl || !secret) {
    console.log(`⚠️  ${label} not configured — missing backend URL or secret`);
    return;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${backendUrl}/internal/stats`, {
      headers: { "X-Stats-Key": secret },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      console.log(`✅ ${label} Connected (${backendUrl})`);
    } else {
      console.log(`❌ ${label} responded with ${res.status} (${backendUrl})`);
    }
  } catch (err: any) {
    console.log(`❌ ${label} unreachable at ${backendUrl} — ${err?.message ?? err}`);
  }
}

export async function register() {
  // This module is also loaded for the edge runtime; only run the checks
  // once, from the actual Node.js server process.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const products: ProductCheck[] = [
    {
      label: "Nest HR",
      backendUrl: process.env.NESTHR_BACKEND_URL ?? "",
      secret: process.env.NESTHR_STATS_SECRET ?? "",
    },
    {
      label: "Nest Academy",
      backendUrl: process.env.NESTPLAY_BACKEND_URL ?? "",
      secret: process.env.NESTPLAY_STATS_SECRET ?? "",
    },
    {
      label: "Nest Leads",
      backendUrl: process.env.NESTLEADS_BACKEND_URL ?? "",
      secret: process.env.NESTLEADS_SECRET ?? "",
    },
  ];

  // 30-day account deletions: purge whatever is due, hourly (also checked whenever the Accounts page is opened).
  if (process.env.NESTHR_MONGO_URI || process.env.NESTLEADS_MONGO_URI || process.env.NESTGYM_MONGO_URI) {
    const purge = () => import("@/lib/account-delete").then((m) => m.purgeDue()).catch((e) => console.log("account purge:", e?.message ?? e));
    setTimeout(purge, 60_000).unref?.();
    setInterval(purge, 3_600_000).unref?.();
  }

  // WhatsApp reminders, hourly. Production only: a dev machine may point at the live database.
  if (process.env.NODE_ENV === "production") {
    const remind = () => import("@/lib/reminders").then((m) => m.runReminders()).then((r) => (r.sent || r.failed) && console.log("reminders:", r)).catch((e) => console.log("reminders:", e?.message ?? e));
    setTimeout(remind, 90_000).unref?.();
    setInterval(remind, 3_600_000).unref?.();
    // Monday message to product customers who stopped using it
    const nudge = () => import("@/lib/inactive-clients").then((m) => m.runInactive()).then((r) => (r.sent || r.failed) && console.log("inactive clients:", r)).catch((e) => console.log("inactive clients:", e?.message ?? e));
    // Hosting: one disk reading a day per VM, and renewal invoices for plans that asked for them
    if (process.env.PROXMOX_URL) {
      const hosting = () => import("@/lib/hosting").then((m) => m.runHosting()).then((r) => (r.made.length || r.failed.length) && console.log("hosting:", r)).catch((e) => console.log("hosting:", e?.message ?? e));
      setTimeout(hosting, 150_000).unref?.();
      setInterval(hosting, 3_600_000).unref?.();
    }
    setTimeout(nudge, 120_000).unref?.();
    setInterval(nudge, 3_600_000).unref?.();
  }

  console.log("— Checking connected product backends —");
  await Promise.all(products.map(checkProduct));
}
