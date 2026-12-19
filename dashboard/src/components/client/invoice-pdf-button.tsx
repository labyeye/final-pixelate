"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

/** Builds the invoice PDF in the browser and downloads it. */
export function InvoicePdfButton({ invoice }: { invoice: any }) {
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const { pdf } = await import("@react-pdf/renderer");
      const { InvoicePDFDocument } = await import("@/components/invoices/invoice-pdf-document");
      const blob = await pdf(<InvoicePDFDocument invoice={invoice} client={null} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Invoice-${invoice.invoiceNo || String(invoice._id ?? invoice.id)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      toast({ title: "Download Failed", description: e?.message || "Could not generate PDF.", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button size="sm" variant="outline" className="gap-1 border-2 border-black" disabled={busy} onClick={download}>
      <Download className="h-3.5 w-3.5" />
      {busy ? "..." : "PDF"}
    </Button>
  );
}
