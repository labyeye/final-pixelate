"use client";

import { apiFetch } from "@/lib/api-fetch";
import React, { useState } from "react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import type { Client, Service } from "@/lib/data";
import { InvoicePDF } from "./invoice-pdf";
import jsPDF from "jspdf";
import { renderToString } from "react-dom/server";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";

const WA_GREEN = "#25D366";

const FALLBACK_SERVICES: { name: string; hsnCode: string }[] = [
  { name: "Design and Development Services", hsnCode: "998314" },
  { name: "Advertisment Services (Meta Ads)", hsnCode: "998361" },
  { name: "Advertisment Services (Social Media)", hsnCode: "998361" },
  { name: "Hosting Subscription", hsnCode: "998315" },
  { name: "Consulting and Support Services", hsnCode: "998313" },
];

type LineItem = {
  serviceName: string;
  description: string;
  hsnCode: string;
  quantity: number;
  rate: number;
  /** Typed / project line: free text instead of the service list. */
  custom?: boolean;
};

const emptyLineItem = (): LineItem => ({
  serviceName: "",
  description: "",
  hsnCode: "",
  quantity: 1,
  rate: 0,
});

type AddFormValues = {
  clientId: string;
  invoiceDate: string;
  dueDate: string;
  renewalDate: string;
  venueName: string;
  venueAddress: string;
  includeVenueName: boolean;
  includeVenueAddress: boolean;
};

