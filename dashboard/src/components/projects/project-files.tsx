"use client";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";

/** Deliverable links: staff share them, the client opens them. */
export function ProjectFiles({ projectId, client = false }: { projectId: string; client?: boolean }) {
  const [files, setFiles] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [isFinal, setIsFinal] = useState(false);

  const load = useCallback(() => {
    apiFetch(`/api/deliverables?projectId=${projectId}`).then((r) => (r.ok ? r.json() : [])).then(setFiles).catch(() => {});
  }, [projectId]);
  useEffect(load, [load]);

  async function add() {
    const res = await apiFetch("/api/deliverables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId, title, fileUrl: url, status: "client-review", kind: isFinal ? "final" : "proof" }),
    });
    if (!res.ok) return toast({ title: "Could not add", variant: "destructive" });
    setTitle(""); setUrl(""); setIsFinal(false); load();
  }

  return (
    <div className="border-2 border-black p-4 space-y-2 text-sm bg-white">
      <p className="font-black">{client ? "Your files" : "Files shared with client"}</p>
      {!files.length && <p className="text-muted-foreground">Nothing shared yet.</p>}
      {files.map((f) => (
        <p key={f._id}>
          {/^https?:\/\//i.test(f.fileUrl) ? <a className="underline" href={f.fileUrl} target="_blank" rel="noopener noreferrer">{f.title}</a> : f.title}
          {f.locked && <span className="text-amber-700"> · opens after full payment</span>}
          {!client && f.kind === "final" && <span className="text-muted-foreground"> · final (locked until paid)</span>}
        </p>
      ))}
      {!client && (
        <div className="flex flex-wrap gap-2">
          <Input className="w-48" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name" />
          <Input className="flex-1" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://drive or file link" />
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={isFinal} onChange={(e) => setIsFinal(e.target.checked)} />
            Final file
          </label>
          <Button disabled={!title.trim() || !/^https?:\/\//i.test(url)} onClick={add}>Share</Button>
        </div>
      )}
    </div>
  );
}
