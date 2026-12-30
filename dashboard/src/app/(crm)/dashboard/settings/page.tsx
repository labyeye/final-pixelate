"use client";

import { useSearch } from "@/hooks/use-search";
import { FormSkeleton } from "@/components/ui/skeletons";
import { apiFetch } from "@/lib/api-fetch";
import { Fragment, useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import {
  navGroups,
  defaultStaffAllowed,
  clientNavItems,
  clientPortalGroups,
  defaultClientAllowed,
} from "@/lib/nav-config";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { WhatsAppRemindersCard } from "@/components/whatsapp-reminders-card";
import { InactiveClientsCard } from "@/components/inactive-clients-card";
import { Switch } from "@/components/ui/switch";
import { ClientAvatar } from "@/components/ui/client-avatar";
import { useToast } from "@/hooks/use-toast";
import { Bell,
  Loader2,
  Save,
  Users,
  UserCheck,
  ShieldAlert,
  FileText,
} from "lucide-react";
import { Input } from "@/components/ui/input";

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  allowedPages: string[];
  pagePermissions?: Record<
    string,
    { add?: boolean; view?: boolean; edit?: boolean; delete?: boolean }
  >;
}

function StaffPermissions() {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const [staffUsers, setStaffUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState("");
  const [query, setQuery] = useState("");
  const [dirty, setDirty] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiFetch("/api/settings/sidebar");
        if (!res.ok) throw new Error("Failed to fetch staff");
        const data = await res.json();
        setStaffUsers(
          data.map((u: any) => {
            const allowed = u.allowedPages?.length
              ? u.allowedPages
              : defaultStaffAllowed;

            const pagePermissions =
              u.pagePermissions ||
              allowed.reduce((acc: any, href: string) => {
                acc[href] = { view: true };
                return acc;
              }, {});
            return { ...u, allowedPages: allowed, pagePermissions };
          }),
        );
      } catch {
        toast({
          title: "Error",
          description: "Failed to load staff.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async (staff: ManagedUser) => {
    setSaving(staff.id);
    try {
      const pagePerms = staff.pagePermissions || {};
      const derivedAllowed = Object.keys(pagePerms).filter((href) => {
        const p = pagePerms[href] || {};
        return !!(p.view || p.add || p.edit || p.delete);
      });

      const adminName = currentUser?.name || currentUser?.email || "Admin";

      const res = await apiFetch("/api/settings/sidebar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: staff.id,
          allowedPages: derivedAllowed,
          pagePermissions: pagePerms,
          adminName,
        }),
      });
      if (!res.ok) throw new Error("Failed to save");
      setDirty((prev) => prev.filter((id) => id !== staff.id));
      toast({
        title: "Saved",
        description: `Permissions updated for ${staff.name}`,
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to save settings.",
        variant: "destructive",
      });
    } finally {
      setSaving(null);
    }
  };

  /** Apply the same flags to one or many pages of one person. */
  const patch = (userId: string, hrefs: string[], change: (old: Record<string, boolean>) => Record<string, boolean>) => {
    setDirty((prev) => (prev.includes(userId) ? prev : [...prev, userId]));
    setStaffUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const perms: Record<string, any> = { ...(u.pagePermissions || {}) };
        for (const href of hrefs) perms[href] = change({ view: false, add: false, edit: false, delete: false, ...perms[href] });
        const allowedPages = Object.keys(perms).filter((h) => Object.values(perms[h]).some(Boolean));
        return { ...u, pagePermissions: perms, allowedPages };
      }),
    );
  };

  // add / edit / delete make no sense on a page the person cannot open
  const setPermission = (userId: string, href: string, perm: "view" | "add" | "edit" | "delete", value: boolean) =>
    patch(userId, [href], (old) =>
      perm === "view" && !value ? { view: false, add: false, edit: false, delete: false } : { ...old, [perm]: value, view: perm === "view" ? value : old.view || value },
    );

  const listed = useSearch(staffUsers, (u) => `${u.name} ${u.email}`, query);

  if (loading) {
    return (
      <FormSkeleton />
    );
  }

  if (staffUsers.length === 0) {
    return (
      <p className="text-center text-muted-foreground py-12">
        No staff members found. Add staff from the Users page.
      </p>
    );
  }

  const groups = navGroups.filter((g) => g.items.length > 0 && g.title !== "Nest HR");
  const pageCount = (u: ManagedUser) => Object.values(u.pagePermissions || {}).filter((p) => Object.values(p).some(Boolean)).length;
  const staff = staffUsers.find((u) => u.id === selectedId) ?? staffUsers[0];
  const allHrefs = groups.flatMap((g) => g.items.map((i) => i.href));

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[280px_1fr]">
      <aside className="border-2 border-black bg-white">
        <div className="border-b-2 border-black p-3">
          <Input placeholder="Search staff" value={query} onChange={(e) => setQuery(e.target.value)} className="h-9" />
        </div>
        <div className="max-h-[65vh] overflow-y-auto">
          {listed.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => setSelectedId(u.id)}
              className={`flex w-full items-center gap-3 border-b border-black/10 px-3 py-3 text-left ${u.id === staff.id ? "bg-[#024BAB]/10" : "hover:bg-muted/50"}`}
            >
              <ClientAvatar name={u.name} className="mr-0 h-9 w-9 shrink-0 text-sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{u.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{u.email}</span>
              </span>
              <span className={`shrink-0 text-xs font-bold ${dirty.includes(u.id) ? "text-amber-600" : "text-muted-foreground"}`}>
                {dirty.includes(u.id) ? "Unsaved" : pageCount(u)}
              </span>
            </button>
          ))}
        </div>
      </aside>

      <section className="min-w-0 border-2 border-black bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black p-4">
          <div>
            <h2 className="text-lg font-bold">{staff.name}</h2>
            <p className="text-xs text-muted-foreground">
              {pageCount(staff)} of {allHrefs.length} pages visible. Unticked pages are hidden from their sidebar.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => patch(staff.id, allHrefs, (old) => ({ ...old, view: true }))}>
              View all
            </Button>
            <Button variant="outline" onClick={() => patch(staff.id, allHrefs, () => ({ view: false, add: false, edit: false, delete: false }))}>
              Clear
            </Button>
            <Button onClick={() => save(staff)} disabled={saving === staff.id || !dirty.includes(staff.id)}>
              {saving === staff.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Changes
            </Button>
          </div>
        </div>
        <div className="max-h-[65vh] overflow-auto">
          <table className="one-line w-full text-sm">
            <thead className="sticky top-0 z-10 bg-[#EEF3FB]">
              <tr className="border-b-2 border-black text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Page</th>
                {(["view", "add", "edit", "delete"] as const).map((p) => (
                  <th key={p} className="w-20 px-2 py-3 text-center">{p}</th>
                ))}
                <th className="w-20 px-2 py-3 text-center">All</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <Fragment key={group.title}>
                  <tr className="border-b border-black/10 bg-muted/60">
                    <td colSpan={6} className="px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{group.title}</td>
                  </tr>
                  {group.items.map((item) => {
                    const perms: Record<string, boolean | undefined> = staff.pagePermissions?.[item.href] || {};
                    const full = (["view", "add", "edit", "delete"] as const).every((p) => perms[p]);
                    return (
                      <tr key={item.href} className="border-b border-black/10 hover:bg-[#024BAB]/5">
                        <td className="px-4 py-2">
                          <span className="flex items-center gap-2 font-medium">
                            <item.icon className="h-4 w-4 text-muted-foreground" />
                            {item.label}
                            {item.adminOnly && (
                              <span title="Admin-only page — grant access carefully" className="flex items-center gap-0.5 border border-amber-300 bg-amber-50 px-1 text-[10px] font-bold text-amber-700">
                                <ShieldAlert className="h-2.5 w-2.5" /> Admin
                              </span>
                            )}
                          </span>
                        </td>
                        {(["view", "add", "edit", "delete"] as const).map((p) => (
                          <td key={p} className="px-2 py-2 text-center">
                            <Checkbox aria-label={`${p} ${item.label}`} checked={!!perms[p]} onCheckedChange={(v) => setPermission(staff.id, item.href, p, !!v)} />
                          </td>
                        ))}
                        <td className="px-2 py-2 text-center">
                          <Switch aria-label={`Full access to ${item.label}`} checked={full} onCheckedChange={(v) => patch(staff.id, [item.href], () => ({ view: v, add: v, edit: v, delete: v }))} />
                        </td>
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function ClientPermissions() {
  const { toast } = useToast();
  const [allowedPages, setAllowedPages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiFetch("/api/settings/client-sidebar");
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        setAllowedPages(data.allowedClientPages ?? defaultClientAllowed);
      } catch {
        toast({
          title: "Error",
          description: "Failed to load client settings.",
          variant: "destructive",
        });
        setAllowedPages(defaultClientAllowed);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const toggle = (href: string) =>
    setAllowedPages((prev) =>
      prev.includes(href) ? prev.filter((p) => p !== href) : [...prev, href],
    );

  const save = async () => {
    setSaving(true);
    try {
      const res = await apiFetch("/api/settings/client-sidebar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allowedClientPages: allowedPages }),
      });
      if (!res.ok) throw new Error("Failed to save");
      toast({
        title: "Saved",
        description: "Client portal visibility updated for all clients.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to save settings.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <FormSkeleton />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-white p-4">
        <div className="flex items-start gap-3">
          <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#024BAB]" />
          <div>
            <p className="font-bold">What every client sees in their portal</p>
            <p className="text-xs text-muted-foreground">
              Applies to all clients. {allowedPages.length} of {clientNavItems.length} pages enabled.
            </p>
          </div>
        </div>
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Changes
        </Button>
      </div>

      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {clientPortalGroups.map((group) => (
          <div key={group.title} className="border-2 border-black bg-white">
            <h4 className="border-b-2 border-black bg-[#024BAB]/5 px-4 py-2 text-xs font-bold uppercase tracking-wider">{group.title}</h4>
            {group.items.map((item) => (
              <label key={item.href} className="flex cursor-pointer items-center justify-between gap-3 border-b border-black/10 px-4 py-3 last:border-b-0 hover:bg-muted/40">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <item.icon className="h-4 w-4 text-muted-foreground" />
                  {item.label}
                </span>
                <Switch checked={allowedPages.includes(item.href)} onCheckedChange={() => toggle(item.href)} />
              </label>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function DocumentSettings() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiFetch("/api/settings");
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        setSettings({
          invoicePrefix: data.invoicePrefix ?? "KHT/",
          invoiceStartNumber: data.invoiceStartNumber ?? 10,
          receiptPrefix: data.receiptPrefix ?? "RCPT/",
          receiptStartNumber: data.receiptStartNumber ?? 1,
          quotationPrefix: data.quotationPrefix ?? "PXL-",
          quotationStartNumber: data.quotationStartNumber ?? 1,
        });
      } catch {
        toast({
          title: "Error",
          description: "Failed to load document settings.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await apiFetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error("Failed to save");
      toast({
        title: "Saved",
        description: "Document numbering settings updated successfully.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to save settings.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <FormSkeleton />
    );
  }

  const documents = [
    { key: "invoice", title: "Invoice", hint: "e.g. KTS/" },
    { key: "receipt", title: "Receipt", hint: "e.g. RCPT/" },
    { key: "quotation", title: "Quotation", hint: "e.g. PXL-" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-white p-4">
        <div>
          <p className="font-bold">Document numbering</p>
          <p className="text-xs text-muted-foreground">Prefix and starting number for new invoices, receipts and quotations.</p>
        </div>
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Changes
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {documents.map(({ key, title, hint }) => (
          <div key={key} className="space-y-3 border-2 border-black bg-white p-4">
            <h3 className="flex items-center gap-2 font-bold">
              <FileText className="h-4 w-4 text-[#024BAB]" /> {title}
            </h3>
            <div className="space-y-1">
              <Label htmlFor={`${key}-prefix`}>Prefix</Label>
              <Input id={`${key}-prefix`} placeholder={hint} value={settings[`${key}Prefix`]} onChange={(e) => setSettings({ ...settings, [`${key}Prefix`]: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`${key}-start`}>Starting Number</Label>
              <Input id={`${key}-start`} type="number" min={1} placeholder="1" value={settings[`${key}StartNumber`]} onChange={(e) => setSettings({ ...settings, [`${key}StartNumber`]: parseInt(e.target.value) || 1 })} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────── */
/*  Main Settings Page                                                  */
/* ─────────────────────────────────────────────────────────────────── */
export default function SettingsPage() {
  const { user } = useAuth();

  if (user?.role !== "admin") {
    return (
      <div className="space-y-8 font-headline">
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle className="text-2xl font-black tracking-tighter">
              Access Denied
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg">Only admins can access this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 font-headline">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Team access, client portal, document numbering and reminders.</p>
      </header>

      <Tabs defaultValue="staff" className="w-full">
        <TabsList className="h-auto flex-wrap justify-start gap-1 rounded-none border-2 border-black bg-white p-1">
          <TabsTrigger value="staff" className="gap-2 rounded-none px-5 py-2 font-bold data-[state=active]:bg-[#024BAB] data-[state=active]:text-white">
            <Users className="h-4 w-4" /> Staff Permissions
          </TabsTrigger>
          <TabsTrigger value="clients" className="gap-2 rounded-none px-5 py-2 font-bold data-[state=active]:bg-[#024BAB] data-[state=active]:text-white">
            <UserCheck className="h-4 w-4" /> Client Portal
          </TabsTrigger>
          <TabsTrigger value="documents" className="gap-2 rounded-none px-5 py-2 font-bold data-[state=active]:bg-[#024BAB] data-[state=active]:text-white">
            <FileText className="h-4 w-4" /> Documents
          </TabsTrigger>
          <TabsTrigger value="reminders" className="gap-2 rounded-none px-5 py-2 font-bold data-[state=active]:bg-[#024BAB] data-[state=active]:text-white">
            <Bell className="h-4 w-4" /> Reminders
          </TabsTrigger>
        </TabsList>

        {/* forceMount keeps unsaved ticks when switching tabs */}
        <TabsContent value="staff" forceMount className="data-[state=inactive]:hidden">
          <StaffPermissions />
        </TabsContent>
        <TabsContent value="clients">
          <ClientPermissions />
        </TabsContent>
        <TabsContent value="documents">
          <DocumentSettings />
        </TabsContent>
        <TabsContent value="reminders">
          <div className="space-y-4">
            <WhatsAppRemindersCard />
            <InactiveClientsCard />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
