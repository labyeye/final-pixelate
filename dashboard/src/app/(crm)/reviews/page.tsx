"use client";

import { TableRowsSkeleton } from "@/components/ui/skeletons";
import { apiFetch } from "@/lib/api-fetch";
import { optimisticPatch, optimisticRemove } from "@/lib/optimistic";
import { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { MoreVertical, Star, Check, X, Edit, Trash2, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { SuccessModal } from "@/components/ui/success-modal";

interface Review {
  _id: string;
  name: string;
  email: string;
  brand: string;
  workDone: string;
  rating: number;
  message: string;
  photo?: string;
  approved: boolean;
  createdAt: string;
  updatedAt?: string;
}

type ClientFeedback = { _id: string; clientName: string; phone: string; rating: string; score: number; about: string; createdAt: string };

/** One-tap WhatsApp ratings after demo shoots and payments. Private: never shown on the website. */
function WhatsAppFeedback() {
  const [rows, setRows] = useState<ClientFeedback[]>([]);
  useEffect(() => {
    apiFetch("/api/client-feedback")
      .then((r) => (r.ok ? r.json() : []))
      .then(setRows)
      .catch(() => setRows([]));
  }, []);
  if (!rows.length) return null;
  return (
    <section className="mb-6 rounded-md border bg-white p-4">
      <h2 className="font-bold">WhatsApp feedback</h2>
      <p className="mb-3 text-sm text-muted-foreground">From demo shoots and payments. Only your team sees this.</p>
      <ul className="max-h-72 divide-y overflow-y-auto">
        {rows.map((f) => (
          <li key={f._id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span>
              <b>{f.clientName || f.phone}</b> · {f.about}
            </span>
            <span className={f.score < 3 ? "font-bold text-red-700" : "font-bold text-green-700"}>
              {f.rating} · {new Date(f.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 2000);
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const loadReviews = async () => {
    try {
      setIsLoading(true);
      const res = await apiFetch("/api/reviews?limit=100");
      if (!res.ok) throw new Error(`Failed to fetch reviews: ${res.status}`);
      const items = await res.json();
      setReviews(items as Review[]);
    } catch (err) {
      console.error("Failed to load reviews", err);
      toast({
        title: "Error",
        description: "Failed to load reviews. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (review: Review) => {
    try {
      await optimisticPatch(setReviews, (r) => r._id === review._id, { approved: true }, () =>
        apiFetch(`/api/reviews/${review._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ approved: true }),
        }),
      );

      showSuccess("Review approved!");
      toast({
        title: "Success",
        description: "Review approved successfully",
      });
    } catch (err) {
      console.error("Failed to approve review", err);
      toast({
        title: "Error",
        description: "Failed to approve review",
        variant: "destructive",
      });
    }
  };

  const handleReject = async (review: Review) => {
    try {
      await optimisticPatch(setReviews, (r) => r._id === review._id, { approved: false }, () =>
        apiFetch(`/api/reviews/${review._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ approved: false }),
        }),
      );

      showSuccess("Review updated!");
      toast({
        title: "Success",
        description: "Review rejected",
      });
    } catch (err) {
      console.error("Failed to reject review", err);
      toast({
        title: "Error",
        description: "Failed to reject review",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (review: Review) => {
    setEditingReview(review);
    setIsEditDialogOpen(true);
  };

  const handleAdd = () => {
    setEditingReview({
      _id: "",
      name: "",
      email: "",
      brand: "",
      workDone: "Web Development",
      rating: 5,
      message: "",
      approved: true,
      createdAt: new Date().toISOString(),
    });
    setIsEditDialogOpen(true);
  };

  // square 240px JPEG, same as the website form (keeps the review small)
  const handlePhoto = async (file?: File) => {
    if (!file || !editingReview) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
      toast({ title: "Photo", description: "Choose a JPG, PNG or WebP image under 10 MB.", variant: "destructive" });
      return;
    }
    try {
      const bmp = await createImageBitmap(file);
      const m = Math.min(bmp.width, bmp.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 240;
      canvas.getContext("2d")!.drawImage(bmp, (bmp.width - m) / 2, (bmp.height - m) / 2, m, m, 0, 0, 240, 240);
      setEditingReview({ ...editingReview, photo: canvas.toDataURL("image/jpeg", 0.82) });
    } catch {
      toast({ title: "Photo", description: "Could not read that image.", variant: "destructive" });
    }
  };

  const handleSaveEdit = async () => {
    if (!editingReview) return;

    try {
      const isNew = !editingReview._id;
      if (isNew && (!editingReview.name.trim() || !editingReview.message.trim())) {
        toast({ title: "Missing details", description: "Name and testimonial are required.", variant: "destructive" });
        return;
      }
      const payload = {
        name: editingReview.name,
        email: editingReview.email,
        brand: editingReview.brand,
        workDone: editingReview.workDone,
        rating: editingReview.rating,
        message: editingReview.message,
        approved: editingReview.approved,
        photo: editingReview.photo ?? "",
      };
      const res = await apiFetch(
        isNew ? "/api/reviews" : `/api/reviews/${editingReview._id}`,
        {
          method: isNew ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(isNew && !payload.photo ? { ...payload, photo: undefined } : payload),
        },
      );

      if (!res.ok) throw new Error("Failed to update review");

      if (isNew) {
        await loadReviews();
      } else {
        setReviews((prev) =>
          prev.map((r) => (r._id === editingReview._id ? editingReview : r)),
        );
      }

      setIsEditDialogOpen(false);
      setEditingReview(null);

      showSuccess("Review saved!");
      toast({
        title: "Success",
        description: "Review updated successfully",
      });
    } catch (err) {
      console.error("Failed to update review", err);
      toast({
        title: "Error",
        description: "Failed to update review",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (review: Review) => {
    if (
      !window.confirm(
        `Are you sure you want to delete the review from ${review.name}?`,
      )
    ) {
      return;
    }

    try {
      await optimisticRemove(setReviews, (r) => r._id === review._id, () =>
        apiFetch(`/api/reviews/${review._id}`, { method: "DELETE" }),
      );

      showSuccess("Review deleted!");
      toast({
        title: "Success",
        description: "Review deleted successfully",
      });
    } catch (err) {
      console.error("Failed to delete review", err);
      toast({
        title: "Error",
        description: "Failed to delete review",
        variant: "destructive",
      });
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= rating
                ? "fill-yellow-400 text-yellow-400"
                : "text-gray-400"
            }`}
          />
        ))}
      </div>
    );
  };

  const renderServiceBadge = (service: string) => {
    const map: Record<string, string> = {
      "Video Editing": "bg-orange-500 text-white",
      "Web Development": "bg-blue-600 text-white",
      "App Development": "bg-indigo-600 text-white",
      "Software Development": "bg-slate-700 text-white",
      "Digital Marketing": "bg-emerald-500 text-white",
      "UI/UX Design": "bg-pink-600 text-white",
      Other: "bg-gray-500 text-white",
    };
    const cls = map[service] || "bg-gray-500 text-white";
    return <Badge className={`${cls} inline-block`}>{service}</Badge>;
  };

  return (
    <div className="p-8">
      {successMessage && <SuccessModal message={successMessage} />}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Customer Reviews</h1>
          <p className="text-muted-foreground mt-1">
            Manage and moderate customer testimonials
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleAdd}>
            <Plus className="h-4 w-4 mr-1" />
            Add Review
          </Button>
          <Button onClick={loadReviews} variant="outline">
            Refresh
          </Button>
        </div>
      </div>

      <WhatsAppFeedback />

      <div className="hidden md:block rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Service</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRowsSkeleton cols={8} />
            ) : reviews.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">
                  No reviews yet
                </TableCell>
              </TableRow>
            ) : (
              reviews.map((review) => (
                <TableRow key={review._id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {review.photo && (
                        <img loading="lazy" decoding="async" src={review.photo} alt="" className="h-10 w-10 rounded-md object-cover" />
                      )}
                      <div>
                        <div className="font-medium">{review.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {review.email}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{review.brand}</TableCell>
                  <TableCell>{renderServiceBadge(review.workDone)}</TableCell>
                  <TableCell>{renderStars(review.rating)}</TableCell>
                  <TableCell className="max-w-xs truncate">
                    {review.message}
                  </TableCell>
                  <TableCell>
                    {review.approved ? (
                      <Badge className="bg-green-500">Approved</Badge>
                    ) : (
                      <Badge variant="secondary">Pending</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {new Date(review.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {!review.approved && (
                          <DropdownMenuItem
                            onClick={() => handleApprove(review)}
                          >
                            <Check className="mr-2 h-4 w-4" />
                            Approve
                          </DropdownMenuItem>
                        )}
                        {review.approved && (
                          <DropdownMenuItem
                            onClick={() => handleReject(review)}
                          >
                            <X className="mr-2 h-4 w-4" />
                            Reject
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => handleEdit(review)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDelete(review)}
                          className="text-red-600"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {reviews.length === 0 && !isLoading && <div className="border-2 border-black p-8 text-center text-muted-foreground font-bold">No reviews yet.</div>}
        {reviews.map((review) => (
          <div key={review._id} className="border-2 border-black bg-white">
            <div className="divide-y divide-gray-100">
              <div className="px-3 py-2">
                {review.photo && (
                  <img loading="lazy" decoding="async" src={review.photo} alt="" className="mb-2 h-12 w-12 rounded-md object-cover" />
                )}
                <div className="font-bold text-base">{review.name}</div>
                <div className="text-xs text-muted-foreground">{review.email}</div>
              </div>
              {review.brand && <div className="flex justify-between items-center px-3 py-2">
                <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Brand</span>
                <span className="text-sm text-right flex-1">{review.brand}</span>
              </div>}
              <div className="flex justify-between items-center px-3 py-2">
                <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Rating</span>
                <span>{renderStars(review.rating)}</span>
              </div>
              {review.message && <div className="px-3 py-2">
                <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase block mb-1">Message</span>
                <span className="text-sm line-clamp-3">{review.message}</span>
              </div>}
              <div className="flex justify-between items-center px-3 py-2">
                <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Status</span>
                {review.approved ? <Badge className="bg-green-500">Approved</Badge> : <Badge variant="secondary">Pending</Badge>}
              </div>
              <div className="flex justify-between items-center px-3 py-2">
                <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase min-w-[80px]">Date</span>
                <span className="text-sm">{new Date(review.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="border-t-2 border-black bg-gray-50 px-3 py-2 flex gap-2 flex-wrap">
              {!review.approved && <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => handleApprove(review)}><Check className="h-3 w-3 mr-1" />Approve</Button>}
              {review.approved && <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => handleReject(review)}><X className="h-3 w-3 mr-1" />Reject</Button>}
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => handleEdit(review)}><Edit className="h-3 w-3 mr-1" />Edit</Button>
              <Button size="sm" variant="destructive" className="h-8 text-xs ml-auto" onClick={() => handleDelete(review)}><Trash2 className="h-3 w-3 mr-1" />Delete</Button>
            </div>
          </div>
        ))}
      </div>

      {}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingReview && !editingReview._id ? "Add Review" : "Edit Review"}</DialogTitle>
          </DialogHeader>
          {editingReview && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {editingReview.photo ? (
                  <img src={editingReview.photo} alt="" className="h-20 w-20 rounded-xl border-2 border-black object-cover" />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-xl border-2 border-dashed border-gray-400 text-xs text-muted-foreground">
                    No photo
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="edit-photo">Client photo (optional)</Label>
                  <Input
                    id="edit-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      handlePhoto(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  {editingReview.photo && (
                    <Button type="button" variant="outline" size="sm" onClick={() => setEditingReview({ ...editingReview, photo: "" })}>
                      Remove photo
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-name">Name</Label>
                  <Input placeholder="Enter name"
                    id="edit-name"
                    value={editingReview.name}
                    onChange={(e) =>
                      setEditingReview({
                        ...editingReview,
                        name: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="edit-email">Email</Label>
                  <Input placeholder="name@company.com"
                    id="edit-email"
                    type="email"
                    value={editingReview.email}
                    onChange={(e) =>
                      setEditingReview({
                        ...editingReview,
                        email: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-brand">Brand</Label>
                  <Input placeholder="Enter brand"
                    id="edit-brand"
                    value={editingReview.brand}
                    onChange={(e) =>
                      setEditingReview({
                        ...editingReview,
                        brand: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="edit-service">Service</Label>
                  <Select
                    value={editingReview.workDone}
                    onValueChange={(value) =>
                      setEditingReview({ ...editingReview, workDone: value })
                    }
                  >
                    <SelectTrigger id="edit-service">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Video Editing">
                        Video Editing
                      </SelectItem>
                      <SelectItem value="Web Development">
                        Web Development
                      </SelectItem>
                      <SelectItem value="App Development">
                        App Development
                      </SelectItem>
                      <SelectItem value="Software Development">
                        Software Development
                      </SelectItem>
                      <SelectItem value="Digital Marketing">
                        Digital Marketing
                      </SelectItem>
                      <SelectItem value="UI/UX Design">UI/UX Design</SelectItem>
                      <SelectItem value="Hosting & Maintenance">Hosting &amp; Maintenance</SelectItem>
                      <SelectItem value="School Management System">School Management System</SelectItem>
                      <SelectItem value="Counter Billing Software">Counter Billing Software</SelectItem>
                      <SelectItem value="FMCG Retail and Wholesale Software">FMCG Retail and Wholesale Software</SelectItem>
                      <SelectItem value="Library Management Software">Library Management Software</SelectItem>
                      <SelectItem value="Transport Management Software">Transport Management Software</SelectItem>
                      <SelectItem value="Lead Generation Software">Lead Generation Software</SelectItem>
                      <SelectItem value="Hotel Management Software">Hotel Management Software</SelectItem>
                      <SelectItem value="GST Billing Software">GST Billing Software</SelectItem>
                      <SelectItem value="Attendance & Payroll Software">Attendance & Payroll Software</SelectItem>
                      <SelectItem value="Academy Management Software">Academy Management Software</SelectItem>
                      <SelectItem value="Gym Management Software">Gym Management Software</SelectItem>
                      <SelectItem value="Clinic Management Software">Clinic Management Software</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Rating: {editingReview.rating} stars</Label>
                <div className="flex gap-2 mt-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-6 h-6 cursor-pointer ${
                        star <= editingReview.rating
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-gray-400"
                      }`}
                      onClick={() =>
                        setEditingReview({ ...editingReview, rating: star })
                      }
                    />
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="edit-message">Testimonial</Label>
                <Textarea placeholder="Enter testimonial"
                  id="edit-message"
                  value={editingReview.message}
                  onChange={(e) =>
                    setEditingReview({
                      ...editingReview,
                      message: e.target.value,
                    })
                  }
                  rows={5}
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="edit-approved"
                  checked={editingReview.approved}
                  onChange={(e) =>
                    setEditingReview({
                      ...editingReview,
                      approved: e.target.checked,
                    })
                  }
                  className="rounded"
                />
                <Label htmlFor="edit-approved">Approved</Label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleSaveEdit}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
