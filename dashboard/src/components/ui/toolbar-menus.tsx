"use client";

import { ChevronDown, Download, Filter } from "lucide-react";
import { trackDownload } from "@/lib/action-flow";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function FilterMenu({ count, onClear, children }: { count: number; onClear: () => void; children: React.ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <Filter className="mr-2 h-4 w-4" /> Filter
          {count > 0 && <span className="ml-2 bg-[#024BAB] px-1.5 text-xs font-bold text-white">{count}</span>}
          <ChevronDown className="ml-1 h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 space-y-3">
        {children}
        {count > 0 && (
          <Button variant="ghost" size="sm" className="w-full" onClick={onClear}>
            Clear filters
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

export function ExportMenu({ items }: { items: { label: string; onClick: () => unknown }[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          <Download className="mr-2 h-4 w-4" /> Export
          <ChevronDown className="ml-1 h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {items.map((item) => (
          <DropdownMenuItem key={item.label} onSelect={() => trackDownload(item.onClick)}>
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
