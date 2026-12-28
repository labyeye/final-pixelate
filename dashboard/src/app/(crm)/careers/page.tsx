"use client";

import { optimisticRemove } from "@/lib/optimistic";
import { useSearch } from "@/hooks/use-search";
import { TableRowsSkeleton } from "@/components/ui/skeletons";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FilterMenu } from "@/components/ui/toolbar-menus";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Briefcase, Users, Eye, Edit, Trash2, CheckCircle2, FileText } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SuccessModal } from "@/components/ui/success-modal";
import { useToast } from "@/hooks/use-toast";
import { RowAction } from "@/components/ui/row-action";
import { trendOf } from "@/lib/trend";
import { askConfirm } from "@/lib/action-flow";

interface JobPosting {
  _id: string;
  title: string;
  imageUrl?: string;
  department: string;
  location: string;
  type: string;
  experience: string;
  salaryType: "paid" | "unpaid";
  salary?: string;
  duration: string;
  description: string;
  requirements: string[];
  responsibilities: string[];
  tags: string[];
  status: "active" | "closed";
  applicationsCount?: number;
  createdAt: string;
}

export default function CareersPage() {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const [filter, setFilter] = useState<"all" | "active" | "closed">("all");
  const [search, setSearch] = useState("");
  const router = useRouter();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 2000);
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const response = await apiFetch("/api/careers");
      const data = await response.json();
      if (!response.ok || !Array.isArray(data)) throw new Error(data?.error || "Please try again.");
      setJobs(data);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      toast({ title: "Could not load jobs", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const deleteJob = async (id: string) => {
    if (!(await askConfirm("Are you sure you want to delete this job posting?")))
      return;

    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("auth_token") : "";
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      await optimisticRemove(setJobs, (job) => job._id === id, () =>
        apiFetch(`/api/careers/${id}`, { method: "DELETE", headers }),
      );
      showSuccess("Job posting deleted!");
      toast({
        title: "Job Deleted",
        description: "Job posting has been removed.",
      });
    } catch (error) {
      console.error("Error deleting job:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const foundJobs = useSearch(jobs, (job) => `${job.title} ${job.department} ${job.location}`, search);
  const filteredJobs = foundJobs
    .filter((job) => filter === "all" || job.status === filter)
    // ObjectIds start with their creation time, so this is latest first
    .sort((x, y) => y._id.localeCompare(x._id));

  const stats = {
    total: jobs.length,
    active: jobs.filter((j) => j.status === "active").length,
    closed: jobs.filter((j) => j.status === "closed").length,
    totalApplications: jobs.reduce(
      (sum, j) => sum + (j.applicationsCount || 0),
      0,
    ),
  };

  return (
    <div className="space-y-6 font-headline">
      {successMessage && <SuccessModal message={successMessage} />}
      {}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Careers</h1>
          <p className="text-muted-foreground mt-1">
            Manage job postings and track applications
          </p>
        </div>
        <Link href="/careers/add">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Job Posting
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard loading={loading} icon={FileText} label="TOTAL JOBS" value={stats.total} trend={trendOf(jobs)} sub="all postings" iconVariant="primary" />
        <StatCard loading={loading} icon={CheckCircle2} label="ACTIVE" value={stats.active} trend={trendOf(jobs.filter((j) => j.status === "active"))} sub="open roles" iconVariant="secondary" />
        <StatCard loading={loading} icon={Eye} label="CLOSED" value={stats.closed} trend={trendOf(jobs.filter((j) => j.status === "closed"))} sub="filled/closed" iconVariant="primary" />
        <StatCard loading={loading} icon={Users} label="APPLICATIONS" value={stats.totalApplications} history={["applications", jobs.length ? stats.totalApplications : null]} sub="total received" iconVariant="secondary" />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search job, department or location" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <FilterMenu count={filter === "all" ? 0 : 1} onClear={() => setFilter("all")}>
          <div className="space-y-1">
            <Label>Status</Label>
            <select aria-label="Status" value={filter} onChange={(e) => setFilter(e.target.value as "all" | "active" | "closed")} className="h-10 w-full border-2 border-black bg-white px-2 text-sm">
              <option value="all">All jobs</option>
              <option value="active">Active</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </FilterMenu>
      </div>

      <div className="border-2 border-black bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Job</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Experience</TableHead>
              <TableHead>Salary</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Applications</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && filteredJobs.length === 0 && <TableRowsSkeleton cols={7} />}
            {!loading && filteredJobs.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                  No job postings found.
                </TableCell>
              </TableRow>
            )}
            {filteredJobs.map((job) => (
              <TableRow key={job._id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    {job.imageUrl && <img loading="lazy" decoding="async" src={job.imageUrl} alt="" className="h-10 w-10 border-2 border-black object-cover" />}
                    <div className="min-w-0">
                      <p className="text-sm font-bold">{job.title}</p>
                      <p className="text-xs capitalize text-muted-foreground">{[job.department, job.location].filter(Boolean).join(" · ")}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-sm">
                  {job.type}
                  {job.duration && <p className="text-xs text-muted-foreground">{job.duration}</p>}
                </TableCell>
                <TableCell className="text-sm">{job.experience || "—"}</TableCell>
                <TableCell className="text-sm">{job.salaryType === "paid" ? job.salary || "Paid" : job.salaryType ? "Unpaid" : "—"}</TableCell>
                <TableCell>
                  <span className={`border-2 px-2 py-0.5 text-xs font-bold capitalize ${job.status === "active" ? "border-green-600 bg-green-50 text-green-700" : "border-black/30 bg-muted text-muted-foreground"}`}>
                    {job.status}
                  </span>
                </TableCell>
                <TableCell>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/careers/${job._id}/applications`}>
                      <Users className="mr-2 h-4 w-4" />
                      {job.applicationsCount || 0}
                    </Link>
                  </Button>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <RowAction icon={Edit} label={`Edit ${job.title}`} href={`/careers/edit/${job._id}`} />
                    <RowAction icon={Trash2} label={`Delete ${job.title}`} tone="danger" onClick={() => deleteJob(job._id)} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
