"use client";
import { useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { askConfirm, resultSeen, showResult } from "@/lib/action-flow";

/** Testing round: staff send the test link, the client approves it or asks for changes. */
export function ProjectReview({ project, client = false }: { project: any; client?: boolean }) {
  const [url, setUrl] = useState<string>(project.testUrl || "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const waiting = project.testStatus === "WAITING";
  const revisions: any[] = project.revisions || [];
  if (client && !project.testStatus) return null;

  async function send(body: any) {
    setBusy(true);
    const res = await apiFetch(`/api/projects/${project._id ?? project.id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return toast({ title: "Failed", description: data.error, variant: "destructive" });
    if (!client && !data.notified) showResult(true, "Saved", "But the WhatsApp message did not go (no number, or client has not messaged in 24h). Send them the link yourself.");
    await resultSeen();
    window.location.reload();
  }

  return (
    <div className="border-2 border-black p-4 space-y-3 text-sm bg-white">
      <p className="font-black">Testing</p>
      {project.testStatus === "APPROVED" && <p className="font-bold text-green-700">Approved by client</p>}
      {project.testStatus === "CHANGES" && <p className="font-bold text-amber-700">Changes requested</p>}
      {waiting && <p className="font-bold">{client ? "Please check the test link below" : "Waiting for the client"}</p>}
      {project.testUrl && <a className="underline break-all" href={project.testUrl} target="_blank" rel="noopener noreferrer">{project.testUrl}</a>}
      {!client && (
        <div className="flex gap-2">
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://test link" />
          <Button disabled={busy || !url} onClick={() => send({ action: "send", testUrl: url })}>Send for testing</Button>
        </div>
      )}
      {client && waiting && (
        <div className="space-y-2">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="What needs to change?" />
          <div className="flex gap-2">
            <Button disabled={busy} onClick={async () => (await askConfirm("Approve this project as complete?")) && send({ action: "approve" })}>Approve</Button>
            <Button variant="outline" disabled={busy || !note.trim()} onClick={() => send({ action: "changes", note })}>Request changes</Button>
          </div>
        </div>
      )}
      {revisions.map((r, i) => (
        <p key={i} className="border-l-4 border-amber-400 pl-2 whitespace-pre-wrap"><b>Revision {i + 1}:</b> {r.note}</p>
      ))}
    </div>
  );
}
