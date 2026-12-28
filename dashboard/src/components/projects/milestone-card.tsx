"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { askConfirm } from "@/lib/action-flow";

const LABEL: Record<string, string> = {
  planned: "Not started",
  "in-progress": "In progress",
  submitted: "Submitted",
  approved: "Approved",
  revision: "Changes asked",
};

export const isLate = (m: any) =>
  m.status !== "approved" && !!m.dueDate && new Date(`${String(m.dueDate).slice(0, 10)}T23:59:59`) < new Date();

export async function call(url: string, method: string, body?: object) {
  const res = await apiFetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) toast({ title: "Not saved", description: data.error, variant: "destructive" });
  return res.ok;
}

/** One milestone with the buttons the signed-in person is allowed to use. */
export function MilestoneCard({
  m,
  canWork,
  canManage,
  team,
  onChange,
}: {
  m: any;
  canWork: boolean;
  canManage: boolean;
  team?: any[];
  onChange: () => void;
}) {
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const url = `/api/milestones/${m._id}/work`;

  const act = async (body: object) => {
    setBusy(true);
    if (await call(url, "PATCH", body)) {
      setNote("");
      setLink("");
      onChange();
    }
    setBusy(false);
  };
  const open = m.status !== "approved";

  return (
    <div className="border-2 border-black bg-white p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-black">
          {m.title} <span className="text-muted-foreground font-semibold">· {m.weight}%</span>
          {m.projectTitle && <span className="text-muted-foreground font-semibold"> · {m.projectTitle}</span>}
        </p>
        <div className="flex gap-1">
          {isLate(m) && <Badge variant="destructive">Late</Badge>}
          <Badge variant="secondary">{LABEL[m.status] || m.status}</Badge>
        </div>
      </div>

      {canManage ? (
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="h-9 rounded-md border bg-background px-2"
            value={m.ownerId || ""}
            onChange={(e) => {
              const t = team?.find((x) => String(x._id ?? x.id) === e.target.value);
              act({ action: "edit", ownerId: e.target.value, ownerName: t?.name || "" });
            }}
          >
            <option value="">No owner</option>
            {team?.map((t) => (
              <option key={String(t._id ?? t.id)} value={String(t._id ?? t.id)}>{t.name}</option>
            ))}
          </select>
          <label className="flex items-center gap-1">
            Due
            <Input type="date" className="h-9 w-40" value={String(m.dueDate || "").slice(0, 10)} onChange={(e) => act({ action: "edit", dueDate: e.target.value })} />
          </label>
          <label className="flex items-center gap-1">
            Weight
            <Input
              type="number" min={1} max={100} className="h-9 w-20" defaultValue={m.weight} key={m.weight}
              onBlur={(e) => Number(e.target.value) !== m.weight && act({ action: "edit", weight: Number(e.target.value) })}
            />
          </label>
          <Button
            size="sm" variant="ghost" className="text-destructive" disabled={busy}
            onClick={async () => (await askConfirm(`Delete "${m.title}"?`)) && (await call(url, "DELETE")) && onChange()}
          >
            Delete
          </Button>
        </div>
      ) : (
        <p className="text-muted-foreground">Due {m.dueDate ? new Date(m.dueDate).toLocaleDateString("en-IN") : "not set"}</p>
      )}

      {m.link && <a className="underline break-all block" href={m.link} target="_blank" rel="noopener noreferrer">{m.link}</a>}
      {(m.updates || []).slice(-3).map((u: any, i: number) => (
        <p key={i} className="border-l-4 border-blue-300 pl-2 whitespace-pre-wrap">
          {u.note} <span className="text-muted-foreground">· {u.byName} · {new Date(u.at).toLocaleDateString("en-IN")}</span>
        </p>
      ))}

      {open && (canWork || canManage) && (
        <div className="space-y-2">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Write an update or what to change" />
          <div className="flex flex-wrap gap-2">
            {canWork && (m.status === "planned" || m.status === "revision") && (
              <Button size="sm" disabled={busy} onClick={() => act({ action: "start", note })}>Start</Button>
            )}
            {canWork && (
              <Button size="sm" variant="outline" disabled={busy || !note.trim()} onClick={() => act({ action: "note", note })}>Add update</Button>
            )}
            {canWork && m.status !== "submitted" && (
              <>
                <Input className="h-9 w-56" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://work link" />
                <Button size="sm" disabled={busy} onClick={() => act({ action: "submit", note, link })}>Submit</Button>
              </>
            )}
            {canManage && m.status === "submitted" && (
              <>
                <Button size="sm" disabled={busy} onClick={() => act({ action: "approve", note })}>Approve</Button>
                <Button size="sm" variant="outline" disabled={busy || !note.trim()} onClick={() => act({ action: "reject", note })}>Send back</Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
