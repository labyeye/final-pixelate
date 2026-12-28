"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { ListSkeleton } from "@/components/ui/skeletons";
import { useEffect, useMemo, useState } from "react";
import { Loader2, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { optimisticRemove } from "@/lib/optimistic";
import { useToast } from "@/hooks/use-toast";
import { BRAND_LOGO_CATEGORIES } from "@/lib/brand-logo-categories";
import { LogoCropper } from "@/components/logo-cropper";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RowAction } from "@/components/ui/row-action";
import { askConfirm } from "@/lib/action-flow";

type Logo = {
  _id: string;
  name: string;
  image: string;
  categories: string[];
  active: boolean;
  order: number;
};

const DEFAULT_LOGOS = [
  ["Ok Motors", 1],
  ["Abeer Motion Picture", 2],
  ["Flaunt By Nishi", 3],
  ["Skylyf Machinery", 4],
  ["Thryv", 5],
  ["Alfa Motor World", 6],
  ["Bike Builders", 7],
  ["Surat Glass Beads", 8],
] as const;

const groups = Array.from(new Set(BRAND_LOGO_CATEGORIES.map((c) => c.group)));

/** Same markup/animation as the website strip, so the preview matches the live site. */
function StripPreview({ logos }: { logos: Logo[] }) {
  if (!logos.length)
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        No logos for this category yet. The website will fall back to the General logos.
      </p>
    );
  const loop = [...logos, ...logos];
  return (
    <div className="overflow-hidden rounded-lg border bg-white py-4">
      <style>{`@keyframes pnPrev{from{transform:translateX(0)}to{transform:translateX(-50%)}}`}</style>
      <div
        style={{
          display: "flex",
          width: "max-content",
          animation: `pnPrev ${Math.max(12, logos.length * 4)}s linear infinite`,
        }}
      >
        {loop.map((l, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={l.image}
            alt={l.name}
            style={{ height: 64, width: "auto", margin: "0 28px", objectFit: "contain" }}
          />
        ))}
      </div>
    </div>
  );
}

