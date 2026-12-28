"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bell, FileText, Image as ImageIcon, Link as LinkIcon, Mail, MessageCircle, Mic, Paperclip,
  Plus, Send, StickyNote, Trash2, Video, Wand2, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiFetch } from "@/lib/api-fetch";
import { cn } from "@/lib/utils";
import type { TaskReference } from "@/lib/task-models";
import type { AlertRule } from "@/lib/task-alerts";

const L = ({ children }: { children: React.ReactNode }) => (
  <label className="text-xs font-black uppercase tracking-wider text-muted-foreground">{children}</label>
);
const newId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

/* ---------------- References ---------------- */

const KIND_ICON = { file: FileText, image: ImageIcon, video: Video, audio: Mic, link: LinkIcon, note: StickyNote } as const;

export function ReferencesEditor({ value, onChange }: { value: TaskReference[]; onChange: (v: TaskReference[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");

  const add = (r: Omit<TaskReference, "id">) => onChange([...value, { id: newId(), ...r }]);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setErr("");
    for (const f of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", f);
      const res = await apiFetch("/api/tasks/upload", { quiet: true, method: "POST", body: fd });
      const d = await res.json().catch(() => ({}));
      if (res.ok) add({ kind: d.kind, url: d.url, title: d.title });
      else setErr(d.error || `Could not upload ${f.name}`);
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}
        onClick={() => input.current?.click()}
        className="cursor-pointer border-2 border-dashed border-black p-5 text-center transition-colors hover:bg-muted/50"
      >
        <Paperclip className="mx-auto mb-1 h-5 w-5" />
        <p className="text-sm font-bold">{busy ? "Uploading..." : "Drop files here or click to upload"}</p>
        <p className="text-xs text-muted-foreground">Photos, videos, audio, PDF, Office files, zip - up to 50MB</p>
        <input ref={input} type="file" multiple hidden onChange={(e) => upload(e.target.files)} />
      </div>
      {err && <p className="text-xs font-bold text-red-600">{err}</p>}

      <div className="flex gap-2">
        <Input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste a link (Drive, Figma, website...)" className="border-2 border-black" />
        <Button type="button" variant="outline" className="border-2 border-black font-bold" disabled={!/^https?:\/\//i.test(link)}
          onClick={() => { add({ kind: "link", url: link, title: link.replace(/^https?:\/\//, "").slice(0, 60) }); setLink(""); }}>
          <LinkIcon className="mr-1 h-4 w-4" />Add
        </Button>
      </div>
      <div className="flex gap-2">
        <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Write a note or instruction" className="border-2 border-black" />
        <Button type="button" variant="outline" className="border-2 border-black font-bold" disabled={!note.trim()}
          onClick={() => { add({ kind: "note", title: note.trim().slice(0, 40), text: note.trim() }); setNote(""); }}>
          <StickyNote className="mr-1 h-4 w-4" />Add
        </Button>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {value.map((r) => <ReferenceCard key={r.id} r={r} onRemove={() => onChange(value.filter((x) => x.id !== r.id))} />)}
      </div>
    </div>
  );
}

export function ReferenceCard({ r, onRemove }: { r: TaskReference; onRemove?: () => void }) {
  const Icon = KIND_ICON[r.kind] ?? FileText;
  return (
    <div className="nb-rise relative border-2 border-black bg-card p-2 text-sm">
      {r.kind === "image" && r.url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img loading="lazy" decoding="async" src={r.url} alt={r.title} className="mb-1 h-24 w-full border border-black object-cover" />
      )}
      {r.kind === "video" && r.url && <video src={r.url} controls className="mb-1 h-24 w-full border border-black bg-black" />}
      {r.kind === "audio" && r.url && <audio src={r.url} controls className="mb-1 w-full" />}
      <div className="flex items-center gap-2 pr-6">
        <Icon className="h-4 w-4 shrink-0" />
        {r.url ? (
          <a href={r.url} target="_blank" rel="noreferrer" className="truncate font-bold hover:underline">{r.title || r.url}</a>
        ) : (
          <span className="font-bold">{r.title}</span>
        )}
      </div>
      {r.kind === "note" && <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{r.text}</p>}
      {onRemove && (
        <button type="button" onClick={onRemove} className="absolute right-1 top-1 p-1 hover:bg-red-100" aria-label="Remove">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

/* ---------------- Alerts ---------------- */

const TRIGGER_LABEL: Record<string, string> = {
  assigned: "Task assigned", status_changed: "Status changes", due_soon: "Before due date", overdue: "When overdue",
  completed: "Task completed", comment_added: "New remark", manual: "Only when I press Send",
};
const CONDITION_FIELDS: Record<string, { label: string; ops: [string, string][]; values?: string[] }> = {
  priority: { label: "Priority", ops: [["is", "is"], ["is_not", "is not"]], values: ["low", "medium", "high"] },
  status: { label: "Status", ops: [["is", "is"], ["is_not", "is not"]], values: ["not-started", "in-progress", "done", "issues", "completed"] },
  tag: { label: "Has tag", ops: [["is", "any of"], ["is_not", "none of"]] },
  has_project: { label: "Has a project", ops: [["is", "is"]], values: ["true", "false"] },
  has_attachments: { label: "Has references", ops: [["is", "is"]], values: ["true", "false"] },
  checklist_done: { label: "Checklist done %", ops: [["gte", "at least"], ["lte", "at most"]] },
};
type Tpl = { key: string; name: string; emoji: string; category: string; trigger: string; subject: string; email: string; whatsapp: string; waVars: string[] };

const blankRule = (): AlertRule => ({
  id: newId(), enabled: true, trigger: "status_changed", offsetMinutes: 60, repeat: "once", conditions: [],
  email: { enabled: false, to: { assignee: true }, subject: "", body: "" },
  whatsapp: { enabled: false, to: { assignee: true }, text: "", templateName: "", vars: [] },
});

function Recipients({ to, onChange }: { to: NonNullable<AlertRule["email"]>["to"]; onChange: (t: any) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
      {(["assignee", "creator", "client"] as const).map((k) => (
        <label key={k} className="flex cursor-pointer items-center gap-1 capitalize">
          <input type="checkbox" checked={!!to[k]} onChange={(e) => onChange({ ...to, [k]: e.target.checked })} />
          {k === "client" ? "Project's client" : k}
        </label>
      ))}
      <Input
        value={(to.custom || []).join(", ")}
        onChange={(e) => onChange({ ...to, custom: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })}
        placeholder="other emails / numbers, comma separated"
        className="h-7 min-w-[220px] flex-1 border-2 border-black text-xs"
      />
    </div>
  );
}

function Channel({ icon: Icon, title, color, enabled, onToggle, children }: any) {
  return (
    <div className={cn("overflow-hidden border-2 border-black transition-all", enabled ? "bg-card" : "bg-muted/40")}>
      <button type="button" onClick={() => onToggle(!enabled)} className={cn("flex w-full items-center justify-between px-3 py-2 text-left", enabled && color)}>
        <span className="flex items-center gap-2 text-sm font-black uppercase"><Icon className="h-4 w-4" />{title}</span>
        <Switch checked={enabled} onCheckedChange={onToggle} onClick={(e) => e.stopPropagation()} />
      </button>
      {enabled && <div className="nb-rise space-y-2 border-t-2 border-black p-3">{children}</div>}
    </div>
  );
}

export function AlertRulesEditor({
  value, onChange, taskId,
}: { value: AlertRule[]; onChange: (v: AlertRule[]) => void; taskId?: string }) {
  const [lib, setLib] = useState<{ library: Tpl[]; variables: { key: string; label: string }[] } | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    apiFetch("/api/tasks/library").then((r) => r.json()).then(setLib).catch(() => {});
  }, []);

  const patch = (id: string, p: Partial<AlertRule>) => onChange(value.map((r) => (r.id === id ? { ...r, ...p } : r)));

  function useTemplate(r: AlertRule, t: Tpl) {
    patch(r.id, {
      trigger: t.trigger as any,
      email: { ...r.email!, enabled: true, subject: t.subject, body: t.email },
      whatsapp: { ...r.whatsapp!, enabled: true, text: t.whatsapp, vars: t.waVars },
    });
    setPick(null);
  }

  async function sendNow(ruleId: string) {
    setMsg("Sending...");
    const res = await apiFetch(`/api/tasks/${taskId}/alerts/send`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ruleId }),
    });
    const d = await res.json().catch(() => ({}));
    setMsg(res.ok ? `Sent ${d.sent} message(s). Check the log below.` : d.error || "Failed to send");
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Pick when to alert and who gets it. Email goes from the company mailbox, WhatsApp from the company number.
        WhatsApp free text only reaches people who messaged in the last 24h; add an approved template name for anyone else.
      </p>
      {value.map((r) => (
        <div key={r.id} className="nb-rise space-y-3 border-2 border-black bg-card p-3 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex flex-wrap items-center gap-2">
            <Bell className="h-4 w-4" />
            <Select value={r.trigger} onValueChange={(v) => patch(r.id, { trigger: v as any })}>
              <SelectTrigger className="h-8 w-[210px] border-2 border-black font-bold"><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(TRIGGER_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
            </Select>
            {r.trigger === "due_soon" && (
              <Select value={String(r.offsetMinutes)} onValueChange={(v) => patch(r.id, { offsetMinutes: Number(v) })}>
                <SelectTrigger className="h-8 w-[150px] border-2 border-black font-bold"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[[30, "30 min before"], [60, "1 hour before"], [240, "4 hours before"], [1440, "1 day before"], [2880, "2 days before"]].map(([m, l]) => <SelectItem key={m} value={String(m)}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            {r.trigger === "overdue" && (
              <Select value={r.repeat} onValueChange={(v) => patch(r.id, { repeat: v as any })}>
                <SelectTrigger className="h-8 w-[130px] border-2 border-black font-bold"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="once">Once</SelectItem><SelectItem value="daily">Every day</SelectItem></SelectContent>
              </Select>
            )}
            <div className="ml-auto flex items-center gap-1">
              <Button type="button" size="sm" variant="outline" className="h-8 border-2 border-black font-bold" onClick={() => setPick(pick === r.id ? null : r.id)}>
                <Wand2 className="mr-1 h-3.5 w-3.5" />Templates
              </Button>
              {taskId && (
                <Button type="button" size="sm" variant="outline" className="h-8 border-2 border-black font-bold" onClick={() => sendNow(r.id)}>
                  <Send className="mr-1 h-3.5 w-3.5" />Send now
                </Button>
              )}
              <Switch checked={r.enabled} onCheckedChange={(v) => patch(r.id, { enabled: v })} />
              <button type="button" onClick={() => onChange(value.filter((x) => x.id !== r.id))} className="p-1 hover:bg-red-100" aria-label="Delete alert"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>

          {pick === r.id && lib && (
            <div className="nb-rise grid gap-2 border-2 border-black bg-muted/40 p-2 sm:grid-cols-2">
              {lib.library.map((t) => (
                <button key={t.key} type="button" onClick={() => useTemplate(r, t)} className="border-2 border-black bg-white p-2 text-left text-black transition-transform hover:-translate-y-0.5">
                  <div className="text-sm font-black">{t.emoji} {t.name}</div>
                  <div className="text-[10px] font-bold uppercase text-muted-foreground">{t.category} - {TRIGGER_LABEL[t.trigger]}</div>
                  <div className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{t.whatsapp}</div>
                </button>
              ))}
            </div>
          )}

          <div className="space-y-1">
            <L>Only if (all must match)</L>
            {(r.conditions || []).map((c, i) => {
              const f = CONDITION_FIELDS[c.field] ?? CONDITION_FIELDS.priority;
              const setC = (p: any) => patch(r.id, { conditions: r.conditions!.map((x, j) => (j === i ? { ...x, ...p } : x)) });
              return (
                <div key={i} className="flex flex-wrap items-center gap-1">
                  <Select value={c.field} onValueChange={(v) => setC({ field: v, op: CONDITION_FIELDS[v].ops[0][0], value: CONDITION_FIELDS[v].values?.[0] ?? "" })}>
                    <SelectTrigger className="h-7 w-[150px] border-2 border-black text-xs font-bold"><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(CONDITION_FIELDS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
                  </Select>
                  <Select value={c.op} onValueChange={(v) => setC({ op: v })}>
                    <SelectTrigger className="h-7 w-[100px] border-2 border-black text-xs font-bold"><SelectValue /></SelectTrigger>
                    <SelectContent>{f.ops.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
                  </Select>
                  {f.values ? (
                    <Select value={c.value} onValueChange={(v) => setC({ value: v })}>
                      <SelectTrigger className="h-7 w-[130px] border-2 border-black text-xs font-bold"><SelectValue /></SelectTrigger>
                      <SelectContent>{f.values.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
                    </Select>
                  ) : (
                    <Input value={c.value} onChange={(e) => setC({ value: e.target.value })} className="h-7 w-[130px] border-2 border-black text-xs" />
                  )}
                  <button type="button" onClick={() => patch(r.id, { conditions: r.conditions!.filter((_, j) => j !== i) })} className="p-1 hover:bg-red-100"><X className="h-3.5 w-3.5" /></button>
                </div>
              );
            })}
            <Button type="button" size="sm" variant="ghost" className="h-7 text-xs font-bold"
              onClick={() => patch(r.id, { conditions: [...(r.conditions || []), { field: "priority", op: "is", value: "high" }] })}>
              <Plus className="mr-1 h-3 w-3" />Add condition
            </Button>
          </div>

          <Channel icon={Mail} title="Email" color="bg-[#FFDE00] text-black" enabled={!!r.email?.enabled} onToggle={(v: boolean) => patch(r.id, { email: { ...r.email!, enabled: v } })}>
            <Recipients to={r.email!.to} onChange={(to) => patch(r.id, { email: { ...r.email!, to } })} />
            <Input value={r.email!.subject} onChange={(e) => patch(r.id, { email: { ...r.email!, subject: e.target.value } })} placeholder="Subject" className="border-2 border-black" />
            <Textarea value={r.email!.body} onChange={(e) => patch(r.id, { email: { ...r.email!, body: e.target.value } })} rows={5} placeholder="Message - use {{task_title}}, {{due_date}}..." className="border-2 border-black" />
          </Channel>

          <Channel icon={MessageCircle} title="WhatsApp" color="bg-[#25D366] text-black" enabled={!!r.whatsapp?.enabled} onToggle={(v: boolean) => patch(r.id, { whatsapp: { ...r.whatsapp!, enabled: v } })}>
            <Recipients to={r.whatsapp!.to} onChange={(to) => patch(r.id, { whatsapp: { ...r.whatsapp!, to } })} />
            <Textarea value={r.whatsapp!.text} onChange={(e) => patch(r.id, { whatsapp: { ...r.whatsapp!, text: e.target.value } })} rows={4} placeholder="Message - use {{task_title}}, {{due_date}}..." className="border-2 border-black" />
            <Input value={r.whatsapp!.templateName || ""} onChange={(e) => patch(r.id, { whatsapp: { ...r.whatsapp!, templateName: e.target.value.trim() } })} placeholder="Approved template name (optional, sends outside the 24h window)" className="border-2 border-black text-xs" />
            {!!r.whatsapp!.templateName && <p className="text-[11px] text-muted-foreground">Template variables sent in order: {(r.whatsapp!.vars || []).join(", ") || "none"}</p>}
          </Channel>

          {lib && (
            <p className="text-[10px] text-muted-foreground">Variables: {lib.variables.map((v) => `{{${v.key}}}`).join("  ")}</p>
          )}
        </div>
      ))}
      <Button type="button" variant="outline" className="w-full border-2 border-dashed border-black font-bold" onClick={() => onChange([...value, blankRule()])}>
        <Plus className="mr-1 h-4 w-4" />Add alert
      </Button>
      {msg && <p className="text-xs font-bold">{msg}</p>}
    </div>
  );
}