export function AddInvoiceDialog({
  clients,
  onCreated,
}: {
  clients: Client[];
  onCreated?: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [waOptIn, setWaOptIn] = React.useState(false);
  const [lineItems, setLineItems] = useState<LineItem[]>([emptyLineItem()]);
  const [discountType, setDiscountType] = useState<"flat" | "percent">("flat");
  const [discountInput, setDiscountInput] = useState<string>("0");
  const [services, setServices] = useState<Service[]>([]);

  React.useEffect(() => {
    if (open) {
      (async () => {
        try {
          const res = await apiFetch("/api/services");
          if (res.ok) {
            const items = (await res.json()) as Service[];
            setServices(items);
          }
        } catch (e) {
          console.error("Failed to load services", e);
        }
      })();
    }
  }, [open]);

  const serviceRows: { value: string; label: string; hsnCode: string }[] =
    React.useMemo(() => {
      const fromDb = (services || []).map((s) => ({
        value: String(s._id ?? s.id ?? s.name),
        label: s.name,
        hsnCode: s.hsnCode || "",
      }));
      if (fromDb.length > 0) return fromDb;
      return FALLBACK_SERVICES.map((s) => ({
        value: s.name,
        label: s.name,
        hsnCode: s.hsnCode,
      }));
    }, [services]);

  const serviceOptions: ComboboxOption[] = React.useMemo(
    () =>
      serviceRows.map((s) => ({
        value: s.value,
        label: s.label,
        sublabel: s.hsnCode ? `HSN: ${s.hsnCode}` : undefined,
      })),
    [serviceRows],
  );

  const hsnByServiceValue = React.useMemo(() => {
    const map: Record<string, { label: string; hsnCode: string }> = {};
    for (const s of serviceRows) map[s.value] = { label: s.label, hsnCode: s.hsnCode };
    return map;
  }, [serviceRows]);

  const clientOptions: ComboboxOption[] = React.useMemo(
    () =>
      clients.map((c) => ({
        value: String(c.id ?? c._id),
        label: c.name,
        image: (c as any).logo || "",
        sublabel: (c as any).phone || (c as any).whatsapp || undefined,
      })),
    [clients],
  );

  const [mode, setMode] = useState<"manual" | "project">("manual");
  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState("");

  React.useEffect(() => {
    if (!open) return;
    apiFetch("/api/projects")
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => setProjects(Array.isArray(list) ? list : []))
      .catch(() => setProjects([]));
  }, [open]);

  const switchMode = (next: "manual" | "project") => {
    if (next === mode) return;
    setMode(next);
    setProjectId("");
    setLineItems([emptyLineItem()]);
  };

  const loadProject = async (id: string) => {
    setProjectId(id);
    const project = projects.find((p) => String(p._id ?? p.id) === id);
    if (project?.clientId) form.setValue("clientId", String(project.clientId));
    const res = await apiFetch(`/api/projects/${id}/bill`);
    if (!res.ok) return;
    const { items } = await res.json();
    setLineItems(items.map((i: any) => ({ ...emptyLineItem(), custom: true, description: i.description, rate: i.rate })));
  };

  React.useEffect(() => {
    if (!open) {
      setMode("manual");
      setProjectId("");
      setWaOptIn(false);
      setLineItems([emptyLineItem()]);
      setDiscountInput("0");
      setDiscountType("flat");
    }
  }, [open]);

  const form = useForm<AddFormValues>({
    defaultValues: {
      clientId: "",
      invoiceDate: new Date().toISOString().slice(0, 10),
      dueDate: "",
      renewalDate: "",
      venueName: "",
      venueAddress: "",
      includeVenueName: false,
      includeVenueAddress: false,
    },
  });

  const addLineItem = () => setLineItems((r) => [...r, emptyLineItem()]);
  const removeLineItem = (idx: number) =>
    setLineItems((r) => r.filter((_, i) => i !== idx));
  const updateLineItem = (idx: number, patch: Partial<LineItem>) =>
    setLineItems((r) =>
      r.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    );

  const subtotal = lineItems.reduce(
    (s, r) => s + Number(r.rate || 0) * Number(r.quantity || 0),
    0,
  );
  const discountAmt =
    discountType === "percent"
      ? (subtotal * Math.max(0, Math.min(100, Number(discountInput || 0)))) /
        100
      : Math.max(0, Number(discountInput || 0));
  const taxable = Math.max(0, subtotal - discountAmt);
  const tax = (taxable * 18) / 100;
  const total = taxable + tax;

  const handleSave = async (values: AddFormValues) => {
    try {
      const selectedClient: any = clients.find(
        (c) => String(c.id ?? c._id) === String(values.clientId),
      );

      const apiLineItems = lineItems.map((r) => ({
        description: r.description || "Professional Services",
        hsnCode: r.hsnCode || "998314",
        quantity: Number(r.quantity || 1),
        price: Number(r.rate || 0),
        unit: "Nos",
        discount: 0,
        amount: Number(r.rate || 0) * Number(r.quantity || 1),
      }));

      const primaryHsn = lineItems[0]?.hsnCode || "998314";

      const invoice: any = {
        clientId: values.clientId || null,
        ...(projectId ? { projectId } : {}),
        clientName: selectedClient?.name || "",
        clientAddress: selectedClient?.address || "",
        clientCity: selectedClient?.city || "",
        clientState: selectedClient?.state || "",
        clientPin: selectedClient?.pin || "",
        clientGst:
          selectedClient?.gst ||
          selectedClient?.gstin ||
          selectedClient?.gstNumber ||
          "",
        title: lineItems[0]?.description || "Invoice",
        lineItems: apiLineItems,
        amount: subtotal,
        discount: discountAmt,
        hsnCode: primaryHsn,
        dueDate: values.dueDate || "",
        renewalDate: values.renewalDate || null,
        applyGst: true,
        gstPercent: 18,
        tax,
        status: "DUE",
        createdAt: values.invoiceDate ? new Date(values.invoiceDate) : new Date(),
        whatsapp_opt_in: waOptIn,
        whatsapp_opt_in_source: waOptIn ? "invoice_creation" : null,
        whatsapp_opt_in_time: waOptIn ? new Date().toISOString() : null,
      };

      if (values.includeVenueName) invoice.venueName = values.venueName || "";
      if (values.includeVenueAddress)
        invoice.venueAddress = values.venueAddress || "";

      const res = await apiFetch("/api/invoices", {
        method: "POST",
        body: JSON.stringify(invoice),
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error("Failed to create invoice");
      const created = await res.json();

      if (waOptIn && values.clientId) {
        try {
          await apiFetch("/api/whatsapp-optin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              clientId: values.clientId,
              invoiceNo: created.invoiceNo ?? created.id ?? "",
              source: "invoice_creation",
            }),
          });
        } catch (e) {
          console.error("[WhatsApp] Failed to save opt-in:", e);
        }
      }

      const doc = new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "portrait",
      });
      try {
        const { loadNotoSansForJsPDF } = await import("@/lib/pdf-fonts");
        const family = await loadNotoSansForJsPDF(doc, "NotoSans");
        if (family) {
          try {
            doc.setFont(family);
          } catch (e) {}
        }

        const pdfBody = renderToString(
          <InvoicePDF
            invoice={{ ...created, ...invoice }}
            client={selectedClient}
          />,
        );
        const notoHref =
          "https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;700&display=swap";

        let styledHtml: string;
        try {
          const fres = await fetch("/fonts/NotoSans-Regular.ttf");
          if (fres && fres.ok) {
            const arrayBuffer = await fres.arrayBuffer();
            const bytes = new Uint8Array(arrayBuffer);
            let binary = "";
            const chunkSize = 0x8000;
            for (let i = 0; i < bytes.length; i += chunkSize) {
              binary += String.fromCharCode.apply(
                null,
                Array.from(bytes.slice(i, i + chunkSize)) as any,
              );
            }
            const base64 =
              typeof btoa !== "undefined"
                ? btoa(binary)
                : Buffer.from(binary, "binary").toString("base64");
            const fontDataFace = `\n<style>\n@font-face { font-family: 'Noto Sans Local'; src: url('data:font/truetype;base64,${base64}') format('truetype'); font-weight: 400; font-style: normal; font-display: swap; }\n</style>\n`;
            styledHtml =
              `${fontDataFace}<link href="${notoHref}" rel="stylesheet">` +
              `<div style="width:100%;height:100%;margin:0;padding:0;box-sizing:border-box;">${pdfBody}</div>`;
          } else {
            styledHtml = `<link href="${notoHref}" rel="stylesheet"><div style="width:100%;height:100%;margin:0;padding:0;box-sizing:border-box;">${pdfBody}</div>`;
          }
        } catch (e) {
          styledHtml = `<link href="${notoHref}" rel="stylesheet"><div style="width:100%;height:100%;margin:0;padding:0;box-sizing:border-box;">${pdfBody}</div>`;
        }

        const finalHtml = styledHtml.replace(/₹/g, "Rs.");
        const pageWidth = doc.internal.pageSize.getWidth();
        doc.html(finalHtml, {
          callback: (doc) => {
            const invoiceId = created.id ?? created.invoiceNo ?? created._id;
            const sanitize = (s: string) =>
              s.replace(/[\\/:*?"<>|\s]+/g, "_").replace(/^_+|_+$/g, "");
            const clientSafe = sanitize(
              String(created.clientName || selectedClient?.name || "Client"),
            );
            doc.save(`${invoiceId}_${clientSafe}.pdf`);
          },
          x: 0,
          y: 0,
          width: pageWidth,
          windowWidth: 1200,
        });
      } catch (e) {
        const pdfContent = renderToString(
          <InvoicePDF
            invoice={{ ...created, ...invoice }}
            client={selectedClient}
          />,
        );
        const pageWidth = doc.internal.pageSize.getWidth();
        doc.html(pdfContent.replace(/₹/g, "Rs."), {
          callback: (doc) => {
            const invoiceId = created.id ?? created.invoiceNo ?? created._id;
            doc.save(`${invoiceId}_Invoice.pdf`);
          },
          x: 0,
          y: 0,
          width: pageWidth,
          windowWidth: 1200,
        });
      }

      setOpen(false);
      form.reset();
      if (onCreated) onCreated();
    } catch (e) {
      console.error(e);
    }
  };

  const includeVenueName = form.watch("includeVenueName");
  const includeVenueAddress = form.watch("includeVenueAddress");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" onClick={() => setOpen(true)}>
          New Invoice
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-5xl max-h-[85vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>Create Invoice</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSave)} className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex border-2 border-black">
                {([["manual", "Make it myself"], ["project", "From a project"]] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={mode === value}
                    onClick={() => switchMode(value)}
                    className={`px-4 py-2 text-xs font-bold ${mode === value ? "bg-[#024BAB] text-white" : "bg-white"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {mode === "project" && (
                <Combobox
                  className="max-w-md flex-1"
                  options={projects
                    .filter((p) => !form.watch("clientId") || String(p.clientId) === String(form.watch("clientId")))
                    .map((p) => ({ value: String(p._id ?? p.id), label: p.title || "Project", sublabel: p.clientName }))}
                  value={projectId}
                  onChange={loadProject}
                  placeholder="Select project"
                  searchPlaceholder="Search projects..."
                  emptyText="No projects found."
                />
              )}
            </div>

            {/* The form is laid out like the invoice itself */}
            <div className="border-2 border-black bg-white">
              <div className="flex items-center justify-between gap-4 border-b-2 border-black p-4">
                <div>
                  <img src="/assets/images/Logo_Color_Name_Large.png" alt="Pixelate Nest" className="h-10 w-auto" />
                  <p className="mt-1 text-xs text-muted-foreground">www.pixelatenest.com</p>
                </div>
                <p className="text-2xl font-black uppercase tracking-tight text-[#024BAB]">Tax Invoice</p>
              </div>

              <div className="grid border-b-2 border-black md:grid-cols-2">
                <div className="space-y-2 border-b-2 border-black p-4 md:border-b-0 md:border-r-2">
              <FormField
                name="clientId"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Bill To</FormLabel>
                    <FormControl>
                      <Combobox
                        options={clientOptions}
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="Select client"
                        searchPlaceholder="Search clients..."
                        emptyText="No clients found."
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
                  {(() => {
                    const client: any = clients.find((c) => String(c.id ?? c._id) === String(form.watch("clientId")));
                    if (!client) return <p className="text-xs text-muted-foreground">Client details will appear here.</p>;
                    return (
                      <div className="text-xs leading-5">
                        <p className="text-sm font-bold">{client.gstCompanyName || client.name}</p>
                        <p>{[client.gstAddress || client.address, client.city, client.state, client.pin].filter(Boolean).join(", ")}</p>
                        <p>{[client.phone, client.email].filter(Boolean).join(" | ")}</p>
                        {client.gstNumber && <p className="font-bold">GSTIN: {client.gstNumber}</p>}
                      </div>
                    );
                  })()}
                </div>
                <div className="grid content-start gap-3 p-4 sm:grid-cols-2">
              <FormField
                name="invoiceDate"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Invoice Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                name="dueDate"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                name="renewalDate"
                control={form.control}
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Subscription Renewal Date (optional)</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <p className="text-xs text-muted-foreground">
                      If this client is linked to a product, their access is
                      extended to this date once the invoice is paid.
                    </p>
                  </FormItem>
                )}
              />
                </div>
              </div>

            {/* ── Line Items ── */}
            <div className="border-b-2 border-black">
              <div className="flex items-center justify-between px-4 py-2">
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  Services / Line Items
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addLineItem}
                >
                  + Add Row
                </Button>
              </div>

              <div className="overflow-x-auto border-t-2 border-black"><div className="min-w-[640px]">
              {/* Table Header */}
              <div className="grid grid-cols-[2fr_1fr_80px_100px_100px_40px] gap-2 bg-[#024BAB] px-2 py-2 text-xs font-bold uppercase tracking-wide text-white">
                <span>Service</span>
                <span>HSN Code</span>
                <span>Qty</span>
                <span className="text-right">Rate (₹)</span>
                <span className="text-right">Amount (₹)</span>
                <span></span>
              </div>

              <div className="divide-y-2 divide-black/10">
                {lineItems.map((row, idx) => {
                  const amt = Number(row.rate || 0) * Number(row.quantity || 0);
                  return (
                    <div
                      key={idx}
                      className="grid grid-cols-[2fr_1fr_80px_100px_100px_40px] gap-2 items-center px-2 py-2"
                    >
                      {row.custom ? (
                        <Input value={row.description} placeholder="Description" onChange={(e) => updateLineItem(idx, { description: e.target.value })} />
                      ) : (
                      <Combobox
                        options={serviceOptions}
                        value={row.serviceName}
                        onChange={(val) => {
                          const found = hsnByServiceValue[val];
                          updateLineItem(idx, {
                            serviceName: val,
                            description: found?.label ?? val,
                            hsnCode: found?.hsnCode ?? "",
                          });
                        }}
                        placeholder="Select service"
                        searchPlaceholder="Search services..."
                        emptyText="No services found."
                        className="h-9"
                      />
                      )}
                      <Input
                        value={row.hsnCode}
                        placeholder="HSN"
                        readOnly
                        className="bg-muted text-sm"
                      />
                      <Input
                        type="number"
                        min={1}
                        value={row.quantity}
                        onChange={(e) =>
                          updateLineItem(idx, {
                            quantity: Number(e.target.value),
                          })
                        }
                      />
                      <Input
                        type="number"
                        min={0}
                        value={row.rate}
                        onChange={(e) =>
                          updateLineItem(idx, { rate: Number(e.target.value) })
                        }
                        className="text-right"
                      />
                      <div className="text-right text-sm font-medium pr-1 self-center">
                        {amt.toLocaleString("en-IN")}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-700 px-2"
                        disabled={lineItems.length === 1}
                        onClick={() => removeLineItem(idx)}
                      >
                        ✕
                      </Button>
                    </div>
                  );
                })}
              </div>
              </div></div>
            </div>

              <div className="grid md:grid-cols-2">
            {/* ── Venue (optional) ── */}
            <div className="grid content-start gap-3 border-b-2 border-black p-4 md:border-b-0 md:border-r-2">
              <div className="flex flex-col gap-2">
                <FormField
                  name="includeVenueName"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <label className="inline-flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={field.value || false}
                          onChange={(e: any) =>
                            field.onChange(e.target.checked)
                          }
                        />
                        <span className="font-medium text-sm">
                          Include Venue Name
                        </span>
                      </label>
                    </FormItem>
                  )}
                />
                <FormField
                  name="venueName"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input
                          {...field}
                          disabled={!includeVenueName}
                          placeholder="Venue name"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex flex-col gap-2">
                <FormField
                  name="includeVenueAddress"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <label className="inline-flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={field.value || false}
                          onChange={(e: any) =>
                            field.onChange(e.target.checked)
                          }
                        />
                        <span className="font-medium text-sm">
                          Include Venue Address
                        </span>
                      </label>
                    </FormItem>
                  )}
                />
                <FormField
                  name="venueAddress"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input
                          {...field}
                          disabled={!includeVenueAddress}
                          placeholder="Venue address"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

              {/* Totals summary */}
              <div className="flex flex-col items-end gap-1.5 p-4 text-sm">
                <div className="flex gap-8">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="w-28 text-right font-medium">
                    ₹
                    {subtotal.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
                <div className="flex gap-8 items-center">
                  <div className="flex items-center gap-1.5">
                    <span className="text-muted-foreground">Discount</span>
                    <div className="flex rounded border overflow-hidden text-xs">
                      <button
                        type="button"
                        className={`px-1.5 py-0.5 font-medium ${discountType === "flat" ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                        onClick={() => setDiscountType("flat")}
                      >
                        ₹
                      </button>
                      <button
                        type="button"
                        className={`px-1.5 py-0.5 font-medium ${discountType === "percent" ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                        onClick={() => setDiscountType("percent")}
                      >
                        %
                      </button>
                    </div>
                    <Input
                      type="number"
                      min={0}
                      max={discountType === "percent" ? 100 : undefined}
                      value={discountInput}
                      onChange={(e) => setDiscountInput(e.target.value)}
                      className="w-20 h-7 text-right text-sm"
                    />
                  </div>
                  <span className="w-28 text-right font-medium text-green-700">
                    {discountAmt > 0
                      ? `-₹${discountAmt.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
                      : "—"}
                  </span>
                </div>
                <div className="flex gap-8">
                  <span className="text-muted-foreground">GST (18%)</span>
                  <span className="w-28 text-right font-medium">
                    ₹{tax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="mt-1 flex gap-8 border-2 border-black bg-[#024BAB]/5 px-3 py-2 text-base font-bold">
                  <span>Total</span>
                  <span className="w-28 text-right">
                    ₹
                    {total.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>
              </div>
            </div>

            {/* ── WhatsApp Opt-In + Submit ── */}
            <DialogFooter>
              <div className="w-full space-y-3">
                {(() => {
                  const selectedClientId = form.watch("clientId");
                  const selectedClient = clients.find(
                    (c) => String(c.id ?? c._id) === String(selectedClientId),
                  );
                  const hasPhone = !!(
                    (selectedClient as any)?.phone ||
                    (selectedClient as any)?.whatsapp
                  );
                  if (!selectedClientId) return null;
                  return (
                    <div
                      style={{
                        border: `1.5px solid ${waOptIn ? WA_GREEN : "#e2e8f0"}`,
                        borderRadius: 10,
                        padding: "12px 14px",
                        background: waOptIn ? "#f0fdf4" : "#fafafa",
                        transition: "all 0.2s",
                      }}
                    >
                      <label
                        className="flex items-start gap-3 cursor-pointer select-none"
                        htmlFor="wa-optin-checkbox"
                      >
                        <input
                          id="wa-optin-checkbox"
                          type="checkbox"
                          checked={waOptIn}
                          onChange={(e) => setWaOptIn(e.target.checked)}
                          style={{
                            marginTop: 3,
                            accentColor: WA_GREEN,
                            width: 16,
                            height: 16,
                            flexShrink: 0,
                          }}
                        />
                        <span>
                          <span
                            className="font-semibold text-sm"
                            style={{ color: waOptIn ? "#15803d" : "#374151" }}
                          >
                            📲 Send this invoice to{" "}
                            {selectedClient?.name ?? "client"} on WhatsApp
                          </span>
                          <span
                            className="block text-xs mt-1"
                            style={{ color: "#6b7280", lineHeight: 1.5 }}
                          >
                            By checking this box, you confirm that{" "}
                            <strong>
                              {selectedClient?.name ?? "the client"}
                            </strong>{" "}
                            has agreed to receive invoice and payment
                            notifications from Pixelate Studio on WhatsApp.
                            {!hasPhone && (
                              <span className="block mt-1 text-amber-600 font-medium">
                                ⚠️ No WhatsApp number saved for this client. Add
                                their number in the client profile first.
                              </span>
                            )}
                          </span>
                        </span>
                      </label>
                    </div>
                  );
                })()}

                <Button type="submit" size="lg" className="w-full">
                  {waOptIn
                    ? "Create Invoice & Send on WhatsApp ✓"
                    : "Create & Download PDF"}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
