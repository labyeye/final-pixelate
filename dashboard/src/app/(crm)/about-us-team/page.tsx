"use client";

import { TableSkeleton } from "@/components/ui/skeletons";
import { apiFetch } from "@/lib/api-fetch";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { SuccessModal } from "@/components/ui/success-modal";

interface AboutTeamMember {
  _id?: string;
  name: string;
  designation: string;
  department?: string;
  phone: string;
  imageUrl: string;
  socialLinks: {
    instagram: string;
    linkedin: string;
    facebook: string;
  };
  order: number;
}

// New uploads are absolute URLs; older records hold paths relative to the
// public website (e.g. "./assets/images/about/x.webp").
function resolveImageUrl(url: string) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url) || url.startsWith("/")) return url;
  return `https://www.pixelatenest.com/${url.replace(/^\.?\//, "")}`;
}

function TeamAvatar({
  url,
  name,
  size,
  shape = "circle",
}: {
  url: string;
  name: string;
  size: string;
  shape?: "circle" | "square";
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  const src = resolveImageUrl(url);
  const shapeClass = shape === "circle" ? "rounded-full" : "rounded-md";
  if (!src || failed) {
    return (
      <div className={`${size} ${shapeClass} bg-muted text-muted-foreground flex items-center justify-center text-xs font-semibold shrink-0`}>
        {name?.trim().slice(0, 2).toUpperCase() || "?"}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      className={`${size} ${shapeClass} object-cover border shrink-0`}
      onError={() => setFailed(true)}
    />
  );
}

function cropTeamPhoto(
  source: string,
  zoom: number,
  positionX: number,
  positionY: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const size = 800;
      const scale =
        Math.max(size / image.naturalWidth, size / image.naturalHeight) * zoom;
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;

      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Could not prepare the photo for cropping"));
        return;
      }

      context.drawImage(
        image,
        -(width - size) * (positionX / 100),
        -(height - size) * (positionY / 100),
        width,
        height,
      );
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Could not crop the selected photo"));
            return;
          }
          resolve(blob);
        },
        "image/webp",
        0.9,
      );
    };
    image.onerror = () => reject(new Error("Could not read the selected photo"));
    image.src = source;
  });
}

