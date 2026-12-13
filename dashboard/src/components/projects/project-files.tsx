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

  const load = useCallback(() => {
    apiFetch(`/api/deliverables?projectId=${projectId}`).then((r) => (r.ok ? r.json() : [])).then(setFiles).catch(() => {});
  }, [projectId]);
  useEffect(load, [load]);

  async function add() {
    const res = await apiFetch("/api/deliverables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId, title, fileUrl: url, status: "client-review" }),
    });
    if (!res.ok) return toast({ title: "Could not add", variant: "destructive" });
    setTitle(""); setUrl(""); load();
  }

  return (
    <div className="border-2 border-black p-4 space-y-2 text-sm bg-white">
      <p className="font-black">{client ? "Your files" : "Files shared with client"}</p>
      {!files.length && <p className="text-muted-foreground">Nothing shared yet.</p>}
      {files.map((f) => (
        <p key={f._id}>
          {/^https?:\/\//i.test(f.fileUrl) ? <a className="underline" href={f.fileUrl} target="_blank" rel="noopener noreferrer">{f.title}</a> : f.title}
        </p>
      ))}
      {!client && (
        <div className="flex flex-wrap gap-2">
          <Input className="w-48" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name" />
          <Input className="flex-1" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://drive or file link" />
          <Button disabled={!title.trim() || !/^https?:\/\//i.test(url)} onClick={add}>Share</Button>
        </div>
      )}
    </div>
  );
}
