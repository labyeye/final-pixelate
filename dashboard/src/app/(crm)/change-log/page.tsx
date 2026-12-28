"use client";

import { TableRowsSkeleton } from "@/components/ui/skeletons";
import { Fragment, useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { useAuth } from "@/hooks/use-auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Eye, EyeOff } from "lucide-react";
import { RowAction } from "@/components/ui/row-action";

const ACTIONS: Record<string, string> = { POST: "Added / did", PUT: "Edited", PATCH: "Edited", DELETE: "Deleted" };
const show = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : typeof v === "object" ? JSON.stringify(v) : String(v));

export default function ChangeLogPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [entities, setEntities] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [entity, setEntity] = useState("");
  const [day, setDay] = useState("");
  const [open, setOpen] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/change-log?${new URLSearchParams({ q, entity, day })}`);
      if (res.ok) {
        const data = await res.json();
        setRows(data.rows);
        setEntities(data.entities);
      }
    } finally {
      setLoading(false);
    }
  }, [q, entity, day]);

  useEffect(() => {
    if (user?.role !== "admin") return;
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load, user?.role]);

  if (user?.role !== "admin") return <p className="p-6 font-bold">Only admins can see the change log.</p>;

  return (
    <div className="space-y-4 font-headline">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Change Log</h1>
        <p className="text-muted-foreground">Every add, edit and delete: who, when and from which IP.</p>
      </header>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input placeholder="Search person, IP or record name" value={q} onChange={(e) => setQ(e.target.value)} className="flex-1" />
        <select aria-label="Section" value={entity} onChange={(e) => setEntity(e.target.value)} className="h-10 border-2 border-black bg-white px-2 text-sm">
          <option value="">All sections</option>
          {entities.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
        <Input type="date" aria-label="Day" value={day} onChange={(e) => setDay(e.target.value)} className="sm:w-44" />
        <Button variant="outline" onClick={load} disabled={loading}>
          Refresh
        </Button>
      </div>

      <div className="border-2 border-black bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Who</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Record</TableHead>
              <TableHead>IP address</TableHead>
              <TableHead className="text-right">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && rows.length === 0 && <TableRowsSkeleton cols={6} />}
            {!loading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                  Nothing recorded yet.
                </TableCell>
              </TableRow>
            )}
            {rows.map((r) => (
              <Fragment key={r._id}>
                <TableRow>
                  <TableCell className="whitespace-nowrap text-xs">{new Date(r.at).toLocaleString("en-IN")}</TableCell>
                  <TableCell>
                    <p className="text-sm font-bold">{r.userName}</p>
                    <p className="text-xs text-muted-foreground">{r.role}</p>
                  </TableCell>
                  <TableCell className={`text-sm font-bold ${r.method === "DELETE" ? "text-red-600" : ""}`}>{ACTIONS[r.method]}</TableCell>
                  <TableCell>
                    <p className="max-w-xs truncate text-sm" title={r.label || r.path}>{r.label || r.path.replace("/api/", "")}</p>
                    <p className="text-xs text-muted-foreground">{r.entity}</p>
                  </TableCell>
                  <TableCell className="text-xs">{r.ip || "—"}</TableCell>
                  <TableCell className="text-right">
                    <RowAction
                      icon={open === r._id ? EyeOff : Eye}
                      label={open === r._id ? "Hide details" : "View details"}
                      onClick={() => setOpen(open === r._id ? "" : r._id)}
                    />
                  </TableCell>
                </TableRow>
                {open === r._id && (
                  <TableRow>
                    <TableCell colSpan={6} className="space-y-2 bg-muted/40 text-xs">
                      {r.changes?.map((c: any) => (
                        <p key={c.field} className="break-all">
                          <b>{c.field}:</b> <span className="text-red-600 line-through">{show(c.from)}</span> → <span className="text-green-700">{show(c.to)}</span>
                        </p>
                      ))}
                      {r.data && <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all">{JSON.stringify(r.data, null, 2)}</pre>}
                      <p className="break-all text-muted-foreground">
                        {r.method} {r.path} · {r.ua}
                      </p>
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
