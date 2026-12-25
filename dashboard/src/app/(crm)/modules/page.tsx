"use client";

import { TableRowsSkeleton } from "@/components/ui/skeletons";
import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { optimisticRemove } from "@/lib/optimistic";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Module = { _id: string; name: string; description?: string };

export default function ModulesPage() {
  const [modules, setModules] = useState<Module[]>([]);
  const [ready, setReady] = useState(false); // first load finished
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () =>
    apiFetch("/api/modules")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setModules)
      .catch(() => toast({ title: "Could not load modules", variant: "destructive" }));
  useEffect(() => {
    load().finally(() => setReady(true));
  }, []);

  const reset = () => {
    setEditId(null);
    setName("");
    setDescription("");
  };

  async function send(url: string, method: string, body?: object) {
    setSaving(true);
    try {
      const res = await apiFetch(url, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
      if (!res.ok) throw new Error();
      reset();
      await load();
    } catch {
      toast({ title: "Could not save", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function remove(m: Module) {
    try {
      await optimisticRemove(setModules, (x) => x._id === m._id, () => apiFetch(`/api/modules/${m._id}`, { method: "DELETE" }));
      if (editId === m._id) reset();
    } catch {
      toast({ title: "Could not delete", variant: "destructive" });
    }
  }

  return (
    <div className="space-y-6 font-headline">
      <header>
        <h1 className="text-5xl font-black tracking-tighter">MODULES</h1>
        <p className="text-muted-foreground text-lg">Modules and features you can pick while making a quotation.</p>
      </header>

      <form
        className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end border-2 border-black bg-white p-4"
        onSubmit={(e) => {
          e.preventDefault();
          send(editId ? `/api/modules/${editId}` : "/api/modules", editId ? "PUT" : "POST", { name, description });
        }}
      >
        <div className="md:col-span-3 space-y-2">
          <Label htmlFor="module-name" required>Module Name</Label>
          <Input id="module-name" required placeholder="e.g. Blog Module" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="md:col-span-6 space-y-2">
          <Label htmlFor="module-description">Description</Label>
          <Input id="module-description" placeholder="What this module includes" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="md:col-span-3 flex gap-2">
          <Button type="submit" disabled={saving} className="flex-1">{editId ? "Save Module" : "Add Module"}</Button>
          {editId && <Button type="button" variant="outline" onClick={reset}>Cancel</Button>}
        </div>
      </form>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Module</TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="w-28">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {!ready && <TableRowsSkeleton cols={3} />}
          {ready && modules.length === 0 && (
            <TableRow>
              <TableCell colSpan={3} className="text-center text-muted-foreground">No modules yet.</TableCell>
            </TableRow>
          )}
          {modules.map((m) => (
            <TableRow key={m._id}>
              <TableCell className="font-bold">{m.name}</TableCell>
              <TableCell>{m.description || "—"}</TableCell>
              <TableCell>
                <div className="flex gap-1">
                  <button type="button" title="Edit" className="p-1.5 border-2 border-transparent hover:border-black" onClick={() => { setEditId(m._id); setName(m.name); setDescription(m.description || ""); }}>
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" title="Delete" className="p-1.5 border-2 border-transparent hover:border-black" onClick={() => confirm(`Delete "${m.name}"?`) && remove(m)}>
                    <Trash2 className="w-3.5 h-3.5 text-red-600" />
                  </button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