export default function AboutUsTeamPage() {
  const [members, setMembers] = useState<AboutTeamMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [cropImageSize, setCropImageSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropX, setCropX] = useState(50);
  const [cropY, setCropY] = useState(50);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<AboutTeamMember | null>(
    null,
  );
  const { toast } = useToast();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 2000);
  };

  const emptyMember: AboutTeamMember = {
    name: "",
    designation: "",
    department: "",
    phone: "",
    imageUrl: "",
    socialLinks: {
      instagram: "",
      linkedin: "",
      facebook: "",
    },
    order: 0,
  };

  const [formData, setFormData] = useState<AboutTeamMember>(emptyMember);
  const cropPreviewSize = 224;
  const cropPreviewScale = cropImageSize
    ? Math.max(
        cropPreviewSize / cropImageSize.width,
        cropPreviewSize / cropImageSize.height,
      ) * cropZoom
    : 1;
  const cropPreviewWidth = cropImageSize
    ? cropImageSize.width * cropPreviewScale
    : cropPreviewSize;
  const cropPreviewHeight = cropImageSize
    ? cropImageSize.height * cropPreviewScale
    : cropPreviewSize;

  useEffect(() => {
    if (!cropSource) return;
    return () => URL.revokeObjectURL(cropSource);
  }, [cropSource]);

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    try {
      setFetching(true);
      const res = await apiFetch("/api/about-team", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(data)) {
        throw new Error(data?.error || "Failed to fetch team members");
      }
      setMembers(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load team members",
        variant: "destructive",
      });
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);

      const method = editingMember ? "PUT" : "POST";
      const body = editingMember
        ? { ...formData, _id: editingMember._id }
        : formData;

      const res = await apiFetch("/api/about-team", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error("Failed to save team member");

      showSuccess(editingMember ? "Member updated!" : "Member added!");
      toast({
        title: "Success",
        description: `Team member ${editingMember ? "updated" : "added"} successfully`,
      });

      setDialogOpen(false);
      setFormData(emptyMember);
      setEditingMember(null);
      fetchMembers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to save team member",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (member: AboutTeamMember) => {
    setEditingMember(member);
    setFormData(member);
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this team member?"))
      return;

    try {
      setLoading(true);
      const res = await apiFetch(`/api/about-team?id=${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to delete team member");

      showSuccess("Member deleted!");
      toast({
        title: "Success",
        description: "Team member deleted successfully",
      });

      fetchMembers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete team member",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setFormData(emptyMember);
    setEditingMember(null);
    setCropSource(null);
    setCropImageSize(null);
  };

  const handleCropAndUpload = async () => {
    if (!cropSource) return;

    try {
      setUploading(true);
      const croppedPhoto = await cropTeamPhoto(cropSource, cropZoom, cropX, cropY);
      const uploadFormData = new FormData();
      uploadFormData.append("file", croppedPhoto, "team-photo.webp");
      const response = await apiFetch("/api/upload/team-image", {
        method: "POST",
        body: uploadFormData,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || typeof data?.url !== "string") {
        throw new Error(data?.error || "Failed to upload team photo");
      }

      setFormData((previous) => ({ ...previous, imageUrl: data.url }));
      setCropSource(null);
      toast({ title: "Success", description: "Photo cropped and uploaded" });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to crop or upload photo",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6 font-headline">
      {successMessage && <SuccessModal message={successMessage} />}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">About Us Team</h1>
            <p className="text-muted-foreground text-lg">{members.length} people shown on the website</p>
          </div>
          <Dialog
            open={dialogOpen}
            onOpenChange={(open) => {
              if (!open && uploading) return;
              setDialogOpen(open);
              if (!open) {
                setCropSource(null);
                setCropImageSize(null);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  setFormData(emptyMember);
                  setEditingMember(null);
                  setCropSource(null);
                  setCropImageSize(null);
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Team Member
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingMember ? "Edit Team Member" : "Add New Team Member"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" required>Name *</Label>
                    <Input placeholder="Enter name"
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="designation" required>Designation *</Label>
                    <Input placeholder="Enter designation"
                      id="designation"
                      value={formData.designation}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          designation: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="department">Department (heading on the website)</Label>
                  <Input
                    id="department"
                    list="department-options"
                    value={formData.department || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, department: e.target.value })
                    }
                    placeholder="e.g. Development, Design, Marketing"
                  />
                  <datalist id="department-options">
                    {[...new Set(members.map((m) => m.department).filter(Boolean))].map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      placeholder="+91 84069 12345"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="order">Display Order</Label>
                    <Input placeholder="Enter display order"
                      id="order"
                      type="number"
                      value={formData.order}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          order: parseInt(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="imageUrl">Team Member Photo</Label>
                  <div className="flex gap-2">
                    <Input
                      id="imageUrl"
                      value={formData.imageUrl}
                      onChange={(e) =>
                        setFormData({ ...formData, imageUrl: e.target.value })
                      }
                      placeholder="./assets/about/member.webp"
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      disabled={uploading}
                      onClick={() =>
                        document.getElementById("file-upload")?.click()
                      }
                    >
                      {uploading ? "Uploading..." : "Upload Image"}
                    </Button>
                  </div>
                  <input
                    id="file-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setCropZoom(1);
                        setCropX(50);
                        setCropY(50);
                        setCropImageSize(null);
                        setCropSource(URL.createObjectURL(file));
                      }
                      e.target.value = "";
                    }}
                  />
                  {cropSource && (
                    <div className="mt-4 space-y-4 rounded-lg border p-4">
                      <div className="flex flex-col gap-5 sm:flex-row">
                        <div className="shrink-0">
                          <p className="mb-2 text-sm font-medium">Square crop preview</p>
                          <div className="relative h-56 w-56 overflow-hidden rounded-md border bg-muted">
                            <img
                              src={cropSource}
                              alt="Selected team photo crop preview"
                              className="absolute max-w-none"
                              onLoad={(event) =>
                                setCropImageSize({
                                  width: event.currentTarget.naturalWidth,
                                  height: event.currentTarget.naturalHeight,
                                })
                              }
                              style={{
                                width: `${cropPreviewWidth}px`,
                                height: `${cropPreviewHeight}px`,
                                left: `${-(cropPreviewWidth - cropPreviewSize) * (cropX / 100)}px`,
                                top: `${-(cropPreviewHeight - cropPreviewSize) * (cropY / 100)}px`,
                              }}
                            />
                          </div>
                        </div>
                        <div className="flex-1 space-y-4">
                          <div className="space-y-1">
                            <Label htmlFor="crop-zoom">Zoom: {cropZoom.toFixed(1)}x</Label>
                            <input
                              id="crop-zoom"
                              type="range"
                              min="1"
                              max="3"
                              step="0.1"
                              value={cropZoom}
                              onChange={(e) => setCropZoom(Number(e.target.value))}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label htmlFor="crop-x">Horizontal position</Label>
                            <input
                              id="crop-x"
                              type="range"
                              min="0"
                              max="100"
                              value={cropX}
                              onChange={(e) => setCropX(Number(e.target.value))}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label htmlFor="crop-y">Vertical position</Label>
                            <input
                              id="crop-y"
                              type="range"
                              min="0"
                              max="100"
                              value={cropY}
                              onChange={(e) => setCropY(Number(e.target.value))}
                              className="w-full"
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              disabled={uploading}
                              onClick={() => {
                                setCropSource(null);
                                setCropImageSize(null);
                              }}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              disabled={uploading}
                              onClick={handleCropAndUpload}
                            >
                              {uploading ? "Uploading..." : "Crop & Upload"}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  {formData.imageUrl && (
                    <div className="mt-2">
                      <p className="mb-2 text-sm font-medium">Uploaded photo preview</p>
                      <TeamAvatar
                        url={formData.imageUrl}
                        name={formData.name}
                        size="h-56 w-56"
                        shape="square"
                      />
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground">
                    Choose a photo, adjust the square crop, then upload (max 15MB).
                  </p>
                </div>

                <div className="space-y-3">
                  <Label className="text-base font-semibold">
                    Social Links (Optional)
                  </Label>

                  <div className="space-y-2">
                    <Label htmlFor="instagram">Instagram</Label>
                    <Input
                      id="instagram"
                      value={formData.socialLinks.instagram}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          socialLinks: {
                            ...formData.socialLinks,
                            instagram: e.target.value,
                          },
                        })
                      }
                      placeholder="https://instagram.com/username"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="linkedin">LinkedIn</Label>
                    <Input
                      id="linkedin"
                      value={formData.socialLinks.linkedin}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          socialLinks: {
                            ...formData.socialLinks,
                            linkedin: e.target.value,
                          },
                        })
                      }
                      placeholder="https://linkedin.com/in/username"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="facebook">Facebook</Label>
                    <Input
                      id="facebook"
                      value={formData.socialLinks.facebook}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          socialLinks: {
                            ...formData.socialLinks,
                            facebook: e.target.value,
                          },
                        })
                      }
                      placeholder="https://facebook.com/username"
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleDialogClose}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? "Saving..." : editingMember ? "Update" : "Add"}{" "}
                    Team Member
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </header>
          {fetching && !members.length ? (
            <TableSkeleton />
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto border-2 border-black bg-white">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order</TableHead>
                      <TableHead>Image</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Designation</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Social Links</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-10 text-muted-foreground">No team members added yet.</TableCell></TableRow>
                    ) : (
                      members.map((member) => (
                        <TableRow key={member._id}>
                          <TableCell>{member.order}</TableCell>
                          <TableCell><TeamAvatar url={member.imageUrl} name={member.name} size="h-10 w-10" /></TableCell>
                          <TableCell className="font-medium">{member.name}</TableCell>
                          <TableCell>{member.designation}</TableCell>
                          <TableCell>{member.department || "-"}</TableCell>
                          <TableCell>{member.phone || "-"}</TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {member.socialLinks?.instagram && (
                                <a href={member.socialLinks.instagram} target="_blank" rel="noreferrer" className="border border-black px-1.5 text-xs font-bold hover:bg-[#024BAB] hover:text-white">
                                  Instagram
                                </a>
                              )}
                              {member.socialLinks?.linkedin && (
                                <a href={member.socialLinks.linkedin} target="_blank" rel="noreferrer" className="border border-black px-1.5 text-xs font-bold hover:bg-[#024BAB] hover:text-white">
                                  LinkedIn
                                </a>
                              )}
                              {member.socialLinks?.facebook && (
                                <a href={member.socialLinks.facebook} target="_blank" rel="noreferrer" className="border border-black px-1.5 text-xs font-bold hover:bg-[#024BAB] hover:text-white">
                                  Facebook
                                </a>
                              )}
                              {!member.socialLinks?.instagram && !member.socialLinks?.linkedin && !member.socialLinks?.facebook && "-"}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button variant="ghost" size="sm" onClick={() => handleEdit(member)}><Pencil className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="sm" onClick={() => member._id && handleDelete(member._id)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile cards */}
              <div className="md:hidden space-y-3">
                {members.length === 0 && <div className="p-8 text-center text-muted-foreground">No team members added yet.</div>}
                {members.map((member) => (
                  <div key={member._id} className="border-2 border-black bg-white">
                    <div className="divide-y divide-gray-100">
                      <div className="px-3 py-3 flex items-center gap-3">
                        <TeamAvatar url={member.imageUrl} name={member.name} size="h-12 w-12" />
                        <div>
                          <div className="font-black text-base">{member.name}</div>
                          <div className="text-xs text-muted-foreground">{[member.designation, member.department].filter(Boolean).join(" · ")}</div>
                        </div>
                        <span className="ml-auto text-xs font-bold text-gray-400">#{member.order}</span>
                      </div>
                      {member.phone && <div className="flex justify-between items-center px-3 py-2">
                        <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Phone</span>
                        <span className="text-sm">{member.phone}</span>
                      </div>}
                      <div className="px-3 py-2 flex gap-2">
                        {member.socialLinks?.instagram && (
                                <a href={member.socialLinks.instagram} target="_blank" rel="noreferrer" className="border border-black px-1.5 text-xs font-bold hover:bg-[#024BAB] hover:text-white">
                                  Instagram
                                </a>
                              )}
                        {member.socialLinks?.linkedin && (
                                <a href={member.socialLinks.linkedin} target="_blank" rel="noreferrer" className="border border-black px-1.5 text-xs font-bold hover:bg-[#024BAB] hover:text-white">
                                  LinkedIn
                                </a>
                              )}
                        {member.socialLinks?.facebook && (
                                <a href={member.socialLinks.facebook} target="_blank" rel="noreferrer" className="border border-black px-1.5 text-xs font-bold hover:bg-[#024BAB] hover:text-white">
                                  Facebook
                                </a>
                              )}
                      </div>
                    </div>
                    <div className="border-t-2 border-black bg-gray-50 px-3 py-2 flex gap-2">
                      <Button variant="outline" size="sm" className="h-8 text-xs border-2 border-black" onClick={() => handleEdit(member)}><Pencil className="h-3 w-3 mr-1" />Edit</Button>
                      <Button variant="destructive" size="sm" className="h-8 text-xs ml-auto" onClick={() => member._id && handleDelete(member._id)}><Trash2 className="h-3 w-3 mr-1" />Delete</Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
    </div>
  );
}
