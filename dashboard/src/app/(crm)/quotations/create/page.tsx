"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Combobox } from "@/components/ui/combobox";
import { apiFetch } from "@/lib/api-fetch";
import { sendQuotation } from "@/lib/send-docs";
import { formatCurrency } from "@/lib/currency";
import { saveProspect } from "@/lib/save-prospect";
import { lineTotal, quotationTotal } from "@/lib/quotation-total";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, Save, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

/** clientId while the client is being typed in by hand instead of picked. */
const NEW_CLIENT = "new";

const quotationSchema = z.object({
  title: z.string().min(1, "Title is required"),
  subtitle: z.string().optional(),
  date: z.string(),
  clientId: z.string().min(1, "Client is required"),
  objective: z.string().min(1, "Objective is required"),
  purpose: z.string().min(1, "Purpose is required"),
  scope: z.array(z.object({ value: z.string() })),
  deliverables: z.array(z.object({ value: z.string() })),
  timeline: z.array(
    z.object({
      phase: z.string(),
      description: z.string(),
      duration: z.string(),
    }),
  ),
  lineItems: z.array(
    z.object({
      name: z.string(),
      qty: z.number(),
      unitPrice: z.number(),
      tax: z.number(),
      total: z.number(),
    }),
  ),
  services: z.array(
    z.object({
      serviceName: z.string(),
      qty: z.number(),
      price: z.number(),
      total: z.number(),
    }),
  ),
  modules: z.array(
    z.object({
      moduleName: z.string(),
      description: z.string(),
      status: z.enum(["Planned", "Ongoing", "Completed"]),
    }),
  ),
  notes: z.string().optional(),
  paymentTerms: z.string().optional(),
  validUntil: z.string().optional(),
  outOfScope: z.string().optional(),
  customTerms: z.string().optional(),
  newClientName: z.string().optional(),
  newClientPhone: z.string().optional(),
  newClientEmail: z.string().optional(),
}).superRefine((d, ctx) => {
  if (d.clientId !== NEW_CLIENT) return;
  if (!d.newClientName?.trim()) ctx.addIssue({ code: "custom", path: ["newClientName"], message: "Client name is required" });
  const email = d.newClientEmail?.trim();
  if (email && !/^\S+@\S+\.\S+$/.test(email)) ctx.addIssue({ code: "custom", path: ["newClientEmail"], message: "Enter a valid email" });
});

type QuotationFormData = z.infer<typeof quotationSchema>;

