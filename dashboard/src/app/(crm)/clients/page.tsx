"use client";

import { useToast } from "@/hooks/use-toast";
import { optimisticRemove } from "@/lib/optimistic";
import { searchText, useSearch } from "@/hooks/use-search";
import { TableRowsSkeleton, CardListSkeleton } from "@/components/ui/skeletons";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ExportMenu, FilterMenu } from "@/components/ui/toolbar-menus";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/api-fetch";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import type { Client } from "@/lib/data";
import { clientStatusColors, clientStatuses } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Eye,
  Pencil,
  Trash2,
  ShieldCheck,
  Search,
  Filter,
  X,
  Download,
  ChevronRight,
  Users,
  UserCheck,
  TrendingUp,
  UserX,
  Plus,
} from "lucide-react";
import { AddClientDialog } from "@/components/clients/add-client-dialog";
import Link from "next/link";
import { ClientLogo } from "@/components/clients/client-logo";
import { StatCard } from "@/components/ui/stat-card";

function SuccessModal({ message }: { message: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white border-4 border-black rounded-2xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] px-10 py-8 flex flex-col items-center gap-4 animate-in zoom-in-90 duration-200">
        <div className="relative flex items-center justify-center">
          <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
            <circle
              cx="36"
              cy="36"
              r="34"
              stroke="black"
              strokeWidth="4"
              fill="#22c55e"
            />
            <polyline
              points="20,37 31,48 52,26"
              fill="none"
              stroke="white"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                strokeDasharray: 50,
                strokeDashoffset: 0,
                animation: "draw-check 0.4s ease forwards",
              }}
            />
          </svg>
          <style>{`@keyframes draw-check { from { stroke-dashoffset: 50; } to { stroke-dashoffset: 0; } }`}</style>
        </div>
        <p className="text-xl font-black tracking-tight text-center">
          {message}
        </p>
      </div>
    </div>
  );
}

