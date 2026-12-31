"use client";

import { TableRowsSkeleton } from "@/components/ui/skeletons";
import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api-fetch";
import { Download } from "lucide-react";
import { RowAction } from "@/components/ui/row-action";

interface Bill {
  _id: string;
  invoiceNumber: string;
  company?: { name?: string; email?: string };
  credits: number;
  price: number;
  gst: number;
  total: number;
  paidAt: string;
}

// Paid WhatsApp-credit top-ups of one product.
export function CreditBills({ product, title }: { product: string; title: string }) {
  const api = product === "hrms" ? "/api/nesthr-credit-bills" : `/api/product-crm/${product}/credit-bills`;
  const [bills, setBills] = useState<Bill[]>([]);
  const [ready, setReady] = useState(false); // first load finished
  const { toast } = useToast();

  useEffect(() => {
    apiFetch(api)
      .then((r) => r.json())
      .then((d) => (d.error ? Promise.reject(new Error(d.error)) : setBills(d.bills ?? [])))
      .catch((e) => toast({ title: "Load failed", description: e.message, variant: "destructive" }))
      .finally(() => setReady(true));
  }, [toast, api]);

  const download = async (id: string) => {
    const w = window.open("", "_blank");
    try {
      const d = await (await apiFetch(product === "hrms" ? `${api}?id=${id}` : `${api}/${id}/html`)).json();
      if (!d.html) throw new Error(d.error ?? "No invoice");
      w?.document.write(d.html);
      w?.document.close();
      setTimeout(() => w?.print(), 500);
    } catch (e: any) {
      w?.close();
      toast({ title: "Download failed", description: e.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 font-headline">
      <header>
        <h1 className="text-3xl font-black tracking-tighter">{title.toUpperCase()} · WHATSAPP CREDIT BILLS</h1>
        <p className="text-muted-foreground text-sm">
          GST invoices for {title} WhatsApp credit top-ups. Download opens the print dialog; save as PDF.
        </p>
      </header>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Company</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Credits</TableHead>
            <TableHead>Total (incl. GST)</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {bills.map((b) => (
            <TableRow key={b._id}>
              <TableCell className="font-bold">{b.invoiceNumber}</TableCell>
              <TableCell>{b.company?.name ?? "-"}</TableCell>
              <TableCell>{new Date(b.paidAt).toLocaleDateString()}</TableCell>
              <TableCell>{b.credits}</TableCell>
              <TableCell>₹{Number(b.total).toLocaleString("en-IN")}</TableCell>
              <TableCell>
                <RowAction icon={Download} label="Download PDF" onClick={() => download(b._id)} />
              </TableCell>
            </TableRow>
          ))}
          {!ready && <TableRowsSkeleton cols={6} />}
          {ready && bills.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">
                No credit top-ups yet.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
