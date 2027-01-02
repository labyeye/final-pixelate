"use client";

import { useToast } from "@/hooks/use-toast";
import { PageSkeleton } from "@/components/ui/skeletons";
import { apiFetch } from "@/lib/api-fetch";
import { optimisticPatch } from "@/lib/optimistic";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  ArrowLeft,
  Download,
  Mail,
  Phone,
  FileText,
  Calendar,
  ExternalLink,
  Users,
  Clock,
  Eye,
  CheckCircle2,
  ClipboardCheck,
  LogOut,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { StatCard } from "@/components/ui/stat-card";
import { trendOf } from "@/lib/trend";
import { OnboardingDialog } from "@/components/careers/onboarding-dialog";
import { OffboardingDialog } from "@/components/offboarding/offboarding-dialog";
import { APPLICATION_STATUSES, APPLICATION_STATUS_LABEL, type ApplicationStatus } from "@/lib/application-status";

interface Application {
  _id: string;
  jobId: string;
  name: string;
  email: string;
  phone: string;
  coverLetter: string;
  resumeUrl?: string;
  hasResume?: boolean;
  resumeName?: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
  status: ApplicationStatus;
  appliedAt: string;
  notifications?: { email: string; whatsapp: string; hr: string };
}

interface JobPosting {
  _id: string;
  title: string;
  department: string;
  location: string;
  type: string;
}