export default function BrandLogosPage() {
  const { toast } = useToast();
  const [logos, setLogos] = useState<Logo[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewCat, setPreviewCat] = useState("general");

  // dialog state
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Logo | null>(null);
  const [name, setName] = useState("");
  const [cats, setCats] = useState<string[]>(["general"]);
  const [rawSrc, setRawSrc] = useState<string | null>(null);
  const [cropped, setCropped] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/brand-logos?all=1");
      const data = await res.json();
      setLogos(Array.isArray(data) ? data : []);
    } catch {
      toast({ title: "Error", description: "Failed to load logos", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const previewLogos = useMemo(() => {
    const active = logos.filter((l) => l.active !== false);
    const own = active.filter((l) => l.categories?.includes(previewCat));
    return own.length ? own : active.filter((l) => l.categories?.includes("general"));
  }, [logos, previewCat]);

  const openAdd = () => {
    setEditing(null);
    setName("");
    setCats(["general"]);
    setRawSrc(null);
    setCropped(null);
    setOpen(true);
  };

  const openEdit = (l: Logo) => {
    setEditing(l);
    setName(l.name);
    setCats(l.categories || []);
    setRawSrc(null);
    setCropped(l.image);
    setOpen(true);
  };

  const onFile = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Please choose an image", variant: "destructive" });
      return;
    }
    if (!name) setName(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
    const reader = new FileReader();
    reader.onload = () => {
      setRawSrc(String(reader.result));
      setCropped(null);
    };
    reader.readAsDataURL(file);
  };

  const toggleCat = (v: string) =>
    setCats((c) => (c.includes(v) ? c.filter((x) => x !== v) : [...c, v]));

  const save = async () => {
    if (!name.trim()) return toast({ title: "Enter the company name", variant: "destructive" });
    if (!cropped) return toast({ title: "Add a logo image", variant: "destructive" });
    if (!cats.length) return toast({ title: "Pick at least one category", variant: "destructive" });
    setSaving(true);
    try {
      const body = JSON.stringify({ name, image: cropped, categories: cats });
      const res = await apiFetch(editing ? `/api/brand-logos/${editing._id}` : "/api/brand-logos", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      toast({ title: editing ? "Logo updated" : "Logo added" });
      setOpen(false);
      await load();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const patch = async (l: Logo, p: Partial<Logo>) => {
    setLogos((all) => all.map((x) => (x._id === l._id ? { ...x, ...p } : x)));
    const res = await apiFetch(`/api/brand-logos/${l._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    });
    if (!res.ok) {
      toast({ title: "Failed to update", variant: "destructive" });
      load();
    }
  };

  const remove = async (l: Logo) => {
    if (!(await askConfirm(`Delete "${l.name}" from the logo strip?`))) return;
    try {
      await optimisticRemove(setLogos, (x) => x._id === l._id, () =>
        apiFetch(`/api/brand-logos/${l._id}`, { method: "DELETE" }),
      );
      toast({ title: "Logo deleted" });
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
  };

  const importDefaults = async () => {
    setSaving(true);
    try {
      for (const [n, i] of DEFAULT_LOGOS) {
        const res = await apiFetch("/api/brand-logos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: n,
            image: `https://pixelatenest.com/assets/images/brands/${i}.webp`,
            categories: BRAND_LOGO_CATEGORIES.map((c) => c.value),
          }),
        });
        if (!res.ok) {
          toast({ title: "Import stopped", description: `"${n}" could not be added.`, variant: "destructive" });
          return load();
        }
      }
      toast({ title: "Imported the 8 current website logos into every category" });
      await load();
    } finally {
      setSaving(false);
    }
  };

  const catLabel = (v: string) => BRAND_LOGO_CATEGORIES.find((c) => c.value === v)?.label || v;

  return (
    <div className="container space-y-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Client Logo Strip</h1>
          <p className="text-sm text-muted-foreground">
            Choose which client logos appear on which website pages. Pages without their own
            logos show the General ones.
          </p>
        </div>
        <div className="flex gap-2">
          {!loading && logos.length === 0 && (
            <Button variant="outline" onClick={importDefaults} disabled={saving}>
              Import current website logos
            </Button>
          )}
          <Button onClick={openAdd}>
            <Plus className="mr-2 h-4 w-4" /> Add logo
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Preview</CardTitle>
          <CardDescription>This is how the moving strip looks on a page of this category.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <select
            className="w-full max-w-sm rounded-md border bg-background px-3 py-2 text-sm"
            value={previewCat}
            onChange={(e) => setPreviewCat(e.target.value)}
          >
            {groups.map((g) => (
              <optgroup key={g} label={g}>
                {BRAND_LOGO_CATEGORIES.filter((c) => c.group === g).map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {loading ? <Skeleton className="h-20 w-full" /> : <StripPreview logos={previewLogos} />}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All logos ({logos.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <ListSkeleton />
          ) : logos.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No logos yet. Add one, or import the current website logos.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {logos.map((l) => (
                <div key={l._id} className={`rounded-lg border p-3 ${l.active === false ? "opacity-60" : ""}`}>
                  <div className="flex h-24 items-center justify-center rounded bg-muted/40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img loading="lazy" decoding="async" src={l.image} alt={l.name} className="max-h-20 max-w-full object-contain" />
                  </div>
                  <div className="mt-2 font-medium">{l.name}</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {(l.categories || []).slice(0, 4).map((c) => (
                      <Badge key={c} variant="secondary" className="text-[10px]">
                        {catLabel(c).split(" (")[0]}
                      </Badge>
                    ))}
                    {(l.categories || []).length > 4 && (
                      <Badge variant="outline" className="text-[10px]">
                        +{l.categories.length - 4}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs">
                      <Switch
                        checked={l.active !== false}
                        onCheckedChange={(v) => patch(l, { active: v })}
                      />
                      Visible
                    </label>
                    <div className="flex gap-2">
                      <RowAction icon={Pencil} label="Edit" onClick={() => openEdit(l)} />
                      <RowAction icon={Trash2} label="Delete" tone="danger" onClick={() => remove(l)} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit logo" : "Add logo"}</DialogTitle>
            <DialogDescription>
              Upload the logo, crop it, then choose the pages it should appear on.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <div className="space-y-2">
              <Label>Company name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Alfa Motor World" />
            </div>

            <div className="space-y-2">
              <Label>Logo image</Label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed py-4 text-sm hover:bg-muted/40">
                <Upload className="h-4 w-4" />
                {rawSrc || cropped ? "Choose a different image" : "Choose image (PNG, JPG, WebP, SVG)"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
              </label>
              {rawSrc && <LogoCropper src={rawSrc} onCrop={setCropped} />}
              {!rawSrc && cropped && editing && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setRawSrc(cropped)}
                >
                  Re-crop current image
                </Button>
              )}
            </div>

            {cropped && (
              <div className="space-y-2">
                <Label>Result in the strip</Label>
                <div className="flex items-center justify-center rounded-lg border bg-white py-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cropped} alt="Preview" style={{ height: 64, width: "auto", objectFit: "contain" }} />
                </div>
              </div>
            )}

            <div className="space-y-3">
              <Label>Show on these pages</Label>
              {groups.map((g) => (
                <div key={g}>
                  <div className="mb-1 text-xs font-semibold uppercase text-muted-foreground">{g}</div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {BRAND_LOGO_CATEGORIES.filter((c) => c.group === g).map((c) => (
                      <label key={c.value} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={cats.includes(c.value)}
                          onCheckedChange={() => toggleCat(c.value)}
                        />
                        {c.label}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