export default function CreateQuotationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const { toast } = useToast();
  const [clients, setClients] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<QuotationFormData>({
    resolver: zodResolver(quotationSchema),
    defaultValues: {
      date: new Date().toISOString().split("T")[0],
      scope: [{ value: "" }],
      deliverables: [{ value: "" }],
      timeline: [{ phase: "", description: "", duration: "" }],
      lineItems: [{ name: "", qty: 1, unitPrice: 0, tax: 0, total: 0 }],
      services: [{ serviceName: "", qty: 1, price: 0, total: 0 }],
      modules: [{ moduleName: "", description: "", status: "Planned" }],
    },
  });

  const {
    fields: scopeFields,
    append: appendScope,
    remove: removeScope,
  } = useFieldArray({
    control,
    name: "scope",
  });

  const {
    fields: deliverableFields,
    append: appendDeliverable,
    remove: removeDeliverable,
  } = useFieldArray({
    control,
    name: "deliverables",
  });

  const {
    fields: timelineFields,
    append: appendTimeline,
    remove: removeTimeline,
  } = useFieldArray({
    control,
    name: "timeline",
  });

  const {
    fields: lineItemFields,
    append: appendLineItem,
    remove: removeLineItem,
  } = useFieldArray({
    control,
    name: "lineItems",
  });

  const {
    fields: serviceFields,
    append: appendService,
    remove: removeService,
    replace: replaceServices,
  } = useFieldArray({
    control,
    name: "services",
  });

  const {
    fields: moduleFields,
    append: appendModule,
    remove: removeModule,
    replace: replaceModules,
  } = useFieldArray({
    control,
    name: "modules",
  });

  useEffect(() => {
    (async () => {
      const res = await apiFetch("/api/clients");
      if (res.ok) {
        const data = await res.json();
        setClients(data);
      }
    })();
  }, []);

  // ?client=ID: opened from a demo shoot that converted
  const presetClient = searchParams.get("client");
  useEffect(() => {
    if (presetClient && !editId) setValue("clientId", presetClient);
  }, [presetClient, editId, setValue]);

  useEffect(() => {
    if (!editId) return;

    (async () => {
      try {
        const res = await apiFetch(`/api/quotations/${editId}`);
        if (!res.ok) throw new Error("Failed to fetch quotation");
        const quotation = await res.json();

        setIsEditMode(true);
        setValue("title", quotation.title || "");
        setValue("subtitle", quotation.subtitle || "");
        setValue(
          "date",
          quotation.date?.split("T")[0] ||
            new Date().toISOString().split("T")[0],
        );
        setValue("clientId", quotation.clientId || "");
        setValue("objective", quotation.objective || "");
        setValue("purpose", quotation.purpose || "");
        setValue("notes", quotation.notes || "");
        setValue("paymentTerms", quotation.paymentTerms || "");
        setValue("validUntil", String(quotation.validUntil || "").split("T")[0]);
        setValue("outOfScope", [quotation.outOfScope || []].flat().join("\n"));
        setValue("customTerms", [quotation.customTerms || []].flat().join("\n"));

        if (quotation.scope && quotation.scope.length > 0) {
          setValue(
            "scope",
            quotation.scope.map((s: string) => ({ value: s })),
          );
        }

        if (quotation.deliverables && quotation.deliverables.length > 0) {
          setValue(
            "deliverables",
            quotation.deliverables.map((d: string) => ({ value: d })),
          );
        }

        if (quotation.timeline && quotation.timeline.length > 0) {
          setValue("timeline", quotation.timeline);
        }

        if (quotation.lineItems && quotation.lineItems.length > 0) {
          setValue(
            "lineItems",
            quotation.lineItems.map((l: any) => ({
              name: l.name || "",
              qty: Number(l.qty) || 1,
              unitPrice: Number(l.unitPrice) || 0,
              tax: Number(l.tax) || 0,
              total: Number(l.total) || 0,
            })),
          );
        }

        if (quotation.services && quotation.services.length > 0) {
          setValue("services", quotation.services);
        }

        if (quotation.modules && quotation.modules.length > 0) {
          setValue("modules", quotation.modules);
        }
      } catch (error: any) {
        console.error("Error loading quotation:", error);
        toast({
          title: "Error",
          description: "Failed to load quotation for editing",
          variant: "destructive",
        });
      }
    })();
  }, [editId, setValue, toast]);

  const [catalogue, setCatalogue] = useState<string[] | null>(null); // null = still loading
  useEffect(() => {
    apiFetch("/api/services")
      .then((r) => (r.ok ? r.json() : []))
      .then((list: any[]) => setCatalogue([...new Set(list.map((x) => x.name).filter(Boolean))] as string[]))
      .catch(() => setCatalogue([]));
  }, []);

  // Tick a service from the Services page to add it; price is filled in later by hand.
  const toggleService = (name: string) => {
    const rows = watch("services").filter((r) => r.serviceName.trim());
    replaceServices(
      rows.some((r) => r.serviceName === name)
        ? rows.filter((r) => r.serviceName !== name)
        : [...rows, { serviceName: name, qty: 1, price: 0, total: 0 }],
    );
  };

  const [moduleList, setModuleList] = useState<{ name: string; description?: string }[] | null>(null); // null = still loading
  useEffect(() => {
    apiFetch("/api/modules")
      .then((r) => (r.ok ? r.json() : []))
      .then(setModuleList)
      .catch(() => setModuleList([]));
  }, []);

  const toggleModule = (name: string, description = "") => {
    const rows = watch("modules").filter((r) => r.moduleName.trim());
    replaceModules(
      rows.some((r) => r.moduleName === name)
        ? rows.filter((r) => r.moduleName !== name)
        : [...rows, { moduleName: name, description, status: "Planned" }],
    );
  };

  // Totals are worked out on every keystroke, never stored in the form, so they can't lag behind the inputs.
  const watchLineItems = watch("lineItems");
  const watchServices = watch("services");
  const grandTotal = quotationTotal({
    lineItems: watchLineItems.map((l) => ({ ...l, total: lineTotal(l) })),
    services: watchServices,
  });

  const onInvalid = () =>
    toast({ title: "Not saved", description: "Some required fields are missing. Check the fields marked with *.", variant: "destructive" });

  const isNewClient = watch("clientId") === NEW_CLIENT;

  /** Saves the typed-in client to Clients, or reuses the one that already has this phone or email. */
  const saveNewClient = async (name: string, phone: string, email: string) => {
    const { client, existed } = await saveProspect(clients, { name, phone, email, source: "Quotation" });
    if (existed) toast({ title: "Client already saved", description: `This phone or email belongs to ${client.name}, so the quotation was linked to them.` });
    else setClients((prev) => [...prev, client]);
    // Now a normal picked client, so saving again after an error can't add them twice.
    setValue("clientId", String(client._id || client.id));
    return client;
  };

  const onSubmit = async ({ newClientName, newClientPhone, newClientEmail, ...data }: QuotationFormData) => {
    setSaving(true);
    try {
      const client = data.clientId === NEW_CLIENT
        ? await saveNewClient(newClientName!.trim(), (newClientPhone || "").trim(), (newClientEmail || "").trim())
        : null;
      const payload = {
        ...data,
        ...(client && { clientId: String(client._id || client.id), clientName: client.name }),
        scope: data.scope.map((s) => s.value).filter(Boolean),
        deliverables: data.deliverables.map((d) => d.value).filter(Boolean),
        lineItems: data.lineItems.map((l) => ({ ...l, total: lineTotal(l) })),
        services: data.services.map((s) => ({ ...s, total: s.qty * s.price })),
        outOfScope: (data.outOfScope || "").split("\n").map((t) => t.trim()).filter(Boolean),
        customTerms: (data.customTerms || "").split("\n").map((t) => t.trim()).filter(Boolean),
        status: "DRAFT",
      };

      const quoteClient = client ?? clients.find((c: any) => String(c._id || c.id) === String(data.clientId));

      if (isEditMode && editId) {
        const res = await apiFetch(`/api/quotations/${editId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Failed to update quotation");

        const updated = await res.json();
        router.push(`/quotations/${updated._id || updated.id || editId}/view`);
        sendQuotation({ ...payload, _id: editId, ...updated }, quoteClient, "Quotation updated");
      } else {
        const res = await apiFetch("/api/quotations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error("Failed to create quotation");

        const created = await res.json();
        router.push(`/quotations/${created._id || created.id}/view`);
        sendQuotation({ ...payload, ...created }, quoteClient, "Quotation created");
      }
    } catch (error: any) {
      console.error("Error saving quotation:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create quotation",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-6 font-headline">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tight">
            {editId ? "Edit Quotation" : "Create Quotation"}
          </h1>
          <p className="text-muted-foreground mt-1">
            Build a professional proposal
          </p>
        </div>
        <Button onClick={handleSubmit(onSubmit, onInvalid)} disabled={saving} size="lg">
          <Save className="mr-2 h-4 w-4" />
          {saving ? "Saving..." : "Save Quotation"}
        </Button>
      </header>

      <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
        {}
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Proposal Details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
            <div>
              <label className="text-sm font-semibold">Proposal Title *</label>
              <Input
                {...register("title")}
                placeholder="e.g., Website Development for Acme Corp — Modern responsive site"
              />
              {errors.title && (
                <p className="text-red-600 text-sm mt-1">
                  {errors.title.message}
                </p>
              )}
            </div>
            <div>
              <label className="text-sm font-semibold">
                Subtitle / Tagline
              </label>
              <Input
                {...register("subtitle")}
                placeholder="Optional: short tagline or project summary (e.g., Improve conversion rate)"
              />
            </div>
              <div>
                <label className="text-sm font-semibold">Proposal Date *</label>
                <Input type="date" {...register("date")} />
              </div>
              <div>
                <label className="text-sm font-semibold">Valid Until</label>
                <Input type="date" min={watch("date")} {...register("validUntil")} />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold">{isNewClient ? "New Client Name *" : "Client *"}</label>
                  <button
                    type="button"
                    className="text-xs font-bold text-[#024BAB] underline"
                    onClick={() => setValue("clientId", isNewClient ? "" : NEW_CLIENT)}
                  >
                    {isNewClient ? "Choose from list" : "+ New client"}
                  </button>
                </div>
                {isNewClient ? (
                  <Input {...register("newClientName")} placeholder="Client or business name" />
                ) : (
                <Combobox
                  options={clients.map((c: any) => ({ value: String(c._id || c.id), label: c.name, image: c.logo || "" }))}
                  value={watch("clientId")}
                  onChange={(v) => setValue("clientId", v, { shouldValidate: true })}
                  placeholder="Select client"
                  searchPlaceholder="Search clients..."
                />
                )}
                {(isNewClient ? errors.newClientName : errors.clientId) && (
                  <p className="text-red-600 text-sm mt-1">
                    {(isNewClient ? errors.newClientName : errors.clientId)?.message}
                  </p>
                )}
              </div>
              {isNewClient && (
                <>
                  <div>
                    <label className="text-sm font-semibold">Phone</label>
                    <Input type="tel" {...register("newClientPhone")} placeholder="Needed to send on WhatsApp" />
                  </div>
                  <div>
                    <label className="text-sm font-semibold">Email</label>
                    <Input {...register("newClientEmail")} placeholder="Needed to send by email" />
                    {errors.newClientEmail && <p className="text-red-600 text-sm mt-1">{errors.newClientEmail.message}</p>}
                  </div>
                  <p className="text-xs text-muted-foreground md:col-span-2 lg:col-span-3">
                    Saved to Clients along with the quotation. They get no login or welcome mail until the quotation is approved.
                  </p>
                </>
              )}
          </CardContent>
        </Card>

        {}
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Project Information</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div>
              <label className="text-sm font-semibold">Objective *</label>
              <Textarea
                {...register("objective")}
                rows={3}
                placeholder="Describe the primary objective (e.g., Increase leads by 30%, launch product landing page)
Examples: Improve conversion, migrate to headless CMS, launch e-commerce feature"
              />
              {errors.objective && (
                <p className="text-red-600 text-sm mt-1">
                  {errors.objective.message}
                </p>
              )}
            </div>
            <div>
              <label className="text-sm font-semibold">Purpose *</label>
              <Textarea
                {...register("purpose")}
                rows={3}
                placeholder="Explain the business purpose and expected outcome (e.g., modernize brand presence, reduce maintenance cost)"
              />
              {errors.purpose && (
                <p className="text-red-600 text-sm mt-1">
                  {errors.purpose.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {}
        <Card className="border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Scope of Work</CardTitle>
            <Button
              type="button"
              size="sm"
              onClick={() => appendScope({ value: "" })}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid grid-cols-12 gap-2 items-center text-sm font-medium text-gray-600 mb-2">
              <div className="col-span-11">Scope Item</div>
              <div className="col-span-1 text-center">Action</div>
            </div>
            {scopeFields.map((field, idx) => (
              <div key={field.id} className="flex gap-2">
                <Input
                  {...register(`scope.${idx}.value`)}
                  placeholder="e.g., Design homepage; Implement CMS; Integrate payment gateway"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeScope(idx)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {}
        <Card className="border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Deliverables</CardTitle>
            <Button
              type="button"
              size="sm"
              onClick={() => appendDeliverable({ value: "" })}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid grid-cols-12 gap-2 items-center text-sm font-medium text-gray-600 mb-2">
              <div className="col-span-11">Deliverable</div>
              <div className="col-span-1 text-center">Action</div>
            </div>
            {deliverableFields.map((field, idx) => (
              <div key={field.id} className="flex gap-2">
                <Input
                  {...register(`deliverables.${idx}.value`)}
                  placeholder="e.g., Responsive website, Admin dashboard, Deployment to production"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeDeliverable(idx)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
        </div>

        {}
        <Card className="border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Project Timeline</CardTitle>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                appendTimeline({ phase: "", description: "", duration: "" })
              }
            >
              <Plus className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {timelineFields.map((field, idx) => (
              <div
                key={field.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start"
              >
                <Input
                  {...register(`timeline.${idx}.phase`)}
                  placeholder="e.g., Discovery, Design, Development"
                  className="sm:col-span-3"
                />
                <Input
                  {...register(`timeline.${idx}.description`)}
                  placeholder="Brief description of this phase (responsibilities & output)"
                  className="sm:col-span-6"
                />
                <Input
                  {...register(`timeline.${idx}.duration`)}
                  placeholder="e.g., 2 weeks, 1 month"
                  className="sm:col-span-2"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeTimeline(idx)}
                  className="sm:col-span-1"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {}
        <Card className="border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Services</CardTitle>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                appendService({ serviceName: "", qty: 1, price: 0, total: 0 })
              }
            >
              <Plus className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {catalogue === null ? (
              <Skeleton className="h-9 w-full" />
            ) : catalogue.length > 0 ? (
              <div className="flex flex-wrap gap-2 pb-2">
                {catalogue.map((name) => {
                  const on = watchServices.some((r) => r.serviceName === name);
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleService(name)}
                      className={`border-2 border-black px-3 py-1.5 text-xs font-bold ${on ? "bg-[#024BAB] text-white" : "bg-white hover:bg-[#024BAB]/10"}`}
                    >
                      {on ? "✓ " : "+ "}{name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No saved services yet. Add them on the Services page and they will show here.</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {serviceFields.map((field, idx) => (
                <div key={field.id} className="flex gap-2 items-center">
                  <Input {...register(`services.${idx}.serviceName`)} placeholder="e.g., Frontend Development, SEO Audit" />
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove service" onClick={() => removeService(idx)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {}
        <Card className="border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Pricing Breakdown</CardTitle>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                appendLineItem({
                  name: "",
                  qty: 1,
                  unitPrice: 0,
                  tax: 0,
                  total: 0,
                })
              }
            >
              <Plus className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="hidden sm:grid grid-cols-12 gap-2 items-center text-sm font-medium text-gray-600 mb-2">
              <div className="col-span-4">Item / Description</div>
              <div className="col-span-1">Qty</div>
              <div className="col-span-2">Price</div>
              <div className="col-span-1">Tax %</div>
              <div className="col-span-3 text-right pr-2">Total</div>
              <div className="col-span-1 text-center">Action</div>
            </div>
            {lineItemFields.map((field, idx) => (
              <div key={field.id} className="grid grid-cols-3 sm:grid-cols-12 gap-2 items-end">
                <Input
                  {...register(`lineItems.${idx}.name`)}
                  aria-label="Item"
                  placeholder="e.g., Website design and development"
                  className="col-span-3 sm:col-span-4"
                />
                {([["qty", "Qty", "sm:col-span-1"], ["unitPrice", "Price", "sm:col-span-2"], ["tax", "Tax %", "sm:col-span-1"]] as const).map(([key, label, span]) => (
                  <div key={key} className={span}>
                    <span className="sm:hidden text-xs font-medium text-gray-600">{label}</span>
                    <Input
                      type="number"
                      min={0}
                      step="any"
                      aria-label={label}
                      onFocus={(e) => e.target.select()}
                      {...register(`lineItems.${idx}.${key}`, { setValueAs: (v) => Number(v) || 0 })}
                    />
                  </div>
                ))}
                <div className="col-span-2 sm:col-span-3 h-10 flex items-center justify-end pr-2 font-bold tabular-nums whitespace-nowrap">
                  {formatCurrency(lineTotal(watchLineItems[idx]))}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remove item"
                  onClick={() => removeLineItem(idx)}
                  className="sm:col-span-1 justify-self-end sm:justify-self-center"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <div className="flex items-center justify-between border-t-2 border-black pt-3">
              <span className="font-bold">Grand Total</span>
              <span className="text-xl font-black tabular-nums">{formatCurrency(grandTotal)}</span>
            </div>
          </CardContent>
        </Card>

        {}
        <Card className="border-2 border-black">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Modules & Features</CardTitle>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                appendModule({
                  moduleName: "",
                  description: "",
                  status: "Planned",
                })
              }
            >
              <Plus className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {moduleList === null ? (
              <Skeleton className="h-9 w-full" />
            ) : moduleList.length > 0 ? (
              <div className="flex flex-wrap gap-2 pb-2">
                {moduleList.map((m) => {
                  const on = watch("modules").some((r) => r.moduleName === m.name);
                  return (
                    <button
                      key={m.name}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleModule(m.name, m.description)}
                      className={`border-2 border-black px-3 py-1.5 text-xs font-bold ${on ? "bg-[#024BAB] text-white" : "bg-white hover:bg-[#024BAB]/10"}`}
                    >
                      {on ? "✓ " : "+ "}{m.name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No saved modules yet. Add them on the Modules page and they will show here.</p>
            )}
            <div className="grid grid-cols-12 gap-2 items-center text-sm font-medium text-gray-600 mb-2">
              <div className="col-span-4">Module</div>
              <div className="col-span-5">Description</div>
              <div className="col-span-2 text-center">Status</div>
              <div className="col-span-1 text-center">Action</div>
            </div>
            {moduleFields.map((field, idx) => (
              <div
                key={field.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start"
              >
                <Input
                  {...register(`modules.${idx}.moduleName`)}
                  placeholder="e.g., Blog Module, E-commerce Cart"
                  className="sm:col-span-4"
                />
                <Input
                  {...register(`modules.${idx}.description`)}
                  placeholder="Short description or responsibilities for this module"
                  className="sm:col-span-5"
                />
                <select
                  {...register(`modules.${idx}.status`)}
                  className="sm:col-span-2 h-10 border-2 border-black bg-white px-2 text-sm"
                >
                  <option value="Planned">Planned</option>
                  <option value="Ongoing">Ongoing</option>
                  <option value="Completed">Completed</option>
                </select>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeModule(idx)}
                  className="sm:col-span-1"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {}
        <Card className="border-2 border-black">
          <CardHeader>
            <CardTitle>Additional Information</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div>
              <label className="text-sm font-semibold">Notes</label>
              <Textarea
                {...register("notes")}
                rows={3}
                placeholder="Additional notes for the client, assumptions, or exclusions"
              />
            </div>
            <div>
              <label className="text-sm font-semibold">Payment Terms</label>
              <Textarea
                {...register("paymentTerms")}
                rows={3}
                placeholder="e.g., 50% advance, 30% on milestone, 20% on delivery. Include invoice schedule and payment methods."
              />
            </div>
            <div>
              <label className="text-sm font-semibold">Not Included (one per line)</label>
              <Textarea
                {...register("outOfScope")}
                rows={3}
                placeholder={"e.g., Domain and hosting charges\nAd spend\nContent writing"}
              />
            </div>
            <div>
              <label className="text-sm font-semibold">Extra Terms for this Quotation (one per line)</label>
              <Textarea
                {...register("customTerms")}
                rows={3}
                placeholder="Printed after your standard terms from Settings"
              />
            </div>
          </CardContent>
        </Card>

        {}
        <div className="flex gap-4 justify-end">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving} size="lg">
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Saving..." : editId ? "Save Changes" : "Create Quotation"}
          </Button>
        </div>
      </form>
    </div>
  );
}
