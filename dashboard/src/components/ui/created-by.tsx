"use client";
import { useAuth } from "@/hooks/use-auth";
import { TableCell, TableHead } from "@/components/ui/table";

/** "Created by" column, shown to admins only. Records made before this have no name. */
export function CreatedByHead() {
  const { user } = useAuth();
  return user?.role === "admin" ? <TableHead className="text-xs font-bold">Created by</TableHead> : null;
}

export function CreatedByCell({ row }: { row: any }) {
  const { user } = useAuth();
  return user?.role === "admin" ? <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{row?.createdByName || "—"}</TableCell> : null;
}