export default function ApplicationsPage() {
  const params = useParams();
  const jobId = params.id as string;

  const { toast } = useToast();
  const [job, setJob] = useState<JobPosting | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [onboarding, setOnboarding] = useState<Application | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);

  useEffect(() => {
    fetchJobAndApplications();
  }, [jobId]);

  const fetchJobAndApplications = async () => {
    try {
      const [jobRes, appsRes] = await Promise.all([
        apiFetch(`/api/careers/${jobId}`),
        apiFetch(`/api/applications?jobId=${jobId}`),
      ]);

      const jobData = await jobRes.json();
      const appsData = await appsRes.json();

      if (!jobRes.ok) throw new Error(jobData?.error || "Could not load the job");
      if (!appsRes.ok || !Array.isArray(appsData)) throw new Error(appsData?.error || "Could not load applications");

      setJob(jobData);
      setApplications(appsData);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({ title: "Could not load applications", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const updateApplicationStatus = async (appId: string, status: string) => {
    try {
      await optimisticPatch(
        setApplications,
        (app) => app._id === appId,
        { status: status as Application["status"] },
        () =>
          apiFetch(`/api/applications/${appId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status }),
          }),
      );
    } catch (error) {
      console.error("Error updating status:", error);
      toast({ title: "Status not changed", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    }
  };

  const downloadResume = async (app: Application) => {
    try {
      const res = await apiFetch(`/api/applications/${app._id}/resume`);
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Please try again");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = app.resumeName || "resume";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (error) {
      toast({ title: "Could not open resume", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    }
  };

  const filteredApplications = applications.filter((app) => {
    if (filter === "all") return true;
    return app.status === filter;
  });

  const getStatusColor = (status: string) => {
    const colors = {
      pending: "bg-yellow-100 text-yellow-800",
      reviewing: "bg-blue-100 text-blue-800",
      shortlisted: "bg-green-100 text-green-800",
      rejected: "bg-red-100 text-red-800",
      interview: "bg-indigo-100 text-indigo-800",
      offered: "bg-orange-100 text-orange-800",
      hired: "bg-purple-100 text-purple-800",
      joined: "bg-teal-100 text-teal-800",
    };
    return colors[status as keyof typeof colors] || "bg-gray-100 text-gray-800";
  };

  if (loading) {
    return <PageSkeleton />;
  }

  return (
    <div className="space-y-6">
      {}
      <div className="flex items-center gap-4">
        <Link href="/careers">
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Jobs
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">{job?.title}</h1>
          <p className="text-muted-foreground mt-1">
            {job?.department} • {job?.location} • {job?.type}
          </p>
        </div>
      </div>

      {}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Applications", icon: Users, rows: applications },
          { label: "Pending Review", icon: Clock, rows: applications.filter((a) => a.status === "pending") },
          { label: "Under Review", icon: Eye, rows: applications.filter((a) => a.status === "reviewing") },
          { label: "Shortlisted", icon: CheckCircle2, rows: applications.filter((a) => a.status === "shortlisted") },
        ].map(({ label, icon, rows }, i) => (
          <StatCard key={label} icon={icon} label={label} value={rows.length} iconVariant={i % 2 ? "secondary" : "primary"} trend={trendOf(rows, undefined, (a) => a.appliedAt)} />
        ))}
      </div>

      {}
      <div className="flex gap-2 flex-wrap">
        <Button
          variant={filter === "all" ? "default" : "outline"}
          onClick={() => setFilter("all")}
        >
          All ({applications.length})
        </Button>
        {APPLICATION_STATUSES.map((status) => (
          <Button
            key={status}
            variant={filter === status ? "default" : "outline"}
            onClick={() => setFilter(status)}
          >
            {APPLICATION_STATUS_LABEL[status]} ({applications.filter((a) => a.status === status).length})
          </Button>
        ))}
      </div>

      {}
      {filteredApplications.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <h3 className="text-lg font-semibold mb-2">No applications yet</h3>
            <p className="text-muted-foreground">
              Applications will appear here once candidates apply
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredApplications.map((app) => (
            <Card key={app._id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <CardTitle>{app.name}</CardTitle>
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${getStatusColor(app.status)}`}
                      >
                        {APPLICATION_STATUS_LABEL[app.status] ?? app.status}
                      </span>
                    </div>
                    <CardDescription className="flex flex-wrap gap-4">
                      <span className="flex items-center gap-1">
                        <Mail className="h-4 w-4" />
                        {app.email}
                      </span>
                      <span className="flex items-center gap-1">
                        <Phone className="h-4 w-4" />
                        {app.phone}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {new Date(app.appliedAt).toLocaleDateString()}
                      </span>
                    </CardDescription>
                    {app.notifications && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Confirmation: email {app.notifications.email}, WhatsApp {app.notifications.whatsapp}
                      </p>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {}
                <div>
                  <h4 className="font-semibold text-sm mb-2">Cover Letter</h4>
                  <p className="text-sm text-muted-foreground">
                    {app.coverLetter}
                  </p>
                </div>

                {}
                <div className="flex flex-wrap gap-2">
                  {app.hasResume ? (
                    <Button variant="outline" size="sm" onClick={() => downloadResume(app)}>
                      <Download className="mr-2 h-4 w-4" />
                      Download Resume
                    </Button>
                  ) : app.resumeUrl ? (
                    <a
                      href={app.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button variant="outline" size="sm">
                        <FileText className="mr-2 h-4 w-4" />
                        View Resume
                      </Button>
                    </a>
                  ) : (
                    <span className="self-center text-sm text-muted-foreground">No resume file</span>
                  )}
                  {app.portfolioUrl && (
                    <a
                      href={app.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button variant="outline" size="sm">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Portfolio
                      </Button>
                    </a>
                  )}
                  {app.linkedinUrl && (
                    <a
                      href={app.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button variant="outline" size="sm">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        LinkedIn
                      </Button>
                    </a>
                  )}
                </div>

                {}
                <div className="flex flex-wrap gap-2 pt-2 border-t">
                  <select
                    value={app.status}
                    onChange={(e) =>
                      updateApplicationStatus(app._id, e.target.value)
                    }
                    className="border rounded px-3 py-2 text-sm"
                  >
                    {APPLICATION_STATUSES.map((status) => (
                      <option key={status} value={status}>{APPLICATION_STATUS_LABEL[status]}</option>
                    ))}
                  </select>
                  {app.status !== "rejected" && (
                    <Button size="sm" onClick={() => setOnboarding(app)}>
                      <ClipboardCheck className="mr-2 h-4 w-4" />
                      {["hired", "joined", "offered"].includes(app.status) ? "Onboarding" : "Send offer"}
                    </Button>
                  )}
                  {app.status === "joined" && (
                    <Button size="sm" variant="outline" onClick={() => setLeaving(`application:${app._id}`)}>
                      <LogOut className="mr-2 h-4 w-4" />
                      Offboard
                    </Button>
                  )}
                  <a href={`mailto:${app.email}`}>
                    <Button variant="outline" size="sm">
                      <Mail className="mr-2 h-4 w-4" />
                      Send Email
                    </Button>
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {leaving && <OffboardingDialog person={leaving} onClose={() => setLeaving(null)} />}
      {onboarding && (
        <OnboardingDialog
          application={onboarding}
          job={job}
          onClose={() => {
            setOnboarding(null);
            fetchJobAndApplications();
          }}
        />
      )}
    </div>
  );
}
