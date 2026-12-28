"use client";

import { CardListSkeleton } from "@/components/ui/skeletons";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, ChevronRight } from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";

const STAGES = ["Confirmed", "Development", "Testing", "Delivered"];
const stageOf = (p: any) => {
  const s = String(p.status || "").toUpperCase();
  return s === "COMPLETED" ? 3 : s === "TESTING" || p.testStatus === "APPROVED" ? 2 : s === "IN PROGRESS" ? 1 : 0;
};

/** Every project of this client, each opening its full page (stage, payments, testing, files). */
export default function ClientProjectsPage() {
  const [projects, setProjects] = useState<any[] | null>(null);

  useEffect(() => {
    apiFetch("/api/projects")
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => setProjects(Array.isArray(rows) ? rows : []))
      .catch(() => setProjects([]));
  }, []);

  return (
    <div className="max-w-4xl space-y-6 font-headline">
      <div>
        <h1 className="text-4xl font-black tracking-tighter">My Projects</h1>
        <p className="text-muted-foreground mt-1">Open a project to see its stage, payments, testing and files.</p>
      </div>

      {projects === null ? (
        <CardListSkeleton />
      ) : projects.length === 0 ? (
        <div className="border-2 border-black bg-white p-8 text-center text-muted-foreground">No projects yet.</div>
      ) : (
        <div className="space-y-3">
          {projects.map((p) => {
            const id = String(p._id ?? p.id);
            const stage = stageOf(p);
            return (
              <Link
                key={id}
                href={`/client-portal/projects/${id}`}
                className="group flex items-center gap-4 border-2 border-black bg-white p-4 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] transition-transform hover:-translate-y-0.5"
              >
                <div className="h-8 w-8 shrink-0 grid place-items-center !rounded-full border-2 border-black bg-primary text-primary-foreground">
                  <Briefcase className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-black truncate">{p.title || "Untitled project"}</p>
                    <span className="text-xs font-bold border-2 border-black px-2 py-0.5">{STAGES[stage]}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    {p.deliveryDate && <span>Delivery: {new Date(p.deliveryDate).toLocaleDateString("en-IN")}</span>}
                    {p.amount != null && <span>₹{Number(p.amount).toLocaleString("en-IN")}</span>}
                  </div>
                  {typeof p.progress === "number" && (
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 max-w-xs bg-muted border border-black overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, p.progress))}%` }} />
                      </div>
                      <span className="text-xs font-bold">{p.progress}%</span>
                    </div>
                  )}
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
