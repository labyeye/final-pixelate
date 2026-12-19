"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api-fetch";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { ProjectFiles } from "@/components/projects/project-files";
import { ProjectReview } from "@/components/projects/project-review";
import { ProjectMilestones } from "@/components/projects/project-milestones";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  History,
  ListChecks,
  Loader2,
  RefreshCw,
  Sparkles,
  User,
} from "lucide-react";

interface FlowStep {
  key: string;
  stage: "Intake" | "Kickoff" | "Execution" | "Delivery";
  label: string;
  description: string;
  href?: string;
  hrefLabel?: string;
  state: {
    completed: boolean;
    mode: "manual" | "auto";
    manualOverride?: boolean;
    completedAt?: string;
    completedByName?: string;
    note?: string;
  };
  autoSignal: {
    detected: boolean;
    reason: string;
  };
}

interface ActionLog {
  _id: string;
  action: string;
  stage?: string;
  stepKey?: string;
  stepLabel?: string;
  mode: "manual" | "auto" | "system";
  actorName?: string;
  actorEmail?: string;
  actorRole?: string;
  details?: string;
  note?: string;
  before?: unknown;
  after?: unknown;
  createdAt: string;
}

const STAGE_ACCENT: Record<string, string> = {
  Intake: "bg-blue-50 border-blue-600 text-blue-900",
  Kickoff: "bg-orange-50 border-orange-500 text-orange-900",
  Execution: "bg-purple-50 border-purple-600 text-purple-900",
  Delivery: "bg-green-50 border-green-600 text-green-900",
};

const ACTION_BADGE: Record<string, string> = {
  project_created: "bg-blue-100 text-blue-800 border-blue-400",
  project_updated: "bg-slate-100 text-slate-800 border-slate-400",
  project_deleted: "bg-red-100 text-red-800 border-red-400",
  step_checked: "bg-green-100 text-green-800 border-green-500",
  step_unchecked: "bg-amber-100 text-amber-800 border-amber-500",
  step_auto_completed: "bg-emerald-100 text-emerald-900 border-emerald-500",
  step_note_updated: "bg-indigo-100 text-indigo-800 border-indigo-400",
  status_changed: "bg-purple-100 text-purple-800 border-purple-500",
};

