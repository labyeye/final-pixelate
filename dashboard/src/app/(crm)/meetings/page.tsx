"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { CardListSkeleton } from "@/components/ui/skeletons";
import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, RefreshCw, Video } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { askConfirm } from "@/lib/action-flow";

type Meeting = {
  _id: string;
  title: string;
  agenda: string;
  startAt: string;
  endAt: string;
  clientId: string;
  clientName: string;
  attendees: { email: string; response: string }[];
  meetLink: string;
  status: "scheduled" | "completed" | "cancelled";
  notes: string;
  actionItems: string;
};

const RESPONSE: Record<string, string> = {
  accepted: "Accepted",
  declined: "Declined",
  tentative: "Maybe",
  needsAction: "No reply",
};

const empty = { title: "", agenda: "", start: "", minutes: 30, emails: [] as string[], extra: "", clientId: "" };

// datetime-local wants local time without a zone
const toLocal = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function MeetingsPage() {
  const { toast } = useToast();
  const [google, setGoogle] = useState<any>(null);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [team, setTeam] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<Meeting | null>(null);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState<Meeting | null>(null);
  const [notes, setNotes] = useState("");
  const [actionItems, setActionItems] = useState("");

  const fail = useCallback(
    (description: string) => toast({ title: "Error", description, variant: "destructive" }),
    [toast],
  );

  const list = async (url: string) => {
    const res = await apiFetch(url);
    return res.ok ? res.json() : [];
  };

  const load = useCallback(
    async (sync = false) => {
      setLoading(true);
      try {
        const res = await apiFetch(`/api/meetings${sync ? "?sync=1" : ""}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load meetings");
        setMeetings(data.meetings || []);
        if (data.syncError) fail(data.syncError);
      } catch (e: any) {
        fail(e.message);
      } finally {
        setLoading(false);
      }
    },
    [fail],
  );

  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get("google");
    if (result) {
      toast({ title: result === "connected" ? "Google account connected" : result });
      window.history.replaceState(null, "", "/meetings");
    }
    apiFetch("/api/google/connect").then((r) => r.json()).then(setGoogle).catch(() => {});
    list("/api/team-members").then((d) => setTeam(Array.isArray(d) ? d.filter((m: any) => m.email) : []));
    list("/api/clients").then((d) => setClients(Array.isArray(d) ? d : []));
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connectGoogle = async () => {
    const res = await apiFetch("/api/google/connect", { method: "POST" });
    const data = await res.json();
    if (!res.ok) return fail(data.error);
    window.location.href = data.url;
  };

  const openNew = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };

  const openEdit = (m: Meeting) => {
    const teamEmails = new Set(team.map((t) => String(t.email).toLowerCase()));
    const emails = m.attendees.map((a) => a.email);
    setEditing(m);
    setForm({
      title: m.title,
      agenda: m.agenda,
      start: toLocal(m.startAt),
      minutes: Math.round((+new Date(m.endAt) - +new Date(m.startAt)) / 60000),
      emails: emails.filter((e) => teamEmails.has(e)),
      extra: emails.filter((e) => !teamEmails.has(e)).join(", "),
      clientId: m.clientId,
    });
    setOpen(true);
  };

  const send = async (url: string, method: string, body: object, done: string) => {
    setSaving(true);
    try {
      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed");
      toast({ title: done });
      setOpen(false);
      setClosing(null);
      await load();
    } catch (e: any) {
      fail(e.message);
    } finally {
      setSaving(false);
    }
  };

  const save = () => {
    const extra = form.extra.split(/[\s,;]+/).filter(Boolean);
    const emails = [...form.emails, ...extra].map((e) => e.toLowerCase());
    if (!form.title.trim() || !form.start) return fail("Enter a title and a start time");
    if (!emails.length) return fail("Add at least one person");
    const start = new Date(form.start);
    const client = clients.find((c) => String(c._id ?? c.id) === form.clientId);
    const body = {
      title: form.title,
      agenda: form.agenda,
      startAt: start.toISOString(),
      endAt: new Date(start.getTime() + form.minutes * 60000).toISOString(),
      emails,
      clientId: form.clientId,
      clientName: client?.name || "",
    };
    if (editing)
      send(`/api/meetings/${editing._id}`, "PATCH", { action: "reschedule", ...body }, "Meeting updated, invites sent");
    else send("/api/meetings", "POST", body, "Meeting scheduled, invites sent");
  };

  const upcoming = meetings
    .filter((m) => m.status === "scheduled" && +new Date(m.endAt) >= Date.now())
    .reverse();
  const past = meetings.filter((m) => !upcoming.includes(m));

  const card = (m: Meeting) => (
    <div key={m._id} className="space-y-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{m.title}</p>
          <p className="text-sm text-muted-foreground">
            {new Date(m.startAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
            {m.clientName && ` · ${m.clientName}`}
          </p>
        </div>
        <Badge variant={m.status === "cancelled" ? "destructive" : "secondary"}>{m.status}</Badge>
      </div>
      {m.agenda && <p className="whitespace-pre-wrap text-sm">{m.agenda}</p>}
      <div className="flex flex-wrap gap-1">
        {m.attendees.map((a) => (
          <Badge key={a.email} variant="outline" className="font-normal">
            {a.email}: {RESPONSE[a.response] || a.response}
          </Badge>
        ))}
      </div>
      {m.notes && <p className="whitespace-pre-wrap text-sm"><b>Notes:</b> {m.notes}</p>}
      {m.actionItems && <p className="whitespace-pre-wrap text-sm"><b>Action items:</b> {m.actionItems}</p>}
      <div className="flex flex-wrap gap-2">
        {m.status === "scheduled" && m.meetLink && (
          <Button size="sm" asChild>
            <a href={m.meetLink} target="_blank" rel="noopener noreferrer">
              <Video className="mr-2 h-4 w-4" /> Join
            </a>
          </Button>
        )}
        {m.status === "scheduled" && (
          <>
            <Button size="sm" variant="outline" onClick={() => openEdit(m)}>Reschedule</Button>
            <Button
              size="sm"
              variant="outline"
              disabled={saving}
              onClick={async () =>
                (await askConfirm(`Cancel "${m.title}" and tell everyone?`)) &&
                send(`/api/meetings/${m._id}`, "PATCH", { action: "cancel" }, "Meeting cancelled")
              }
            >
              Cancel
            </Button>
          </>
        )}
        {m.status !== "cancelled" && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setClosing(m);
              setNotes(m.notes || "");
              setActionItems(m.actionItems || "");
            }}
          >
            {m.status === "completed" ? "Edit notes" : "Mark done"}
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <div className="container space-y-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Meetings</h1>
          <p className="text-sm text-muted-foreground">
            {!google ? "Team and client meetings" : google.connected ? `Invites are sent from ${google.email || "the connected Google account"}` : "Google Meet is not connected yet"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => load(true)} disabled={loading}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh replies
          </Button>
          {google?.connected && (
            <Button onClick={openNew}>
              <Plus className="mr-2 h-4 w-4" /> Schedule meeting
            </Button>
          )}
        </div>
      </div>

      {google && (
        <Card>
          <CardContent className="space-y-2 pt-6 text-sm">
            {!google.configured && <p>Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to the dashboard .env, then restart the server.</p>}
            <p className="break-all text-muted-foreground">Redirect URI for Google Cloud: {google.redirectUri}</p>
            <Button size="sm" variant={google.connected ? "outline" : "default"} disabled={!google.configured} onClick={connectGoogle}>
              {google.connected ? "Reconnect Google account" : "Connect Google account"}
            </Button>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <CardListSkeleton />
      ) : (
        [["Upcoming", upcoming], ["Past and closed", past]].map(([title, items]) => (
          <Card key={title as string}>
            <CardHeader><CardTitle>{title as string}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {(items as Meeting[]).length ? (items as Meeting[]).map(card) : <p className="text-sm text-muted-foreground">No meetings.</p>}
            </CardContent>
          </Card>
        ))
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Reschedule meeting" : "Schedule meeting"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Title</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Weekly team meeting" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Starts</Label>
                <Input type="datetime-local" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Length</Label>
                <select
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  value={form.minutes}
                  onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })}
                >
                  {Array.from(new Set([15, 30, 45, 60, 90, 120, form.minutes])).sort((a, b) => a - b).map((n) => (
                    <option key={n} value={n}>{n} minutes</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Team members</Label>
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
                {team.length === 0 && <p className="text-sm text-muted-foreground">No team emails found. Add them below.</p>}
                {team.map((t) => {
                  const email = String(t.email).toLowerCase();
                  return (
                    <label key={String(t._id ?? t.id)} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={form.emails.includes(email)}
                        onCheckedChange={(on) =>
                          setForm({ ...form, emails: on ? [...form.emails, email] : form.emails.filter((e) => e !== email) })
                        }
                      />
                      {t.name} <span className="text-muted-foreground">{email}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1">
              <Label>Other emails (comma separated)</Label>
              <Input value={form.extra} onChange={(e) => setForm({ ...form, extra: e.target.value })} placeholder="client@gmail.com" />
            </div>
            <div className="space-y-1">
              <Label>Client (optional)</Label>
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              >
                <option value="">None</option>
                {clients.map((c) => (
                  <option key={String(c._id ?? c.id)} value={String(c._id ?? c.id)}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Agenda (everyone invited can read this)</Label>
              <Textarea value={form.agenda} onChange={(e) => setForm({ ...form, agenda: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={save} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing ? "Save and notify" : "Schedule and send invites"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!closing} onOpenChange={(o) => !o && setClosing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{closing?.title}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Notes</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={5} />
            </div>
            <div className="space-y-1">
              <Label>Action items</Label>
              <Textarea value={actionItems} onChange={(e) => setActionItems(e.target.value)} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button
              disabled={saving}
              onClick={() => closing && send(`/api/meetings/${closing._id}`, "PATCH", { action: "complete", notes, actionItems }, "Saved")}
            >
              Save as done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
