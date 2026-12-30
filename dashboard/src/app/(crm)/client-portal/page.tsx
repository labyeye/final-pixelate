"use client";

import { CardListSkeleton } from "@/components/ui/skeletons";
import { apiFetch } from "@/lib/api-fetch";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Briefcase,
  FileText,
  LogOut,
  User,
  Instagram,
  Facebook,
  Check,
  X,
  Eye,
  Share2,
} from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { ProjectReview } from "@/components/projects/project-review";
import { ProofUpload } from "@/components/payments/proof-upload";
import { InvoicePdfButton } from "@/components/client/invoice-pdf-button";
import { trendOf } from "@/lib/trend";

export default function ClientPortalPage() {
  const { user, logout } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [nextShoot, setNextShoot] = useState<any>(null);
  useEffect(() => {
    if (user?.role !== "client") return;
    const now = new Date().toLocaleDateString("en-CA");
    apiFetch("/api/my/shoots")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setNextShoot((d?.shoots || []).filter((s: any) => s.date >= now && !["completed", "cancelled"].includes(s.status)).sort((a: any, b: any) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))[0] || null))
      .catch(() => {});
  }, [user]);
  useEffect(() => {
    if (!user || user.role !== "client") return;
    const token =
      typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    (async () => {
      try {
        const [projRes, invRes] = await Promise.all([
          apiFetch("/api/projects", { headers }),
          apiFetch("/api/invoices", { headers }),
        ]);
        const allProjects = projRes.ok ? await projRes.json() : [];
        const allInvoices = invRes.ok ? await invRes.json() : [];

        const cid = user.clientId;
        const myProjects = allProjects.filter(
          (p: any) => cid && String(p.clientId) === String(cid),
        );
        const myInvoices = allInvoices.filter(
          (i: any) => cid && String(i.clientId) === String(cid),
        );
        setProjects(myProjects);
        setInvoices(myInvoices);
      } catch (e) {
        console.error("Failed to load client portal data", e);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  if (!user) return null;

  if (user.role !== "client") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
          </CardHeader>
          <CardContent>
            <p>This page is only accessible to clients.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-headline">
      {}
      <header className="border-b-2 border-black bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/assets/images/logo-transparent.png"
              alt="Logo"
              className="w-10 h-10"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
            <div>
              <h1 className="text-2xl font-black tracking-tighter">
                PIXELATE NEST
              </h1>
              <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
                Client Portal
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9 border-2 border-black rounded-lg">
              <AvatarFallback className="rounded-lg bg-primary text-primary-foreground font-black text-sm">
                {user.name?.charAt(0).toUpperCase() ?? "C"}
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block text-right">
              <p className="text-sm font-bold leading-none">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={logout}
              className="border-2 border-black ml-2"
            >
              <LogOut className="w-4 h-4 mr-1" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 space-y-10">
        {}
        <section>
          <h2 className="text-4xl font-black tracking-tighter">
            Welcome, {user.name?.split(" ")[0]}!
          </h2>
          <p className="text-muted-foreground mt-1">
            Here's an overview of your projects and invoices.
          </p>
        </section>

        {nextShoot && (
          <Link href="/client/shoots" className="block border-2 border-black bg-white p-4 hover:bg-muted/40">
            <p className="text-sm font-bold text-muted-foreground">Your next shoot</p>
            <p className="text-xl font-black">
              {new Date(`${nextShoot.date}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" })}
              {nextShoot.startTime && `, ${nextShoot.startTime}`}
            </p>
            <p className="text-sm">
              {[nextShoot.title, nextShoot.venue].filter(Boolean).join(" · ")}
              {nextShoot.status === "pending" && " · Date not confirmed yet"}
            </p>
          </Link>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <StatCard loading={loading} icon={Briefcase} label="TOTAL PROJECTS" value={projects.length} trend={trendOf(projects)} sub="assigned to you" iconVariant="primary" />
          <StatCard loading={loading} icon={FileText} label="TOTAL INVOICES" value={invoices.length} trend={trendOf(invoices)} sub="all invoices" iconVariant="secondary" />
        </div>

        {/* Projects */}
        <section className="space-y-4">
          <h3 className="text-2xl font-black tracking-tighter flex items-center gap-2">
            <Briefcase className="w-5 h-5" /> Projects
          </h3>
          {loading ? (
            <CardListSkeleton count={3} />
          ) : projects.length === 0 ? (
            <Card className="border-2 border-black">
              <CardContent className="py-8 text-center text-muted-foreground">
                No projects yet.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {projects.map((p) => (
                <Card
                  key={String(p._id ?? p.id)}
                  className="border-2 border-black"
                >
                  <CardContent className="py-4 flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <Link href={`/client-portal/projects/${p._id ?? p.id}`} className="font-bold text-base truncate block underline">{p.title}</Link>
                      {p.deliveryDate && (
                        <p className="text-sm text-muted-foreground">
                          Delivery:{" "}
                          {new Date(p.deliveryDate).toLocaleDateString("en-IN")}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {typeof p.progress === "number" && (
                        <div className="text-right">
                          <p className="text-sm font-bold">{p.progress}%</p>
                          <div className="h-2 w-24 bg-muted rounded-full border border-black overflow-hidden">
                            <div
                              className="h-full bg-primary transition-all"
                              style={{ width: `${p.progress}%` }}
                            />
                          </div>
                        </div>
                      )}
                      {p.amount != null && (
                        <Badge
                          variant="outline"
                          className="border-black font-bold"
                        >
                          ₹{Number(p.amount).toLocaleString("en-IN")}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                  <ProjectReview project={p} client />
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Invoices */}
        <section className="space-y-4">
          <h3 className="text-2xl font-black tracking-tighter flex items-center gap-2">
            <FileText className="w-5 h-5" /> Invoices
          </h3>
          {loading ? (
            <CardListSkeleton count={3} />
          ) : invoices.length === 0 ? (
            <Card className="border-2 border-black">
              <CardContent className="py-8 text-center text-muted-foreground">
                No invoices yet.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {invoices.map((inv) => (
                <Card
                  key={String(inv._id ?? inv.id)}
                  className="border-2 border-black"
                >
                  <CardContent className="py-4 flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-base">
                        {inv.title || inv.invoiceNo || "Invoice"}
                      </p>
                      {inv.invoiceNo && inv.title && (
                        <p className="text-sm text-muted-foreground">
                          {inv.invoiceNo}
                        </p>
                      )}
                      {inv.dueDate && (
                        <p className="text-sm text-muted-foreground">
                          Due:{" "}
                          {new Date(inv.dueDate).toLocaleDateString("en-IN")}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0 flex-wrap justify-end">
                      <ProofUpload invoice={inv} />
                      {inv.amount != null && (
                        <Badge
                          variant="outline"
                          className="border-black font-bold"
                        >
                          ₹{Number(inv.amount).toLocaleString("en-IN")}
                        </Badge>
                      )}
                      {inv.status && (
                        <Badge
                          className={
                            String(inv.status).toUpperCase() === "PAID"
                              ? "bg-green-500 text-white border-green-700"
                              : String(inv.status).toUpperCase() === "OVERDUE"
                                ? "bg-red-500 text-white border-red-700"
                                : "border-black"
                          }
                          variant="outline"
                        >
                          {inv.status}
                        </Badge>
                      )}
                      <InvoicePdfButton invoice={inv} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
