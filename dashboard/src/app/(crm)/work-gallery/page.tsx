"use client";

import { optimisticRemove } from "@/lib/optimistic";
import { TableRowsSkeleton, CardListSkeleton } from "@/components/ui/skeletons";
import { apiFetch } from "@/lib/api-fetch";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { SuccessModal } from "@/components/ui/success-modal";
import { LocationPicker } from "@/components/work-gallery/location-picker";
import { formatDate } from "@/lib/format-date";

const formSchema = z.object({
  title: z.string().min(1),
  link: z.string().url().or(z.string().min(0)),
  tech: z.string().optional(),
  description: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
  showOn: z.enum([
    "web-development",
    "software-development",
    "app-development",
    "video-editing",
    "digital-marketing",
    "photography",
    "none",
  ]),
  brand: z.string().optional(),
  location_state: z.string().optional(),
  location_city: z.string().optional(),
  thumbnailBase64: z.string().optional(),
  note: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function WorkGalleryPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [items, setItems] = useState<any[]>([]);
  const [ready, setReady] = useState(false); // first load finished
  const [editingId, setEditingId] = useState<string | null>(null);
  const [openModal, setOpenModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 2000);
  };
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      link: "",
      tech: "",
      description: "",
      rating: 0,
      showOn: "none",
      brand: "",
      location_state: "",
      location_city: "",
    },
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await apiFetch("/api/work-gallery?full=1");
        if (!res.ok) throw new Error("Failed to fetch");
        const json = await res.json();
        if (mounted) setItems(json || []);
      } catch (e) {
        console.error("Failed to load gallery", e);
      } finally {
        if (mounted) setReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const onFile = async (f: File | null) => {
    if (!f) return null;
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(f);
    });
  };

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = { ...values } as any;

      Object.keys(payload).forEach((k) => {
        if (payload[k] === "undefined") payload[k] = "";
      });

      console.debug("work-gallery: submitting payload", payload);
      if (editingId) {
        const res = await apiFetch(`/api/work-gallery/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Failed to update");
        const updated = await res.json();
        setItems((prev) =>
          prev.map((i) =>
            String(i._id ?? i.id) === String(editingId) ? updated : i,
          ),
        );
        setEditingId(null);
        form.reset();
        showSuccess("Gallery item updated!");
        toast({
          title: "Data updated",
          description: "Gallery item updated successfully.",
        });
        setOpenModal(false);
      } else {
        const res = await apiFetch("/api/work-gallery", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Failed to save");
        const created = await res.json();
        setItems((prev) => [...prev, created]);
        form.reset();
        showSuccess("Gallery item added!");
        toast({ title: "Saved", description: "Gallery item added." });
        setOpenModal(false);
      }
    } catch (e) {
      console.error("Failed to save gallery item", e);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    if (!f) return;
    const data = await onFile(f);
    form.setValue("thumbnailBase64", data || "");
  };

  const deleteItem = async (id: string) => {
    try {
      if (!window.confirm("Delete this gallery item?")) return;
      const token =
        typeof window !== "undefined" ? localStorage.getItem("auth_token") : "";
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;
      await optimisticRemove(setItems, (x) => String(x._id ?? x.id) === String(id), () =>
        apiFetch(`/api/work-gallery/${id}`, { method: "DELETE", headers }),
      );
      toast({
        title: "Deleted",
        description: "Gallery item removed successfully.",
      });
    } catch (e) {
      console.error("Failed to delete", e);
      toast({
        title: "Error",
        description: e instanceof Error ? e.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const startEdit = (it: any) => {
    setEditingId(String(it._id ?? it.id));

    form.reset({
      title: it.title || "",
      link: it.link || "",
      tech: it.tech || "",
      description: it.description ?? it.note ?? "",
      rating: Number(it.rating ?? 0),
      showOn: it.showOn || "none",
      brand: it.brand || "",
      location_state: it.location_state || "",
      location_city: it.location_city || "",
      thumbnailBase64: it.thumbnailBase64 || "",
      note: it.note || "",
    });
    setOpenModal(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    form.reset();
  };

  return (
    <>
      {successMessage && <SuccessModal message={successMessage} />}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Gallery Items</h2>
        <div>
          <Button
            onClick={() => {
              setEditingId(null);
              form.reset();
              setOpenModal(true);
            }}
          >
            Add Gallery Item
          </Button>
        </div>
      </div>

      <Dialog open={openModal} onOpenChange={setOpenModal}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Gallery Item" : "Add Gallery Item"}
            </DialogTitle>
            <DialogDescription>
              Thumbnail, title, link, tech tags and rating
            </DialogDescription>
          </DialogHeader>
          <CardContent>
            <form
              onSubmit={form.handleSubmit((v) => onSubmit(v))}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium">Title</label>
                  <Input placeholder="Enter title" {...form.register("title")} />
                </div>
                <div>
                  <label className="block text-sm font-medium">
                    Project Link (optional)
                  </label>
                  <Input placeholder="https://" {...form.register("link")} />
                </div>
                <div>
                  <label className="block text-sm font-medium">
                    Tech / Tags (comma separated)
                  </label>
                  <Input placeholder="Enter tech / tags" {...form.register("tech")} />
                </div>
                <div>
                  <label className="block text-sm font-medium">
                    Rating (0-5)
                  </label>
                  <Input placeholder="Enter rating"
                    type="number"
                    min={0}
                    max={5}
                    {...form.register("rating", { valueAsNumber: true })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium">Show on</label>
                <select
                  {...form.register("showOn")}
                  className="w-full border rounded px-2 py-1"
                >
                  <option value="none">Do not display</option>
                  <option value="web-development">Web Development</option>
                  <option value="software-development">
                    Software Development
                  </option>
                  <option value="app-development">App Development</option>
                  <option value="video-editing">Video Editing</option>
                  <option value="digital-marketing">Digital Marketing</option>
                  <option value="photography">Photography</option>
                </select>
              </div>

              <LocationPicker
                state={form.watch("location_state") || ""}
                city={form.watch("location_city") || ""}
                onChange={(s, c) => {
                  form.setValue("location_state", s);
                  form.setValue("location_city", c);
                }}
              />
              {form.watch("showOn") === "software-development" && (
                <div>
                  <label className="block text-sm font-medium">
                    Brand (optional)
                  </label>
                  <Input
                    {...form.register("brand")}
                    placeholder="Brand name (e.g. Acme Inc)"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Displayed on Software Development portfolio cards only.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium">Thumbnail</label>
                {form.watch("thumbnailBase64") && (
                  <div className="mb-2">
                    <p className="text-xs text-muted-foreground mb-1">
                      Current image:
                    </p>
                    <img loading="lazy" decoding="async"
                      src={form.watch("thumbnailBase64")}
                      alt="Current thumbnail"
                      style={{
                        width: 120,
                        height: 90,
                        objectFit: "cover",
                        borderRadius: 4,
                        border: "1px solid #e5e7eb",
                      }}
                    />
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                />
                {form.watch("thumbnailBase64") && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Naya image select karo to replace karein, warna purana hi
                    rahega.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium">Note</label>
                <Textarea placeholder="Enter note" {...form.register("note")} />
              </div>

              <div>
                <label className="block text-sm font-medium">Description</label>
                <Textarea placeholder="Enter description" {...form.register("description")} />
              </div>

              <DialogFooter>
                <Button type="submit">{editingId ? "Update" : "Save"}</Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setOpenModal(false);
                    form.reset();
                  }}
                >
                  {editingId ? "Cancel" : "Reset"}
                </Button>
              </DialogFooter>
            </form>
          </CardContent>
        </DialogContent>
      </Dialog>

      <div className="hidden md:block border-2 border-black">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Preview</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Tech</TableHead>
              <TableHead className="text-right">Rating</TableHead>
              <TableHead>Show On</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Added On</TableHead>
              <TableHead>Added By</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!ready && <TableRowsSkeleton cols={10} />}
            {items.map((it) => (
              <TableRow key={it._id ?? it.id}>
                <TableCell>{it.thumbnailBase64 ? <img loading="lazy" decoding="async" src={it.thumbnailBase64} alt={it.title} style={{ width: 80, height: 60, objectFit: "cover" }} /> : <div className="w-20 h-12 bg-gray-100 flex items-center justify-center">No image</div>}</TableCell>
                <TableCell className="font-bold">{it.title}</TableCell>
                <TableCell>{it.brand || "-"}</TableCell>
                <TableCell>{it.tech}</TableCell>
                <TableCell className="text-right">{it.rating ?? "-"}</TableCell>
                <TableCell>{it.showOn ?? "none"}</TableCell>
                <TableCell>{it.location_city && it.location_state ? `${it.location_city}, ${it.location_state}` : "-"}</TableCell>
                <TableCell>{formatDate(it.createdAt)}</TableCell>
                <TableCell>{it.createdByName || "-"}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => window.open(it.link || "#", "_blank")}>Open</Button>
                    <Button size="sm" onClick={() => startEdit(it)}>Edit</Button>
                    {isAdmin ? <Button size="sm" variant="destructive" onClick={() => deleteItem(String(it._id ?? it.id))}>Delete</Button> : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {!ready && <CardListSkeleton />}
        {ready && items.length === 0 && <div className="border-2 border-black p-8 text-center text-muted-foreground font-bold">No gallery items yet.</div>}
        {items.map((it) => (
          <div key={it._id ?? it.id} className="border-2 border-black bg-white">
            <div className="divide-y divide-gray-100">
              <div className="px-3 py-3 flex items-center gap-3">
                {it.thumbnailBase64 ? <img loading="lazy" decoding="async" src={it.thumbnailBase64} alt={it.title} className="w-20 h-14 object-cover shrink-0 border border-gray-200" /> : <div className="w-20 h-14 bg-gray-100 flex items-center justify-center text-xs text-muted-foreground shrink-0">No image</div>}
                <div>
                  <div className="font-black text-base">{it.title}</div>
                  {it.brand && <div className="text-xs text-muted-foreground">{it.brand}</div>}
                </div>
              </div>
              {it.tech && <div className="flex justify-between items-center px-3 py-2">
                <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Tech</span>
                <span className="text-sm text-right flex-1">{it.tech}</span>
              </div>}
              <div className="flex justify-between items-center px-3 py-2">
                <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Show On</span>
                <span className="text-sm">{it.showOn ?? "none"}</span>
              </div>
              <div className="flex justify-between items-center px-3 py-2">
                <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Added</span>
                <span className="text-sm text-right">{formatDate(it.createdAt)} · {it.createdByName || "-"}</span>
              </div>
              {it.rating != null && <div className="flex justify-between items-center px-3 py-2">
                <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Rating</span>
                <span className="text-sm">{it.rating}</span>
              </div>}
            </div>
            <div className="border-t-2 border-black bg-gray-50 px-3 py-2 flex gap-2">
              <Button size="sm" variant="outline" className="h-8 text-xs border-2 border-black" onClick={() => window.open(it.link || "#", "_blank")}>Open</Button>
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => startEdit(it)}>Edit</Button>
              {isAdmin && <Button size="sm" variant="destructive" className="h-8 text-xs ml-auto" onClick={() => deleteItem(String(it._id ?? it.id))}>Delete</Button>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
