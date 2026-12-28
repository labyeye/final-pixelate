"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

type Due = { key: string; kind: string; name: string; text: string };

/** Switch for the automatic shoot, quotation and payment reminders, with a list of who is next. */
export function WhatsAppRemindersCard() {
  const [data, setData] = useState<{ enabled: boolean; due: Due[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    apiFetch("/api/reminders").then((r) => (r.ok ? r.json() : null)).then(setData).catch(() => {});
  }, []);
  if (!data) return null;

  const toggle = async () => {
    const enabled = !data.enabled;
    setBusy(true);
    const res = await apiFetch("/api/reminders", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled }) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return toast({ title: "Not saved", description: "Please try again.", variant: "destructive" });
    setData({ ...data, enabled });
    toast({ title: enabled ? "Reminders are on" : "Reminders are off" });
  };

  return (
    <section className="border-2 border-black bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">WhatsApp reminders: {data.enabled ? "On" : "Off"}</h2>
          <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">
            <li>Shoots: client and team 1 to 2 days before, team again on the day</li>
            <li>Quotations with no answer: once a week, up to 4 times</li>
            <li>Overdue invoices: every Monday, one message per client</li>
          </ul>
        </div>
        <Button onClick={toggle} disabled={busy} variant={data.enabled ? "outline" : "default"}>
          {data.enabled ? "Turn off" : "Turn on"}
        </Button>
      </div>
      <h3 className="mt-4 text-sm font-bold">{data.due.length ? `${data.due.length} message(s) ${data.enabled ? "waiting for the next hourly run" : "would go out now"}` : "Nobody is due a message right now"}</h3>
      <ul className="mt-2 max-h-72 divide-y overflow-y-auto text-sm">
        {data.due.map((d) => (
          <li key={d.key} className="py-2">
            <b>{d.name}</b> · {d.kind}
            <p className="whitespace-pre-line text-xs text-muted-foreground">{d.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
