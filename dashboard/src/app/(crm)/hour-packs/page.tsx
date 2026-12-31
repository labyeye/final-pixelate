"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, Clock, Plus, Trash2, Users } from "lucide-react";
import { useList } from "@/hooks/use-list";
import { toast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api-fetch";
import { sendInvoice } from "@/lib/send-docs";
import { formatCurrencyWeb } from "@/lib/currency";
import { HOUR_PACKS, HOUR_PACK_GST, HOUR_PACK_SERVICE, chargedHours, hoursText, type HourAccount, type HourEntry } from "@/lib/hour-packs";
import { HourLedger } from "@/components/clients/hour-ledger";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CardListSkeleton } from "@/components/ui/skeletons";
import { StatCard } from "@/components/ui/stat-card";
import { RowAction } from "@/components/ui/row-action";
import { trendOf, trendOfChanges } from "@/lib/trend";

const LOW = 2;

function localDay(plusDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + plusDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function send(url: string, init: RequestInit) {
  const res = await apiFetch(url, { headers: { "Content-Type": "application/json" }, ...init });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || "Could not save");
  return body;
}

export default function HourPacksPage() {
  const { rows, reload, ready, error } = useList<HourAccount>("/api/hour-packs");
  const [allotTo, setAllotTo] = useState<string | null>(null); // "" = client not picked yet
  const [workFor, setWorkFor] = useState<HourAccount | null>(null);
  const [undo, setUndo] = useState<{ account: HourAccount; entry: HourEntry } | null>(null);

  const left = rows.reduce((sum, r) => sum + r.balance, 0);
  const low = rows.filter((r) => r.balance <= LOW);
  const newest = (r: HourAccount) => r.entries.map((e) => e.date).sort().at(-1);
  const oldest = (r: HourAccount) => r.entries.map((e) => e.date).sort()[0];

  async function confirmUndo() {
    if (!undo) return;
    try {
      await send(`/api/hour-packs?clientId=${undo.account._id}&entryId=${undo.entry.id}`, { method: "DELETE" });
      toast({ title: undo.entry.type === "pack" ? "Pack removed and invoice cancelled" : "Work removed, hours given back" });
      reload();
    } catch (e: any) {
      toast({ title: "Could not remove", description: e.message, variant: "destructive" });
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Hour Packs</h1>
          <p className="text-muted-foreground mt-1">Allot prepaid hours to a client. The invoice is made for you.</p>
        </div>
        <Button size="lg" onClick={() => setAllotTo("")}><Plus className="h-4 w-4" /> Allot pack</Button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={Users} label="Clients With Packs" value={rows.length} loading={!ready} trend={trendOf(rows, undefined, oldest)} />
        <StatCard icon={Clock} label="Hours Left To Deliver" value={left} loading={!ready} trend={trendOfChanges(rows.flatMap((r) => r.entries.map((e) => ({ at: e.date, by: e.type === "pack" ? e.hours : -e.hours }))))} />
        <StatCard icon={AlertCircle} iconVariant="secondary" label={`Low Balance (${LOW} hrs or less)`} value={low.length} loading={!ready} trend={trendOf(low, undefined, newest)} upIsBad />
      </div>

      {!ready ? (
        <CardListSkeleton />
      ) : rows.length === 0 ? (
        <div className="border-2 border-black bg-white p-8 text-center text-muted-foreground">
          {error ? "Hour packs could not be loaded." : "No packs yet. Allot the first one to a client."}
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map((account) => (
            <section key={account._id} className="border-2 border-black bg-white">
              <div className="flex flex-wrap items-center gap-3 p-4">
                <div className="flex-1 min-w-[12rem]">
                  <Link href={`/clients/${account._id}`} className="text-lg font-black hover:underline">{account.clientName || "Client"}</Link>
                  <p className={account.balance <= LOW ? "text-sm font-bold text-red-600" : "text-sm text-muted-foreground"}>
                    {hoursText(account.balance)} left
                  </p>
                </div>
                <Button variant="outline" onClick={() => setAllotTo(account._id)}>Allot pack</Button>
                <Button disabled={account.balance <= 0} onClick={() => setWorkFor(account)}>Log work</Button>
              </div>
              <HourLedger
                entries={account.entries}
                action={(entry) => (
                  <RowAction icon={Trash2} label={`Remove ${entry.note}`} tone="danger" onClick={() => setUndo({ account, entry })} />
                )}
              />
            </section>
          ))}
        </div>
      )}

      {allotTo !== null && <AllotDialog initialClient={allotTo} onClose={() => setAllotTo(null)} onSaved={reload} />}
      {workFor && <WorkDialog account={workFor} onClose={() => setWorkFor(null)} onSaved={reload} />}

      <AlertDialog open={!!undo} onOpenChange={(open) => !open && setUndo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {undo?.entry.note}?</AlertDialogTitle>
            <AlertDialogDescription>
              {undo?.entry.type === "pack"
                ? `${hoursText(undo.entry.hours)} will be taken back and invoice ${undo.entry.invoiceNo || ""} will be cancelled.`
                : `${hoursText(undo?.entry.hours ?? 0)} will go back to the client's balance.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction onClick={confirmUndo}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function AllotDialog({ initialClient, onClose, onSaved }: { initialClient: string; onClose: () => void; onSaved: () => void }) {
  const [clients, setClients] = useState<any[]>([]);
  const [clientId, setClientId] = useState(initialClient);
  const [pick, setPick] = useState<number | "custom">(10);
  const [hours, setHours] = useState("30");
  const [price, setPrice] = useState("");
  const [dueDate, setDueDate] = useState(localDay(7));
  const [saving, setSaving] = useState(false);
  const [requestId] = useState(() => crypto.randomUUID());

  useEffect(() => {
    apiFetch("/api/clients?slim=names")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Request failed"))))
      .then(setClients)
      .catch(() => toast({ title: "Could not load clients", variant: "destructive" }));
  }, []);
  const options = useMemo(() => clients.map((c) => ({ value: String(c._id), label: c.name || "Unnamed client" })), [clients]);

  const pack = HOUR_PACKS.find((p) => p.hours === pick);
  const amount = pack ? pack.price : Number(price || 0);
  const packHours = pack ? pack.hours : Number(hours || 0);
  const tax = (amount * HOUR_PACK_GST) / 100;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { entry } = await send("/api/hour-packs", {
        method: "POST",
        body: JSON.stringify({ type: "pack", requestId, clientId, hours: packHours, price: amount, dueDate }),
      });
      // the client list here holds only names; the PDF needs the address and GST, the message the number
      const get = (url: string) => apiFetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      const [invoice, client] = await Promise.all([entry.invoiceId ? get(`/api/invoices/${entry.invoiceId}`) : null, get(`/api/clients/${clientId}`)]);
      if (invoice && client) sendInvoice(invoice, client, { saved: `${hoursText(entry.hours)} added and invoice created` });
      else toast({ title: `${hoursText(entry.hours)} added`, description: `Invoice ${entry.invoiceNo} is in Invoicing.` });
      onSaved();
      onClose();
    } catch (err: any) {
      toast({ title: "Pack not allotted", description: err.message, variant: "destructive" });
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-auto">
        <DialogHeader><DialogTitle>Allot hour pack</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Client</Label>
            <Combobox options={options} value={clientId} onChange={setClientId} placeholder="Choose a client" />
          </div>
          <div className="space-y-2" role="radiogroup" aria-label="Pack">
            {[...HOUR_PACKS, null].map((p) => {
              const value = p ? p.hours : "custom";
              const active = pick === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setPick(value)}
                  className={`flex w-full items-center justify-between gap-3 border-2 border-black p-3 text-left ${active ? "bg-[#024BAB] text-white" : "bg-white"}`}
                >
                  <span>
                    <span className="block font-black">{p ? `${p.hours} hours` : "Custom"}</span>
                    <span className="block text-xs opacity-80">{p ? p.note : "Your own hours and price"}</span>
                  </span>
                  {p && (
                    <span className="text-right">
                      <span className="block font-black tabular-nums">{formatCurrencyWeb(p.price, "summary")}</span>
                      <span className="block text-xs opacity-80">{formatCurrencyWeb(p.price / p.hours, "summary")}/hr</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {!pack && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="hp-hours">Hours</Label>
                <Input id="hp-hours" type="number" min="0.25" step="0.25" required value={hours} onChange={(e) => setHours(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hp-price">Price before GST</Label>
                <Input id="hp-price" type="number" min="1" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} />
              </div>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="hp-due">Payment due</Label>
            <Input id="hp-due" type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="border-2 border-black p-3 text-sm">
            <p className="font-bold">{HOUR_PACK_SERVICE.name}</p>
            <div className="mt-1 flex justify-between tabular-nums">
              <span className="text-muted-foreground">{formatCurrencyWeb(amount)} + {HOUR_PACK_GST}% GST {formatCurrencyWeb(tax)}</span>
              <span className="font-black">{formatCurrencyWeb(amount + tax)}</span>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving || !clientId}>{saving ? "Saving..." : "Allot and make invoice"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function WorkDialog({ account, onClose, onSaved }: { account: HourAccount; onClose: () => void; onSaved: () => void }) {
  const [note, setNote] = useState("");
  const [date, setDate] = useState(localDay());
  const [committed, setCommitted] = useState("1");
  const [actual, setActual] = useState("1");
  const [saving, setSaving] = useState(false);
  const [requestId] = useState(() => crypto.randomUUID());
  const charged = chargedHours(Number(committed || 0), Number(actual || 0));
  const after = account.balance - charged;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await send("/api/hour-packs", {
        method: "POST",
        body: JSON.stringify({ type: "work", requestId, clientId: account._id, note, date, committed, actual }),
      });
      toast({ title: `${hoursText(charged)} used, ${hoursText(after)} left` });
      onSaved();
      onClose();
    } catch (err: any) {
      toast({ title: "Work not saved", description: err.message, variant: "destructive" });
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Log work for {account.clientName}</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="hw-note">What was done (the client sees this)</Label>
            <Input id="hw-note" required maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Homepage banner change" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="hw-date">Date</Label>
              <Input id="hw-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hw-committed">Committed hours</Label>
              <Input id="hw-committed" type="number" min="0.25" step="0.25" required value={committed} onChange={(e) => setCommitted(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hw-actual">Actual hours</Label>
              <Input id="hw-actual" type="number" min="0.25" step="0.25" required value={actual} onChange={(e) => setActual(e.target.value)} />
            </div>
          </div>
          <p className={`border-2 border-black p-3 text-sm font-bold ${after < 0 ? "text-red-600" : ""}`}>
            {after < 0
              ? `Only ${hoursText(account.balance)} left. Allot a new pack first.`
              : `${hoursText(charged)} will be used, ${hoursText(after)} will be left.`}
            {Number(actual) > Number(committed) && after >= 0 && <span className="block font-normal text-muted-foreground">The extra {hoursText(Number(actual) - Number(committed))} are on you, not the client.</span>}
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving || after < 0}>{saving ? "Saving..." : "Save work"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
