"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getStatusPresentation } from "@/lib/status-presentation";
import type { Project } from "@/lib/data";

export const PROJECT_STATUSES = ["BACKLOG", "PENDING", "IN PROGRESS", "TESTING", "COMPLETED", "CANCELLED"];

type Props = {
  projects: any[];
  clientName: (p: any) => string;
  onEdit: (p: Project) => void;
};

const idOf = (p: any) => String(p._id ?? p.id);
const date = (d: any) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "No date");
const late = (p: any) => p.deliveryDate && p.status !== "COMPLETED" && p.status !== "CANCELLED" && new Date(p.deliveryDate) < new Date();

function ProjectCard({ p, clientName, onEdit, children }: { p: any; clientName: Props["clientName"]; onEdit: Props["onEdit"]; children?: React.ReactNode }) {
  return (
    <div className="space-y-2 border-2 border-black bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/projects/${idOf(p)}`} className="min-w-0 text-sm font-bold hover:underline">
          {p.title}
        </Link>
        <button type="button" aria-label={`Edit ${p.title}`} onClick={() => onEdit(p)} className="p-1 hover:bg-[#024BAB]/10">
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </div>
      <p className="text-xs text-muted-foreground">{clientName(p)}</p>
      <div className="flex items-center gap-2">
        <Progress value={p.progress ?? 0} className="h-1.5 flex-1" />
        <span className="text-[10px] font-bold">{p.progress ?? 0}%</span>
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className={late(p) ? "font-bold text-red-600" : "text-muted-foreground"}>{date(p.deliveryDate)}</span>
        <span className="font-bold">₹{(p.amount ?? 0).toLocaleString("en-IN")}</span>
      </div>
      {children}
    </div>
  );
}

export function ProjectBoard({ projects, clientName, onEdit, onStatus }: Props & { onStatus: (id: string, status: string) => void }) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {PROJECT_STATUSES.map((status) => {
        const items = projects.filter((p) => (p.status || "BACKLOG") === status);
        return (
          <div
            key={status}
            className="w-72 shrink-0 border-2 border-black bg-muted/40"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const id = e.dataTransfer.getData("text/plain");
              const moved = projects.find((p) => idOf(p) === id);
              if (moved && (moved.status || "BACKLOG") !== status) onStatus(id, status);
            }}
          >
            <div className="flex justify-between border-b-2 border-black bg-white px-3 py-2 text-xs font-bold uppercase tracking-wider">
              {getStatusPresentation(status).label}
              <span>{items.length}</span>
            </div>
            <div className="min-h-[160px] space-y-2 p-2">
              {items.map((p) => (
                <div key={idOf(p)} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", idOf(p))} className="cursor-grab">
                  <ProjectCard p={p} clientName={clientName} onEdit={onEdit}>
                    {/* touch screens have no drag and drop */}
                    <select
                      aria-label={`Status of ${p.title}`}
                      value={p.status || "BACKLOG"}
                      onChange={(e) => onStatus(idOf(p), e.target.value)}
                      className="w-full border border-black/30 bg-white text-xs md:hidden"
                    >
                      {PROJECT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {getStatusPresentation(s).label}
                        </option>
                      ))}
                    </select>
                  </ProjectCard>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ProjectCards({ projects, clientName, onEdit }: Props) {
  if (!projects.length) return <p className="border-2 border-black bg-white p-8 text-center text-muted-foreground">No projects to show.</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {projects.map((p) => (
        <ProjectCard key={idOf(p)} p={p} clientName={clientName} onEdit={onEdit}>
          <p className="text-[11px] font-bold uppercase text-[#024BAB]">{getStatusPresentation(p.status || "BACKLOG").label}</p>
        </ProjectCard>
      ))}
    </div>
  );
}

/** Month grid of delivery dates. */
export function ProjectCalendar({ projects }: { projects: any[] }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const dueOn = (day: number) => {
    const key = new Date(month.getFullYear(), month.getMonth(), day).toDateString();
    return projects.filter((p) => p.deliveryDate && new Date(p.deliveryDate).toDateString() === key);
  };

  return (
    <div className="border-2 border-black bg-white">
      <div className="flex items-center justify-between border-b-2 border-black p-2">
        <Button variant="outline" size="sm" aria-label="Previous month" onClick={() => move(-1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <p className="font-bold">{month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
        <Button variant="outline" size="sm" aria-label="Next month" onClick={() => move(1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-7">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="border-b border-black/20 p-1 text-center text-[11px] font-bold uppercase">
            {d}
          </div>
        ))}
        {Array.from({ length: month.getDay() }, (_, i) => (
          <div key={`blank-${i}`} className="border-b border-r border-black/10" />
        ))}
        {Array.from({ length: days }, (_, i) => (
          <div key={i} className="min-h-[90px] space-y-1 border-b border-r border-black/10 p-1">
            <p className="text-xs text-muted-foreground">{i + 1}</p>
            {dueOn(i + 1).map((p) => (
              <Link key={idOf(p)} href={`/projects/${idOf(p)}`} title={p.title} className={`block truncate px-1 text-[11px] font-bold text-white ${late(p) ? "bg-red-600" : p.status === "COMPLETED" ? "bg-green-600" : "bg-[#024BAB]"}`}>
                {p.title}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
