"use client";

import { TableRowsSkeleton } from "@/components/ui/skeletons";
import { useEffect, useState } from "react";
import { Download, FileSignature, Loader2, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch } from "@/lib/api-fetch";
import { useToast } from "@/hooks/use-toast";
import { trackDownload } from "@/lib/action-flow";
import { ROLES, fmtDMY } from "@/lib/agreement-templates";
import { RowAction } from "@/components/ui/row-action";

const today = () => new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd, local day

const emptyForm = () => ({
  name: "",
  role: "",
  date: today(),
  startDate: "",
  endDate: "",
  compensation: "",
  paymentTerms: "",
  deliverables: "",
  responsibilities: "",
});

export default function AgreementsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [ready, setReady] = useState(false); // first load finished
  const [form, setForm] = useState(emptyForm());
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [customRole, setCustomRole] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const load = async () => {
    const res = await apiFetch("/api/agreements");
    if (res.ok) setItems(await res.json());
  };
  useEffect(() => {
    load().finally(() => setReady(true));
  }, []);

  const download = async (a: any) => {
    const res = await apiFetch(`/api/agreements/${a._id}/pdf`);
    if (!res.ok) throw new Error("PDF generation failed");
    const url = URL.createObjectURL(await res.blob());
    const el = document.createElement("a");
    el.href = url;
    el.download = `${a.agreementNo.replace(/\//g, "-")}.pdf`;
    el.click();
    URL.revokeObjectURL(url);
  };

  const startEdit = (a: any) => {
    const f: any = emptyForm();
    for (const k of Object.keys(f)) f[k] = a[k] ?? "";
    setForm(f);
    setCustomRole(!ROLES.includes(a.role));
    setEditing(a);
    setOpen(true);
  };

  const startNew = () => {
    // a half-filled new agreement is kept if the form was closed by mistake
    if (editing) {
      setEditing(null);
      setForm(emptyForm());
      setCustomRole(false);
    }
    setOpen(true);
  };

  const create = async () => {
    if (!form.name.trim() || !form.role.trim()) {
      toast({ title: "Name and role are required", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch(editing ? `/api/agreements/${editing._id}` : "/api/agreements", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      toast({ title: `${editing ? "Updated" : "Created"} ${data.agreementNo}` });
      setOpen(false);
      await trackDownload(() => download(data));
      setEditing(null);
      setForm(emptyForm());
      setCustomRole(false);
      load();
    } catch (e: any) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileSignature className="h-6 w-6" />
          <h1 className="text-2xl font-bold">Agreements</h1>
        </div>
        <Button onClick={startNew}><Plus className="mr-2 h-4 w-4" /> New Agreement</Button>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Agreement No.</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((a) => (
              <TableRow key={a._id}>
                <TableCell className="font-mono">{a.agreementNo}</TableCell>
                <TableCell>{a.name}</TableCell>
                <TableCell>{a.role}</TableCell>
                <TableCell>{fmtDMY(a.date)}</TableCell>
                <TableCell className="space-x-2 text-right">
                  <RowAction icon={Pencil} label="Edit" onClick={() => startEdit(a)} />
                  <RowAction icon={Download} label="Download PDF" onClick={() => trackDownload(() => download(a))} />
                </TableCell>
              </TableRow>
            ))}
            {!ready && <TableRowsSkeleton cols={5} />}
            {ready && !items.length && (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  No agreements yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={(v) => !busy && setOpen(v)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.agreementNo}` : "New Agreement"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Recipient name</Label>
              <Input placeholder="Enter recipient name" value={form.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              {customRole ? (
                <div className="flex gap-2">
                  <Input autoFocus value={form.role} onChange={(e) => set("role", e.target.value)} placeholder="Type role" />
                  <Button type="button" variant="outline" onClick={() => { setCustomRole(false); set("role", ""); }}>
                    List
                  </Button>
                </div>
              ) : (
                <Select
                  value={form.role}
                  onValueChange={(v) => {
                    if (v === "__other") { setCustomRole(true); set("role", ""); }
                    else set("role", v);
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    <SelectItem value="__other">Other…</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Agreement date</Label>
              <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Start date</Label>
              <Input type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>End date</Label>
              <Input type="date" value={form.endDate} onChange={(e) => set("endDate", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Compensation (₹)</Label>
              <Input placeholder="Enter compensation" type="number" value={form.compensation} onChange={(e) => set("compensation", e.target.value)} />
            </div>
            <div className="space-y-1.5 md:col-span-3">
              <Label>Payment terms</Label>
              <Input placeholder="0" value={form.paymentTerms} onChange={(e) => set("paymentTerms", e.target.value)} />
            </div>
            <div className="space-y-1.5 md:col-span-3">
              <Label>Work deliverables (one bullet per line)</Label>
              <Textarea placeholder="Enter work deliverables" rows={4} value={form.deliverables} onChange={(e) => set("deliverables", e.target.value)} />
            </div>
            <div className="space-y-1.5 md:col-span-3">
              <Label>Responsibilities / terms (one bullet per line)</Label>
              <Textarea placeholder="Enter responsibilities / terms" rows={6} value={form.responsibilities} onChange={(e) => set("responsibilities", e.target.value)} />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:space-x-0">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
            <Button onClick={create} disabled={busy}>
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : editing ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
              {editing ? "Save changes + PDF" : "Generate Work + NDA PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