export default function ClientsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [clients, setClients] = useState<Client[]>([]);
  const [ready, setReady] = useState(false); // first load finished
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("");

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 8000);
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await apiFetch("/api/clients");
        if (!res.ok) throw new Error(`Failed: ${res.status}`);
        const items = await res.json();
        if (mounted) setClients(items as Client[]);
      } catch (err) {
        console.error("Failed to load clients", err);
      } finally {
        if (mounted) setReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    clients.forEach((c) => (c.tags || []).forEach((t) => tagSet.add(t)));
    return Array.from(tagSet).sort();
  }, [clients]);

  const found = useSearch(clients, (c) => searchText(c.name, c.email, c.phone, c.city, c.state, c.gstNumber), search);
  const filtered = useMemo(
    () =>
      found.filter(
        (c) => (!statusFilter || (c.status || "active") === statusFilter) && (!tagFilter || (c.tags || []).includes(tagFilter)),
      ),
    [found, statusFilter, tagFilter],
  );

  const active = clients.filter(
    (c) => (c.status || "active") === "active",
  ).length;
  const inactive = clients.filter((c) => c.status === "inactive").length;
  const prospect = clients.filter((c) => c.status === "prospect").length;
  const churned = clients.filter((c) => c.status === "churned").length;

  const handleAddClient = async (newClientData: Omit<Client, "id" | "_id">) => {
    try {
      const res = await apiFetch("/api/clients", {
        method: "POST",
        body: JSON.stringify(newClientData),
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error(`Failed: ${res.status}`);
      const newClient = await res.json();
      setClients((prev) => [...prev, newClient as Client]);
      showSuccess(["Client created!", (newClient as any).welcome].filter(Boolean).join(" "));
    } catch (err) {
      console.error("Failed to add client", err);
      throw err;
    }
  };

  const handleDeleteClient = async (client: Client) => {
    if (!window.confirm(`Delete "${client.name}"?`)) return;
    try {
      const id = client._id ?? client.id;
      await optimisticRemove(setClients, (c) => (c._id ?? c.id) === id, () => apiFetch(`/api/clients/${id}`, { method: "DELETE" }));
    } catch (err) {
      console.error("Failed to delete client", err);
      toast({ title: "Client not deleted", description: err instanceof Error ? err.message : undefined, variant: "destructive" });
    }
  };

  const handleSaveClient = async (
    id: string | number,
    update: Partial<Client>,
  ) => {
    try {
      const res = await apiFetch(`/api/clients/${id}`, {
        method: "PUT",
        body: JSON.stringify(update),
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error(`Failed: ${res.status}`);
      const updated = await res.json();
      setClients((prev) =>
        prev.map((c) => ((c._id ?? c.id) === id ? updated : c)),
      );
      showSuccess("Changes saved!");
    } catch (err) {
      console.error("Failed to save client", err);
      throw err;
    }
  };

  function exportCSV() {
    const rows = [
      [
        "Name",
        "Email",
        "Phone",
        "City",
        "State",
        "Status",
        "Industry",
        "Tags",
        "GST",
        "Portal",
      ],
      ...filtered.map((c) => [
        c.name,
        c.email || "",
        c.phone || "",
        c.city || "",
        c.state || "",
        c.status || "active",
        c.industry || "",
        (c.tags || []).join("; "),
        c.hasGst ? c.gstNumber || "yes" : "no",
        c.userId ? "active" : "none",
      ]),
    ];
    const csv = rows
      .map((r) =>
        r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "clients.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasFilters = search || statusFilter || tagFilter;
  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setTagFilter("");
  };

  return (
    <div className="space-y-6 font-headline">
      {successMessage && <SuccessModal message={successMessage} />}

      {}
      <header className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Clients</h1>
          <p className="text-muted-foreground text-lg">
            {ready ? `${filtered.length} of ${clients.length} clients` : "Your client list"}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Active", value: active, icon: UserCheck, sub: `${clients.length} total`, filter: "active" },
          { label: "Prospect", value: prospect, icon: TrendingUp, sub: "in pipeline", filter: "prospect" },
          { label: "Inactive", value: inactive, icon: Users, sub: "paused", filter: "inactive" },
          { label: "Churned", value: churned, icon: UserX, sub: "lost", filter: "churned" },
        ].map(({ label, value, icon, sub, filter }, i) => (
          <button key={label} onClick={() => setStatusFilter(statusFilter === filter ? "" : filter)} className="text-left">
            <StatCard
              icon={icon}
              label={label}
              value={value}
              sub={sub}
              loading={!ready}
              iconVariant={i % 2 === 0 ? "primary" : "secondary"}
              className={statusFilter === filter ? "ring-2 ring-black" : ""}
            />
          </button>
        ))}
      </div>

      {}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px] w-full sm:w-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search name, email, phone, city, GSTIN…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 border-2 border-black"
          />
        </div>
        <FilterMenu count={[statusFilter, tagFilter].filter(Boolean).length} onClear={clearFilters}>
            <div className="space-y-1">
              <Label>Status</Label>
              <Select value={statusFilter || "all"} onValueChange={(v) => setStatusFilter(v === "all" ? "" : v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {clientStatuses.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {allTags.length > 0 && (
            <div className="space-y-1">
              <Label>Tag</Label>
              <Select value={tagFilter || "all"} onValueChange={(v) => setTagFilter(v === "all" ? "" : v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All tags</SelectItem>
                  {allTags.map((t) => <SelectItem key={t} value={t}>#{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            )}
        </FilterMenu>
          <AddClientDialog
            isOpen={isDialogOpen}
            setIsOpen={setIsDialogOpen}
            onAddClient={handleAddClient}
          >
            <Button>
              <Plus className="w-4 h-4 mr-1" /> Add Client
            </Button>
          </AddClientDialog>
          {}
          <AddClientDialog
            isOpen={isEditDialogOpen}
            setIsOpen={setIsEditDialogOpen}
            initialValues={editingClient ?? undefined}
            onSave={handleSaveClient}
          >
            <div />
          </AddClientDialog>
        <ExportMenu items={[{ label: "Excel (CSV)", onClick: exportCSV }]} />
      </div>

      {}
      <div className="hidden md:block border-2 border-black bg-white overflow-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-black bg-[#024BAB]/5">
              {["Client", "Contact", "Location", "Status", "Tags", "Portal", "GST", ...(user?.role === "admin" ? ["Created by"] : []), "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-bold text-black uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!ready && <TableRowsSkeleton cols={user?.role === "admin" ? 9 : 8} />}
            {ready && filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="text-center py-12 text-muted-foreground">No clients match your filters.</td>
              </tr>
            )}
            {filtered.map((c, i) => {
              const cid = String(c._id ?? c.id);
              const statusColor = clientStatusColors[c.status || "active"] || "bg-green-100 text-green-700";
              const iconButton = "p-1.5 border-2 border-transparent hover:border-black hover:bg-[#024BAB]/10 transition-colors";
              return (
                <tr
                  key={cid}
                  className={`border-b border-black/10 hover:bg-[#024BAB]/5 transition-colors cursor-pointer ${i % 2 ? "bg-[#F8FAFF]" : ""}`}
                  onClick={() => router.push(`/clients/${cid}`)}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <ClientLogo client={c} onSave={(logo) => handleSaveClient(c._id ?? c.id!, { logo })} />
                      <div>
                        <p className="font-bold text-black">{c.name}</p>
                        {c.industry && <p className="text-xs text-muted-foreground">{c.industry}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {c.email && <div className="text-xs text-black">{c.email}</div>}
                    {c.phone && <div className="text-xs text-muted-foreground">{c.phone}</div>}
                  </td>
                  <td className="px-4 py-3 text-black text-xs">{[c.city, c.state].filter(Boolean).join(", ") || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[10px] font-bold capitalize px-2 py-0.5 border-2 ${statusColor}`}>{c.status || "active"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(c.tags || []).slice(0, 3).map((tag) => (
                        <span key={tag} className="text-[10px] px-1.5 py-0.5 bg-purple-50 text-purple-700 border border-purple-200">#{tag}</span>
                      ))}
                      {(c.tags || []).length > 3 && <span className="text-xs text-muted-foreground">+{(c.tags || []).length - 3}</span>}
                      {!(c.tags || []).length && <span className="text-muted-foreground">—</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {c.userId ? (
                      <span className="flex items-center gap-1 text-green-600 font-bold"><ShieldCheck className="w-3.5 h-3.5" /> Active</span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">{c.hasGst ? <Badge>Registered</Badge> : <Badge variant="secondary">Not Registered</Badge>}</td>
                  {user?.role === "admin" && <td className="px-4 py-3 text-xs text-muted-foreground">{(c as any).createdByName || "—"}</td>}
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1">
                      <button className={iconButton} title="View" onClick={() => router.push(`/clients/${cid}`)}><Eye className="w-3.5 h-3.5" /></button>
                      <button className={iconButton} title="Edit" onClick={() => { setEditingClient(c); setIsEditDialogOpen(true); }}><Pencil className="w-3.5 h-3.5" /></button>
                      <button className={iconButton} title="Delete" onClick={() => handleDeleteClient(c)}><Trash2 className="w-3.5 h-3.5 text-red-600" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {!ready && <CardListSkeleton />}
        {ready && filtered.length === 0 && (
          <div className="border-2 border-black p-8 text-center text-muted-foreground font-bold">No clients match your filters.</div>
        )}
        {filtered.map((c) => {
          const cid = String(c._id ?? c.id);
          const statusColor = clientStatusColors[c.status || "active"] || "bg-green-100 text-green-700";
          return (
            <div key={cid} className="border-2 border-black bg-white cursor-pointer" onClick={() => router.push(`/clients/${cid}`)}>
              <div className="divide-y divide-gray-100">
                <div className="px-3 py-2">
                  <div className="font-black text-base flex items-center gap-2"><ClientLogo client={c} onSave={(logo) => handleSaveClient(c._id ?? c.id!, { logo })} />{c.name} <ChevronRight className="w-3 h-3 opacity-30" /></div>
                  {c.industry && <div className="text-xs text-muted-foreground">{c.industry}</div>}
                </div>
                {(c.email || c.phone) && (
                  <div className="flex justify-between items-start px-3 py-2">
                    <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">Contact</span>
                    <div className="text-right flex-1">
                      {c.email && <div className="text-sm">{c.email}</div>}
                      {c.phone && <div className="text-xs text-muted-foreground">{c.phone}</div>}
                    </div>
                  </div>
                )}
                {(c.city || c.state) && (
                  <div className="flex justify-between items-center px-3 py-2">
                    <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">Location</span>
                    <span className="text-sm text-right flex-1">{[c.city, c.state].filter(Boolean).join(", ")}</span>
                  </div>
                )}
                <div className="flex justify-between items-center px-3 py-2">
                  <span className="text-xs font-bold tracking-wide text-muted-foreground min-w-[80px]">Status</span>
                  <span className={`text-xs font-bold px-2 py-1 rounded-full border capitalize ${statusColor}`}>{c.status || "active"}</span>
                </div>
                {(c.tags || []).length > 0 && (
                  <div className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {(c.tags || []).slice(0, 4).map((tag: string) => (
                        <span key={tag} className="text-xs px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">#{tag}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="border-t-2 border-black bg-gray-50 px-3 py-2 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                {c.hasGst ? <span className="text-xs font-bold text-green-700 border border-green-300 px-2 py-0.5 rounded">GST Registered</span> : <span className="text-xs text-muted-foreground">No GST</span>}
                {c.userId && <span className="text-xs font-bold text-blue-700 border border-blue-200 px-2 py-0.5 rounded">Portal Active</span>}
                <div className="ml-auto flex gap-2">
                  <button className="text-xs font-bold underline" onClick={() => { setEditingClient(c); setIsEditDialogOpen(true); }}>Edit</button>
                  <button className="text-xs font-bold text-red-600 underline" onClick={() => handleDeleteClient(c)}>Delete</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
