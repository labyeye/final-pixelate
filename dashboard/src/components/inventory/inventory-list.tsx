"use client";

import { LoadingMore } from "@/components/ui/skeletons";
import { useList } from "@/hooks/use-list";
import { optimisticRemove } from "@/lib/optimistic";
import { searchText, useSearch } from "@/hooks/use-search";
import { TableRowsSkeleton } from "@/components/ui/skeletons";
import { CreatedByCell, CreatedByHead } from "@/components/ui/created-by";
import { apiFetch } from "@/lib/api-fetch";
import React, { useState } from "react";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Pencil, Trash2, Package, Search } from "lucide-react";
import InventoryModal from "./inventory-modal";
import { RowAction } from "@/components/ui/row-action";
import { askConfirm, showResult } from "@/lib/action-flow";

export default function InventoryList() {
  const { rows: items, setRows: setItems, reload: load, ready, loadingMore } = useList<any>("/api/inventory");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"name" | "stock" | "price">("name");
  const [editingItem, setEditingItem] = useState<any | null>(null);

  const filtered = useSearch(items, (i) => searchText(i.itemName, i.category), query);
  const sorted = [...filtered].sort((a, b) => {
    if (sort === "name")
      return String(a.itemName || "").localeCompare(String(b.itemName || ""));
    if (sort === "price") return Number(a.price || 0) - Number(b.price || 0);
    return Number(a.quantityAvailable || 0) - Number(b.quantityAvailable || 0);
  });

  return (
    <div className="space-y-4">
      <LoadingMore show={loadingMore} />
      {}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by item or category…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 border-2 border-black rounded-none h-10"
          />
        </div>
        <select
          value={sort}
          onChange={(e: any) => setSort(e.target.value)}
          className="border-2 border-black px-3 h-10 text-sm font-medium bg-white focus:outline-none"
        >
          <option value="name">Sort: Name</option>
          <option value="stock">Sort: Stock</option>
          <option value="price">Sort: Price</option>
        </select>
        <div className="ml-auto text-sm text-muted-foreground font-medium">
          {sorted.length} item{sorted.length !== 1 ? "s" : ""}
        </div>
      </div>

      {}
      <div className="border-2 border-black rounded-none overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-b-2 border-black bg-primary hover:bg-primary">
              <TableHead className="text-white font-black text-xs uppercase tracking-widest py-3">
                Item
              </TableHead>
              <TableHead className="text-white font-black text-xs uppercase tracking-widest py-3">
                Category
              </TableHead>
              <TableHead className="text-white font-black text-xs uppercase tracking-widest py-3 text-center">
                Qty
              </TableHead>
              <TableHead className="text-white font-black text-xs uppercase tracking-widest py-3">
                Unit
              </TableHead>
              <TableHead className="text-white font-black text-xs uppercase tracking-widest py-3">
                Price
              </TableHead>
              <TableHead className="text-white font-black text-xs uppercase tracking-widest py-3">
                Vendor
              </TableHead>
              <TableHead className="text-white font-black text-xs uppercase tracking-widest py-3 text-center">
                Status
              </TableHead>
              <CreatedByHead />
              <TableHead className="text-white font-black text-xs uppercase tracking-widest py-3 text-right">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!ready && <TableRowsSkeleton cols={9} />}
            {ready && sorted.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <Package className="h-10 w-10 opacity-30" />
                    <p className="text-sm font-medium">
                      No inventory items found
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            )}
            {sorted.map((it, idx) => (
              <TableRow
                key={String(it._id ?? it.id)}
                className={`border-b border-black/10 last:border-b-0 transition-colors hover:bg-muted/40 ${idx % 2 === 0 ? "" : "bg-muted/20"}`}
              >
                <TableCell className="font-bold text-sm py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden !rounded-full border-2 border-black bg-white">
                      {it.photo ? <img loading="lazy" decoding="async" src={it.photo} alt="" className="h-full w-full object-cover" /> : <Package className="h-4 w-4 opacity-40" />}
                    </span>
                    {it.itemName}
                  </div>
                </TableCell>
                <TableCell className="text-sm py-3">
                  <span className="bg-primary text-white text-xs font-bold px-2 py-0.5">
                    {it.category || "—"}
                  </span>
                </TableCell>
                <TableCell className="text-sm py-3 text-center">
                  <span
                    className={`font-black text-base ${
                      Number(it.quantityAvailable) <= 0
                        ? "text-red-600"
                        : Number(it.quantityAvailable) <= 5
                          ? "text-yellow-600"
                          : "text-green-700"
                    }`}
                  >
                    {it.quantityAvailable}
                  </span>
                </TableCell>
                <TableCell className="text-sm py-3 text-muted-foreground">
                  {it.unit}
                </TableCell>
                <TableCell className="text-sm py-3 font-semibold">
                  ₹{Number(it.price || 0).toLocaleString()}
                </TableCell>
                <TableCell className="text-sm py-3">
                  <div className="font-medium">{it.vendorName || "—"}</div>
                  {it.vendorContact && (
                    <div className="text-xs text-muted-foreground">
                      {it.vendorContact}
                    </div>
                  )}
                </TableCell>
                <TableCell className="py-3 text-center">
                  <span
                    className={`text-xs font-black tracking-widest px-2 py-1 ${
                      it.status === "Booked"
                        ? "bg-red-100 text-red-700 border border-red-300"
                        : "bg-green-100 text-green-700 border border-green-300"
                    }`}
                  >
                    {it.status || "Available"}
                  </span>
                </TableCell>
                <CreatedByCell row={it} />
                <TableCell className="text-right py-3">
                  <div className="flex items-center justify-end gap-2.5">
                    <RowAction icon={Pencil} label="Edit" onClick={() => setEditingItem(it)} />
                    <RowAction
                      icon={Trash2}
                      label="Delete"
                      tone="danger"
                      onClick={async () => {
                        if (!(await askConfirm("Delete this inventory item?")))
                          return;
                        try {
                          await optimisticRemove(setItems, (x: any) => (x._id ?? x.id) === (it._id ?? it.id), () =>
                            apiFetch(`/api/inventory/${it._id ?? it.id}`, { method: "DELETE" }),
                          );
                        } catch (e) {
                          console.error(e);
                          showResult(false, 
                            e instanceof Error ? e.message : "Failed to delete item",
                          );
                        }
                      }}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {}
      {editingItem && (
        <InventoryModal
          key={String(editingItem._id ?? editingItem.id)}
          editItem={editingItem}
          showTrigger={false}
          onSaved={() => {
            setEditingItem(null);
            load();
          }}
        />
      )}
    </div>
  );
}
