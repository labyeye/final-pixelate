"use client";

import { ProjectBoard, ProjectCalendar, ProjectCards } from "@/components/projects/project-views";
import {
  Input,
} from "@/components/ui/input";
import {
  Label,
} from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CreatedByCell, CreatedByHead } from "@/components/ui/created-by";
import { apiFetch } from "@/lib/api-fetch";
import { optimisticPatch } from "@/lib/optimistic";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AddProjectForm from "@/components/projects/add-project-form";
import { Progress } from "@/components/ui/progress";
import type { Project } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CheckCircle,
  CheckCheck,
  Pencil,
  Trash2,
  FolderOpen,
  Briefcase,
  Activity,
  Clock,
  CheckCircle2,
  Plus,
  ListChecks,
  History,
  RefreshCw,
  Search,
  Filter,
  ChevronDown,
} from "lucide-react";
import { SuccessModal } from "@/components/ui/success-modal";
import { StatCard } from "@/components/ui/stat-card";
import { getStatusPresentation } from "@/lib/status-presentation";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [editing, setEditing] = useState<Project | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [clients, setClients] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("projects");
  const [actionLogs, setActionLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logSearch, setLogSearch] = useState("");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [view, setView] = useState("table");
  useEffect(() => {
    setView(localStorage.getItem("projects_view") || "table");
  }, []);
  const changeView = (next: string) => {
    setView(next);
    localStorage.setItem("projects_view", next);
  };
  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 2000);
  };
  const { toast } = useToast();

  const loadActionLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const res = await apiFetch("/api/project-logs?limit=200");
      if (!res.ok) throw new Error("Failed to fetch action logs");
      const data = await res.json();
      setActionLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load backend action logs", err);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    loadActionLogs();
  }, [loadActionLogs]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [cRes, sRes, tRes] = await Promise.all([
          apiFetch("/api/clients"),
          apiFetch("/api/services"),
          apiFetch("/api/team-members"),
        ]);
        const [cJson, sJson, tJson] = await Promise.all([
          cRes.json(),
          sRes.json(),
          tRes.json(),
        ]);
        if (!mounted) return;
        const normClients = ((cJson as any[]) || []).map((c) => ({
          ...c,
          id: c.id ?? (c._id ? String(c._id) : String(c.id)),
        }));
        const normServices = ((sJson as any[]) || []).map((s) => ({
          ...s,
          id: s.id ?? (s._id ? String(s._id) : String(s.id)),
        }));
        setClients(normClients);
        setServices(normServices);
        setTeamMembers((tJson as any[]) || []);
      } catch (err) {
        console.error("Failed to load project related data", err);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await apiFetch("/api/projects");
        if (!res.ok) throw new Error(`Failed to fetch projects: ${res.status}`);
        const items = await res.json();
        if (mounted) setProjects(items as Project[]);
      } catch (err) {
        console.error("Failed to load projects", err);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const statusColor: Record<string, string> = {
    COMPLETED: "bg-green-100 text-green-800 border border-green-300",
    "IN PROGRESS": "bg-blue-100 text-blue-800 border border-blue-300",
    PENDING: "bg-yellow-100 text-yellow-800 border border-yellow-300",
    CANCELLED: "bg-red-100 text-red-800 border border-red-300",
  };

  const getClientName = (clientId: string | any, project?: any): string => {
    if (project?.clientName) return project.clientName;

    if (!clientId) return "—";
    const clientIdStr = String(clientId);

    const found = clients.find((c) => {
      const cId = String(c._id || c.id || "");
      return cId === clientIdStr;
    });
    return found?.name || "—";
  };

  const openEdit = async (project: Project) => {
    try {
      const res = await apiFetch(`/api/projects/${project._id ?? project.id}`);
      if (!res.ok) throw new Error("Failed to fetch project");
      const data = await res.json();
      setEditing({ ...data, id: data._id ? String(data._id) : data.id });
      setFormOpen(true);
    } catch {
      toast({ title: "Could not open project", variant: "destructive" });
    }
  };

  const changeStatus = async (id: string, status: string) => {
    try {
      const res = await optimisticPatch<any>(setProjects as any, (p) => String(p._id ?? p.id) === id, { status }, () =>
        apiFetch(`/api/projects/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }),
      );
      const updated = await res.json();
      setProjects((prev) => prev.map((p) => (String(p._id ?? p.id) === id ? updated : p)));
      loadActionLogs();
    } catch {
      toast({ title: "Could not change status", variant: "destructive" });
    }
  };

  const query = search.trim().toLowerCase();
  const shownProjects = projects.filter(
    (p: any) =>
      (statusFilter === "all" || (p.status || "BACKLOG") === statusFilter) &&
      (!query || `${p.title} ${getClientName(p.client, p)}`.toLowerCase().includes(query)),
  );

  return (
    <div className="space-y-6 font-headline">
      {successMessage && <SuccessModal message={successMessage} />}
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
        <p className="text-muted-foreground text-lg">
          An overview of all active and completed projects.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { icon: Briefcase, label: "Total Projects", value: projects.length, sub: `${projects.length} records` },
          { icon: Activity, label: "In Progress", value: projects.filter((p: any) => p.status === "IN PROGRESS").length, sub: "active" },
          { icon: Clock, label: "Backlog", value: projects.filter((p: any) => (p.status ?? "BACKLOG") === "BACKLOG").length, sub: "pending" },
          { icon: CheckCircle2, label: "Completed", value: projects.filter((p: any) => p.status === "COMPLETED").length, sub: "done" },
        ].map(({ icon, label, value, sub }, i) => (
          <StatCard key={label} icon={icon} label={label} value={value} sub={sub} iconVariant={i % 2 === 0 ? "primary" : "secondary"} />
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search project or client…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline">
              <Filter className="mr-2 h-4 w-4" /> Filter
              {statusFilter !== "all" && <span className="ml-2 bg-[#024BAB] px-1.5 text-xs font-bold text-white">1</span>}
              <ChevronDown className="ml-1 h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-60 space-y-1">
            <Label>Status</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {[...new Set(projects.map((p: any) => p.status || "BACKLOG"))].map((v) => (
                  <SelectItem key={v} value={v}>{getStatusPresentation(v).label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </PopoverContent>
        </Popover>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-2" /> Add Project
        </Button>
      </div>

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black tracking-tighter">
              {editing ? "Edit Project" : "Add Project"}
            </DialogTitle>
          </DialogHeader>
          <AddProjectForm
            clients={clients}
            services={services}
            teamMembers={teamMembers}
            initialValues={editing}
            editingId={editing ? (editing._id ?? editing.id) : null}
            onCreate={(p) => {
              if (editing) {
                setProjects((prev) =>
                  prev.map((pr) =>
                    (pr._id ?? pr.id) === (editing._id ?? editing.id) ? p : pr,
                  ),
                );
                setEditing(null);
                showSuccess("Project updated!");
                loadActionLogs();
                setFormOpen(false);
              } else {
                setProjects((prev) => [p, ...prev]);
                showSuccess("Project added! Opening agency flow...");
                loadActionLogs();
                setFormOpen(false);
                const newId = p._id ?? p.id;
                if (newId) {
                  router.push(`/projects/${newId}`);
                }
              }
            }}
          />
        </DialogContent>
      </Dialog>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className="border-2 border-black bg-white p-1 h-auto">
            <TabsTrigger value="projects" className="font-bold text-xs px-3 py-1.5 data-[state=active]:bg-black data-[state=active]:text-white">
              <Briefcase className="h-3.5 w-3.5 mr-1.5" />
              Projects ({projects.length})
            </TabsTrigger>
            <TabsTrigger value="logs" className="font-bold text-xs px-3 py-1.5 data-[state=active]:bg-black data-[state=active]:text-white">
              <History className="h-3.5 w-3.5 mr-1.5" />
              Backend Action Logs ({actionLogs.length})
            </TabsTrigger>
          </TabsList>
          {activeTab === "logs" && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Filter logs by project, actor, action..."
                className="h-9 px-3 text-xs border-2 border-black bg-white min-w-[240px]"
              />
              <Button
                size="sm"
                variant="outline"
                className="h-9 border-2 border-black font-bold text-xs"
                onClick={loadActionLogs}
                disabled={loadingLogs}
              >
                <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loadingLogs ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>
          )}
        </div>

        <TabsContent value="projects" className="space-y-4 mt-0">
      <div className="flex w-fit flex-wrap border-2 border-black bg-white p-1">
        {["table", "board", "cards", "calendar"].map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => changeView(v)}
            className={`px-4 py-1.5 text-xs font-bold capitalize ${view === v ? "bg-[#024BAB] text-white" : "hover:bg-[#024BAB]/10"}`}
          >
            {v}
          </button>
        ))}
      </div>
      {view === "board" && <ProjectBoard projects={shownProjects} clientName={(p) => getClientName(p.client, p)} onEdit={openEdit} onStatus={changeStatus} />}
      {view === "cards" && <ProjectCards projects={shownProjects} clientName={(p) => getClientName(p.client, p)} onEdit={openEdit} />}
      {view === "calendar" && <ProjectCalendar projects={shownProjects} />}
      {view === "table" && (
        <>
      <div className="hidden md:block border-2 border-black overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Delivery</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Team</TableHead>
                <CreatedByHead />
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shownProjects.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3 text-muted-foreground">
                      <FolderOpen className="h-10 w-10 opacity-30" />
                      <p className="text-sm font-medium">No projects to show</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
              {shownProjects.map((project, idx) => (
                <TableRow
                  key={project.id ?? String(project._id)}
                  className={`border-b border-black/10 last:border-b-0 transition-colors hover:bg-muted/40 ${idx % 2 === 0 ? "" : "bg-muted/20"}`}
                >
                  {}
                  <TableCell className="py-3">
                    <div className="flex items-center gap-2">
                      {project.status === "COMPLETED" && (
                        <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />
                      )}
                      <div>
                        <Link
                          href={`/projects/${project._id ?? project.id}`}
                          className="font-black text-sm hover:underline text-black"
                        >
                          {project.title}
                        </Link>
                        <div className="text-xs text-muted-foreground">{getClientName(project.client, project)}</div>
                      </div>
                    </div>
                  </TableCell>

                  
                  {}
                  <TableCell className="py-3">
                    <span
                      className={`text-xs font-semibold tracking-wide px-2 py-1 ${statusColor[project.status ?? ""] ?? "bg-gray-100 text-gray-700 border border-gray-300"}`}
                    >
                      {project.status ? getStatusPresentation(project.status).label : "—"}
                    </span>
                  </TableCell>

                  {}
                  <TableCell className="py-3 min-w-[140px]">
                    <div className="space-y-1">
                      <span className="text-xs font-bold">{project.progress ?? 0}%</span>
                      <Progress value={project.progress ?? 0} className="h-2" />
                    </div>
                  </TableCell>

                  <TableCell className="py-3 text-xs whitespace-nowrap">
                    {(project as any).deliveryDate ? new Date((project as any).deliveryDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                  </TableCell>

                  {}
                  <TableCell className="py-3">
                    <div className="font-bold text-sm">₹{(project.amount ?? 0).toLocaleString("en-IN")}</div>
                    {(() => {
                      const contract = (project.assignees || []).reduce((sum: number, a: any) => sum + (Number(a?.payout) || 0), 0);
                      return contract > 0 ? <div className="text-xs text-muted-foreground">Contract ₹{contract.toLocaleString("en-IN")}</div> : null;
                    })()}
                  </TableCell>

                  {}
                  <TableCell className="py-3">
                    {project.assignees && project.assignees.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {project.assignees
                          .slice(0, 3)
                          .map((a: any, i: number) => (
                            <span
                              key={i}
                              className="text-xs bg-black text-white px-1.5 py-0.5 font-bold"
                            >
                              {typeof a === "string" ? a : (a?.name ?? "—")}
                            </span>
                          ))}
                        {project.assignees.length > 3 && (
                          <span className="text-xs bg-muted px-1.5 py-0.5 font-bold">
                            +{project.assignees.length - 3}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        None
                      </span>
                    )}
                  </TableCell>

                  {}
                      <CreatedByCell row={project} />
                  <TableCell className="text-right py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="h-8 px-2.5 border-2 border-black hover:bg-black hover:text-white text-xs font-bold"
                        title="Open Project Flow & Action Logs"
                      >
                        <Link href={`/projects/${project._id ?? project.id}`}>
                          <ListChecks className="h-3.5 w-3.5 mr-1" />
                          Flow
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 w-8 p-0 border-2 border-black hover:bg-black hover:text-white"
                        title="Edit"
                        onClick={async () => {
                          try {
                            const res = await apiFetch(
                              `/api/projects/${project._id ?? project.id}`,
                            );
                            if (!res.ok)
                              throw new Error("Failed to fetch project");
                            const data = await res.json();
                            setEditing({
                              ...data,
                              id: data._id ? String(data._id) : data.id,
                            });
                            setFormOpen(true);
                          } catch (err) {
                            console.error(err);
                          }
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>

                      {}
                      {project.status !== "COMPLETED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 w-8 p-0 border-2 border-green-600 text-green-600 hover:bg-green-600 hover:text-white"
                          title="Mark as Complete"
                          onClick={async () => {
                            try {
                              const id = project._id ?? project.id;
                              const res = await apiFetch(
                                `/api/projects/${id}`,
                                {
                                  method: "PUT",
                                  body: JSON.stringify({ status: "COMPLETED" }),
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                },
                              );
                              if (!res.ok)
                                throw new Error("Failed to mark complete");
                              const updated = await res.json();
                              setProjects((prev) =>
                                prev.map((p) =>
                                  (p._id ?? p.id) === id ? updated : p,
                                ),
                              );
                              loadActionLogs();
                              showSuccess("Project completed!");
                              try {
                                const invoicesRes =
                                  await apiFetch("/api/invoices");
                                const invoicesData = invoicesRes.ok
                                  ? await invoicesRes.json()
                                  : [];
                                window.dispatchEvent(
                                  new CustomEvent("data:changed", {
                                    detail: {
                                      type: "invoices",
                                      invoices: invoicesData,
                                    },
                                  }),
                                );
                              } catch (e) {}
                            } catch (err) {
                              console.error(err);
                            }
                          }}
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                        </Button>
                      )}

                      {}
                      <Button
                        size="sm"
                        variant="destructive"
                        className="h-8 w-8 p-0"
                        title="Delete"
                        onClick={async () => {
                          if (!window.confirm("Delete this project?")) return;
                          try {
                            const id = project._id ?? project.id;
                            const res = await apiFetch(`/api/projects/${id}`, {
                              method: "DELETE",
                            });
                            if (!res.ok) throw new Error("Delete failed");
                            setProjects((prev) =>
                              prev.filter((p) => (p._id ?? p.id) !== id),
                            );
                            loadActionLogs();
                            showSuccess("Project deleted!");
                            toast({
                              title: "Project Deleted",
                              description:
                                "Project has been removed successfully.",
                            });
                          } catch (err) {
                            console.error(err);
                            toast({
                              title: "Delete Failed",
                              description: "Could not delete project.",
                              variant: "destructive",
                            });
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {shownProjects.length === 0 && (
          <div className="border-2 border-black p-8 text-center text-muted-foreground font-bold">No projects to show.</div>
        )}
        {shownProjects.map((project) => {
          const pid = project.id ?? String(project._id);
          return (
            <div key={pid} className="border-2 border-black bg-white">
              <div className="divide-y divide-gray-100">
                <div className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    {project.status === "COMPLETED" && <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />}
                    <Link href={`/projects/${pid}`} className="font-black text-sm hover:underline">
                      {project.title}
                    </Link>
                  </div>
                  {project.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{project.description}</p>}
                </div>
                <div className="flex justify-between items-center px-3 py-2">
                  <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">Client</span>
                  <span className="text-sm text-right flex-1">{getClientName(project.client, project)}</span>
                </div>
                <div className="flex justify-between items-center px-3 py-2">
                  <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">Status</span>
                  <span className={`text-xs font-semibold tracking-wide px-2 py-1 ${statusColor[project.status ?? ""] ?? "bg-gray-100 text-gray-700 border border-gray-300"}`}>{project.status ? getStatusPresentation(project.status).label : "—"}</span>
                </div>
                <div className="flex justify-between items-center px-3 py-2">
                  <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">Amount</span>
                  <span className="text-sm font-bold text-right flex-1">₹{(project.amount ?? 0).toLocaleString()}</span>
                </div>
                <div className="px-3 py-2 space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-xs font-bold tracking-wide text-muted-foreground">Progress</span>
                    <span>{project.progress ?? 0}%</span>
                  </div>
                  <Progress value={project.progress ?? 0} className="h-2" />
                </div>
                {project.assignees && project.assignees.length > 0 && (
                  <div className="px-3 py-2">
                    <span className="text-xs font-bold tracking-wide text-muted-foreground block mb-1">Assignees</span>
                    <div className="flex flex-wrap gap-1">
                      {project.assignees.slice(0, 4).map((a: any, i: number) => (
                        <span key={i} className="text-xs bg-black text-white px-1.5 py-0.5 font-bold">{typeof a === "string" ? a : (a?.name ?? "—")}</span>
                      ))}
                      {project.assignees.length > 4 && <span className="text-xs bg-muted px-1.5 py-0.5 font-bold">+{project.assignees.length - 4}</span>}
                    </div>
                  </div>
                )}
              </div>
              <div className="border-t-2 border-black bg-gray-50 px-3 py-2 flex items-center gap-2 flex-wrap">
                <Button asChild size="sm" variant="outline" className="h-8 px-3 border-2 border-black hover:bg-black hover:text-white text-xs font-bold">
                  <Link href={`/projects/${pid}`}>
                    <ListChecks className="h-3 w-3 mr-1" /> Flow
                  </Link>
                </Button>
                <Button size="sm" variant="outline" className="h-8 px-3 border-2 border-black hover:bg-black hover:text-white text-xs font-bold"
                  onClick={async () => {
                    try {
                      const res = await apiFetch(`/api/projects/${project._id ?? project.id}`);
                      if (!res.ok) throw new Error("Failed to fetch project");
                      const data = await res.json();
                      setEditing({ ...data, id: data._id ? String(data._id) : data.id });
                      setFormOpen(true);
                    } catch (err) { console.error(err); }
                  }}>
                  <Pencil className="h-3 w-3 mr-1" /> Edit
                </Button>
                {project.status !== "COMPLETED" && (
                  <Button size="sm" variant="outline" className="h-8 px-3 border-2 border-green-600 text-green-600 hover:bg-green-600 hover:text-white text-xs font-bold"
                    onClick={async () => {
                      try {
                        const id = project._id ?? project.id;
                        const res = await apiFetch(`/api/projects/${id}`, { method: "PUT", body: JSON.stringify({ status: "COMPLETED" }), headers: { "Content-Type": "application/json" } });
                        if (!res.ok) throw new Error("Failed");
                        const updated = await res.json();
                        setProjects((prev) => prev.map((p) => (p._id ?? p.id) === id ? updated : p));
                        loadActionLogs();
                        showSuccess("Project completed!");
                      } catch (err) { console.error(err); }
                    }}>
                    <CheckCheck className="h-3 w-3 mr-1" /> Complete
                  </Button>
                )}
                <Button size="sm" variant="destructive" className="h-8 px-3 text-xs font-bold ml-auto"
                  onClick={async () => {
                    if (!window.confirm("Delete this project?")) return;
                    try {
                      const id = project._id ?? project.id;
                      const res = await apiFetch(`/api/projects/${id}`, { method: "DELETE" });
                      if (!res.ok) throw new Error("Delete failed");
                      setProjects((prev) => prev.filter((p) => (p._id ?? p.id) !== id));
                      loadActionLogs();
                      showSuccess("Project deleted!");
                    } catch (err) { console.error(err); }
                  }}>
                  <Trash2 className="h-3 w-3 mr-1" /> Delete
                </Button>
              </div>
            </div>
          );
        })}
      </div>
        </>
      )}
        </TabsContent>

        <TabsContent value="logs" className="mt-0">
          <div className="border-2 border-black bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b-2 border-black bg-primary hover:bg-black">
                    <TableHead className="text-white font-bold text-xs py-3">Time</TableHead>
                    <TableHead className="text-white font-bold text-xs py-3">Project</TableHead>
                    <TableHead className="text-white font-bold text-xs py-3">Action</TableHead>
                    <TableHead className="text-white font-bold text-xs py-3">Mode</TableHead>
                    <TableHead className="text-white font-bold text-xs py-3">Actor</TableHead>
                    <TableHead className="text-white font-bold text-xs py-3">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(() => {
                    const q = logSearch.trim().toLowerCase();
                    const filtered = q
                      ? actionLogs.filter((l) =>
                          [l.projectTitle, l.clientName, l.action, l.stepLabel, l.actorName, l.details, l.note]
                            .filter(Boolean)
                            .some((v) => String(v).toLowerCase().includes(q)),
                        )
                      : actionLogs;
                    if (filtered.length === 0) {
                      return (
                        <TableRow>
                          <TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                            {loadingLogs ? "Loading backend action logs..." : "No backend action logs recorded yet."}
                          </TableCell>
                        </TableRow>
                      );
                    }
                    return filtered.map((log) => (
                      <TableRow key={log._id} className="border-b border-black/10 align-top">
                        <TableCell className="py-2.5 text-xs whitespace-nowrap text-muted-foreground">
                          {log.createdAt ? new Date(log.createdAt).toLocaleString() : "—"}
                        </TableCell>
                        <TableCell className="py-2.5 text-xs font-bold">
                          {log.projectId ? (
                            <Link href={`/projects/${log.projectId}`} className="hover:underline">
                              {log.projectTitle || log.projectId}
                            </Link>
                          ) : (
                            log.projectTitle || "—"
                          )}
                          {log.clientName && (
                            <div className="text-[11px] font-normal text-muted-foreground">{log.clientName}</div>
                          )}
                        </TableCell>
                        <TableCell className="py-2.5 text-xs">
                          <Badge variant="outline" className="border-black font-bold text-[11px]">
                            {log.action}
                          </Badge>
                          {log.stage && (
                            <div className="text-[11px] text-muted-foreground mt-0.5">
                              {log.stage}{log.stepLabel ? ` • ${log.stepLabel}` : ""}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="py-2.5 text-xs">
                          <Badge
                            variant="secondary"
                            className={`text-[11px] font-bold ${
                              log.mode === "auto"
                                ? "bg-amber-100 text-amber-900 border border-amber-300"
                                : "bg-slate-100 text-slate-800 border border-slate-300"
                            }`}
                          >
                            {log.mode || "manual"}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-2.5 text-xs">
                          <div className="font-semibold">{log.actorName || "System"}</div>
                          {log.actorRole && (
                            <div className="text-[11px] text-muted-foreground">{log.actorRole}</div>
                          )}
                        </TableCell>
                        <TableCell className="py-2.5 text-xs max-w-[360px]">
                          <div>{log.details || "—"}</div>
                          {log.note && (
                            <div className="text-[11px] text-muted-foreground mt-0.5">Note: {log.note}</div>
                          )}
                        </TableCell>
                      </TableRow>
                    ));
                  })()}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