export default function ProjectFlowPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const projectId = String(params.id || "");

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [busyStep, setBusyStep] = useState<string | null>(null);
  const [project, setProject] = useState<any>(null);
  const [stages, setStages] = useState<string[]>([]);
  const [steps, setSteps] = useState<FlowStep[]>([]);
  const [logs, setLogs] = useState<ActionLog[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [totalSteps, setTotalSteps] = useState(14);
  const [progress, setProgress] = useState(0);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const applyResponse = useCallback((data: any) => {
    setProject(data.project);
    setStages(data.stages || ["Intake", "Kickoff", "Execution", "Delivery"]);
    setSteps(data.steps || []);
    setLogs(data.logs || []);
    setCompletedCount(data.completedCount ?? 0);
    setTotalSteps(data.totalSteps ?? 14);
    setProgress(data.progress ?? 0);
    const notes: Record<string, string> = {};
    for (const s of data.steps || []) {
      notes[s.key] = s.state?.note || "";
    }
    setNoteDrafts(notes);
  }, []);

  const loadFlow = useCallback(async () => {
    if (!projectId) return;
    try {
      const res = await apiFetch(`/api/projects/${projectId}/flow`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load project flow");
      applyResponse(data);
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [projectId, applyResponse, toast]);

  useEffect(() => {
    loadFlow();
  }, [loadFlow]);

  const toggleStep = async (step: FlowStep, nextChecked: boolean) => {
    setBusyStep(step.key);
    try {
      const res = await apiFetch(`/api/projects/${projectId}/flow`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stepKey: step.key, completed: nextChecked }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      applyResponse(data);
    } catch (e: any) {
      toast({ title: "Update failed", description: e.message, variant: "destructive" });
    } finally {
      setBusyStep(null);
    }
  };

  const saveNote = async (step: FlowStep) => {
    setBusyStep(step.key);
    try {
      const res = await apiFetch(`/api/projects/${projectId}/flow`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stepKey: step.key, note: noteDrafts[step.key] ?? "" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save note");
      applyResponse(data);
      toast({ title: "Note saved", description: `Saved note for ${step.label}` });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setBusyStep(null);
    }
  };

  const changeStatus = async (status: string) => {
    setSyncing(true);
    try {
      const res = await apiFetch(`/api/projects/${projectId}/flow`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");
      applyResponse(data);
      toast({ title: "Status updated", description: `Project marked ${status}` });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSyncing(false);
    }
  };

  const syncAutoChecks = async () => {
    setSyncing(true);
    try {
      const res = await apiFetch(`/api/projects/${projectId}/flow`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ syncOnly: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sync failed");
      applyResponse(data);
      toast({ title: "Auto-sync complete", description: "Checked all linked CRM milestones and documents." });
    } catch (e: any) {
      toast({ title: "Sync failed", description: e.message, variant: "destructive" });
    } finally {
      setSyncing(false);
    }
  };

  const groupedStages = useMemo(() => {
    return stages.map((st) => ({
      stage: st,
      items: steps.filter((s) => s.stage === st),
    }));
  }, [stages, steps]);

  if (loading) {
    return (
      <div className="p-10 flex items-center justify-center gap-2 text-muted-foreground font-bold">
        <Loader2 className="w-5 h-5 animate-spin" />
        Loading project flow...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-8 space-y-4">
        <Button variant="outline" className="border-2 border-black font-bold" onClick={() => router.push("/projects")}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Projects
        </Button>
        <p className="font-bold text-destructive">Project not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-headline">
      <ProjectMilestones projectId={String(project._id ?? project.id)} />
      <ProjectReview project={project} />
      <ProjectFiles projectId={String(project._id ?? project.id)} />
      {/* Header */}
      <div className="border-2 border-black bg-white p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <button
              onClick={() => router.push("/projects")}
              className="inline-flex items-center text-xs font-black uppercase tracking-wide text-muted-foreground hover:text-black"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> All Projects
            </button>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {project.title || "Untitled Project"}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground font-semibold">
              <span className="inline-flex items-center gap-1">
                <User className="w-3.5 h-3.5" />
                {project.clientName || "No client"}
              </span>
              {project.amount != null && (
                <span>· ₹{Number(project.amount || 0).toLocaleString("en-IN")}</span>
              )}
              {project.deliveryDate && (
                <span>
                  · Target Delivery:{" "}
                  {new Date(project.deliveryDate).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={String(project.status || "BACKLOG").toUpperCase()}
              onValueChange={changeStatus}
              disabled={syncing}
            >
              <SelectTrigger className="w-40 border-2 border-black font-bold h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="BACKLOG">Backlog</SelectItem>
                <SelectItem value="IN PROGRESS">In Progress</SelectItem>
                <SelectItem value="TESTING">Testing</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              className="border-2 border-black font-bold h-9 gap-1.5"
              onClick={syncAutoChecks}
              disabled={syncing}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
              Sync Auto-Checks
            </Button>
          </div>
        </div>

        {/* Overall Progress */}
        <div className="space-y-1.5 pt-2 border-t border-black/10">
          <div className="flex items-center justify-between text-xs font-black uppercase tracking-wide">
            <span>
              Agency Delivery Flow: {completedCount} / {totalSteps} Steps Completed
            </span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} className="h-3 border border-black" />
        </div>
      </div>

      <Tabs defaultValue="flow" className="space-y-4">
        <TabsList className="border-2 border-black bg-white p-1 h-auto">
          <TabsTrigger value="flow" className="font-black text-xs uppercase gap-1.5 data-[state=active]:bg-black data-[state=active]:text-white">
            <ListChecks className="w-4 h-4" />
            Lifecycle Checklist ({completedCount}/{totalSteps})
          </TabsTrigger>
          <TabsTrigger value="logs" className="font-black text-xs uppercase gap-1.5 data-[state=active]:bg-black data-[state=active]:text-white">
            <History className="w-4 h-4" />
            Backend Action Logs ({logs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="flow" className="space-y-5">
          {groupedStages.map(({ stage, items }) => {
            const stageDone = items.filter((i) => i.state.completed).length;
            return (
              <div key={stage} className="border-2 border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
                <div className={`px-4 py-2.5 border-b-2 border-black flex items-center justify-between ${STAGE_ACCENT[stage] || ""}`}>
                  <span className="font-black text-sm uppercase tracking-wider">
                    {stage} Stage
                  </span>
                  <Badge variant="outline" className="border-black bg-white font-black text-xs">
                    {stageDone} / {items.length}
                  </Badge>
                </div>

                <div className="divide-y divide-black/10">
                  {items.map((step) => {
                    const checked = !!step.state.completed;
                    const isBusy = busyStep === step.key;
                    const noteChanged = (noteDrafts[step.key] ?? "") !== (step.state.note ?? "");
                    return (
                      <div
                        key={step.key}
                        className={`p-4 transition-colors ${checked ? "bg-green-50/40" : "bg-white"}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="pt-0.5">
                            {isBusy ? (
                              <Loader2 className="w-5 h-5 animate-spin text-primary" />
                            ) : (
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(v) => toggleStep(step, Boolean(v))}
                                className="h-5 w-5 border-2 border-black data-[state=checked]:bg-green-600 data-[state=checked]:border-green-700"
                              />
                            )}
                          </div>

                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`font-black text-sm ${checked ? "line-through text-muted-foreground" : ""}`}>
                                {step.label}
                              </span>
                              {checked && (
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] font-black uppercase ${
                                    step.state.mode === "auto"
                                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                                      : "border-black bg-neutral-100 text-black"
                                  }`}
                                >
                                  {step.state.mode === "auto" && <Sparkles className="w-2.5 h-2.5 mr-1" />}
                                  {step.state.mode}
                                </Badge>
                              )}
                              {step.autoSignal?.detected && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                                  <CheckCircle2 className="w-3 h-3" />
                                  {step.autoSignal.reason}
                                </span>
                              )}
                              {!step.autoSignal?.detected && step.autoSignal?.reason && !checked && (
                                <span className="text-[11px] font-medium text-muted-foreground">
                                  · {step.autoSignal.reason}
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-muted-foreground">{step.description}</p>

                            {checked && (step.state.completedAt || step.state.completedByName) && (
                              <p className="text-[11px] font-semibold text-green-800">
                                Completed {step.state.completedByName ? `by ${step.state.completedByName}` : ""}{" "}
                                {step.state.completedAt
                                  ? `on ${new Date(step.state.completedAt).toLocaleString("en-IN")}`
                                  : ""}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <Input
                                value={noteDrafts[step.key] ?? ""}
                                onChange={(e) =>
                                  setNoteDrafts((prev) => ({ ...prev, [step.key]: e.target.value }))
                                }
                                placeholder="Add step note / proof link..."
                                className="h-7 text-xs border-black/30 max-w-sm bg-white"
                              />
                              {noteChanged && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs border-black font-bold"
                                  onClick={() => saveNote(step)}
                                  disabled={isBusy}
                                >
                                  Save Note
                                </Button>
                              )}
                              {step.href && (
                                <Link
                                  href={step.href}
                                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline ml-auto"
                                >
                                  {step.hrefLabel || "Open"}
                                  <ExternalLink className="w-3 h-3" />
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </TabsContent>

        <TabsContent value="logs">
          <div className="border-2 border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
            <div className="px-4 py-3 border-b-2 border-black flex items-center justify-between bg-neutral-50">
              <div>
                <h2 className="font-black text-sm uppercase">Project Backend Action Log</h2>
                <p className="text-xs text-muted-foreground font-medium">
                  Every tick, untick, auto-sync, note, and status change recorded in MongoDB (`project_action_logs` &amp; `audit_logs`)
                </p>
              </div>
              <Button variant="outline" size="sm" className="border-2 border-black font-bold" onClick={loadFlow}>
                <RefreshCw className="w-3.5 h-3.5 mr-1" /> Refresh
              </Button>
            </div>
            <div className="divide-y divide-black/10 max-h-[65vh] overflow-y-auto">
              {logs.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted-foreground font-semibold">
                  No action logs recorded yet for this project.
                </p>
              ) : (
                logs.map((log) => (
                  <div key={log._id} className="p-4 text-sm space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-black uppercase border ${
                            ACTION_BADGE[log.action] || "bg-gray-100 text-gray-800 border-gray-400"
                          }`}
                        >
                          {log.action.replace(/_/g, " ")}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] font-bold uppercase border-black/30">
                          {log.mode}
                        </Badge>
                        {log.stage && (
                          <span className="text-xs font-bold text-muted-foreground">[{log.stage}]</span>
                        )}
                        <span className="font-bold text-xs">
                          by {log.actorName || "System"}
                          {log.actorRole ? ` (${log.actorRole})` : ""}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground font-mono">
                        {new Date(log.createdAt).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-foreground">{log.details || log.stepLabel}</p>
                    {log.note && (
                      <p className="text-xs text-blue-800 font-semibold">Note: {log.note}</p>
                    )}
                    {Boolean(log.before || log.after) && (
                      <details className="text-xs text-muted-foreground">
                        <summary className="cursor-pointer font-semibold hover:text-black">
                          Payload diff
                        </summary>
                        <pre className="mt-1 p-2 bg-neutral-50 border border-black/10 overflow-x-auto text-[11px]">
                          {JSON.stringify({ before: log.before, after: log.after }, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
