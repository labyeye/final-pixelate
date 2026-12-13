"use client";

import React from "react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Combobox } from "@/components/ui/combobox";
import { Switch } from "@/components/ui/switch";
import { ClientAvatar } from "@/components/ui/client-avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { apiFetch } from "@/lib/api-fetch";

const schema = z.object({
  title: z.string().min(2, "Enter a project title"),
  clientId: z.string().min(1, "Choose a client"),
  services: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        amount: z.number().min(0).optional(),
      }),
    )
    .min(1, "Choose at least one service"),
  deliveryDate: z.date({ required_error: "Choose a delivery date" }),
  // "" must pass, or a project without a URL can never be saved
  workUrl: z.string().url("Enter a full link starting with https://").or(z.literal("")).optional(),
  brandLogo: z.string().optional(),
  amount: z.number().min(0),
  progress: z.number().min(0).max(100).optional(),
  assignees: z
    .array(
      z.object({
        id: z.union([z.string(), z.number()]),
        /** Only for people hired on contract; salaried staff are paid through HRMS. */
        contract: z.boolean().optional(),
        payout: z.number().min(0),
      }),
    )
    .optional(),
});

export type AddProjectFormProps = {
  clients: any[];
  services: any[];
  teamMembers: any[];
  onCreate?: (project: any) => void;
  initialValues?: any;
  editingId?: string | null;
};

export default function AddProjectForm({
  clients,
  services,
  teamMembers,
  onCreate,
  initialValues,
  editingId,
}: AddProjectFormProps) {
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      clientId: "",
      services: [],
      deliveryDate: undefined as any,
      workUrl: "",
      assignees: [],
      amount: 0,
      progress: 0,
      brandLogo: undefined as any,
    },
  });

  React.useEffect(() => {
    if (initialValues) {
      const mapped = {
        title: initialValues.title || "",
        clientId: initialValues.clientId
          ? String(initialValues.clientId)
          : initialValues.client
            ? String(initialValues.client)
            : "",
        services: (initialValues.services || []).map((s: any) => ({
          id: String(s.id ?? s._id ?? s),
          name: s.name ?? s.title ?? "",
          amount: s.amount ?? 0,
        })),
        deliveryDate: initialValues.deliveryDate
          ? new Date(initialValues.deliveryDate)
          : undefined,
        workUrl: initialValues.workUrl || "",
        amount: initialValues.amount ?? 0,
        progress: initialValues.progress ?? 0,
        assignees: (initialValues.assignees || []).map((a: any) => ({
          id: a.id ?? a,
          payout: Number(a.payout) || 0,
          contract: a.contract ?? Number(a.payout) > 0,
        })),
        brandLogo: initialValues.brandLogo ?? initialValues.logo ?? undefined,
      };
      form.reset(mapped);
    }
  }, [initialValues]);

  const handleCreate = async (values: z.infer<typeof schema>) => {
    try {
      const body = {
        title: values.title,
        clientId: values.clientId,
        services: values.services,
        deliveryDate: values.deliveryDate,
        workUrl: values.workUrl,
        brandLogo: values.brandLogo,
        amount: values.amount,
        progress: values.progress ?? 0,
        assignees: (values.assignees || []).map((a) => ({ ...a, payout: a.contract ? a.payout : 0 })),
      };
      const res = await apiFetch(
        editingId ? `/api/projects/${editingId}` : "/api/projects",
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify(body),
          headers: { "Content-Type": "application/json" },
        },
      );
      if (!res.ok) throw new Error("Failed to create project");
      const created = await res.json();
      form.reset();
      if (onCreate) onCreate(created);
    } catch (err) {
      console.error("Failed to create project", err);
    }
  };

  const section = (title: string) => <h3 className="border-b-2 border-black pb-1 text-xs font-bold uppercase tracking-wider">{title}</h3>;
  const chosenServices = form.watch("services") || [];
  const team = form.watch("assignees") || [];
  const setTeam = (next: typeof team) => form.setValue("assignees", next, { shouldDirty: true });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-6">
        <div className="space-y-3">
          {section("Project")}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <FormField
              name="clientId"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Client</FormLabel>
                  <FormControl>
                    <Combobox
                      options={(clients || []).map((c) => ({ value: String(c.id ?? c._id), label: c.name, image: c.logo || "" }))}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Select client"
                      searchPlaceholder="Search clients..."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="title"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Project Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Company website" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <FormField
          name="services"
          control={form.control}
          render={({ field }) => (
            <FormItem className="space-y-3">
              {section("Services")}
              <div className="flex flex-wrap gap-2">
                {(services || []).map((s) => {
                  const serviceId = String(s.id ?? s._id);
                  const on = chosenServices.some((x) => String(x.id) === serviceId);
                  return (
                    <button
                      key={serviceId}
                      type="button"
                      aria-pressed={on}
                      onClick={() => field.onChange(on ? chosenServices.filter((x) => String(x.id) !== serviceId) : [...chosenServices, { id: serviceId, name: s.name, amount: 0 }])}
                      className={`border-2 border-black px-3 py-1.5 text-xs font-bold ${on ? "bg-[#024BAB] text-white" : "bg-white hover:bg-[#024BAB]/10"}`}
                    >
                      {on ? "✓ " : "+ "}{s.name}
                    </button>
                  );
                })}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-3">
          {section("Team")}
          <div className="divide-y-2 divide-black/10 border-2 border-black bg-white">
            {(teamMembers || []).map((m) => {
              const memberId = m.id ?? m._id;
              const chosen = team.find((a) => String(a.id) === String(memberId));
              const update = (patch: object) => setTeam(team.map((a) => (String(a.id) === String(memberId) ? { ...a, ...patch } : a)));
              return (
                <div key={String(memberId)} className="flex min-h-[52px] flex-wrap items-center gap-3 px-3 py-2">
                  <label className="flex flex-1 items-center gap-2 text-sm font-medium">
                    <Checkbox
                      checked={!!chosen}
                      onCheckedChange={(on) => setTeam(on ? [...team, { id: memberId, payout: 0, contract: false }] : team.filter((a) => String(a.id) !== String(memberId)))}
                    />
                    <ClientAvatar src={m.avatar || m.avatarUrl} name={m.name} className="mr-0" />
                    {m.name}
                  </label>
                  {chosen && (
                    <label className="flex items-center gap-2 text-xs font-bold">
                      <Switch checked={!!chosen.contract} onCheckedChange={(contract) => update({ contract })} />
                      On contract
                    </label>
                  )}
                  {chosen?.contract && (
                    <Input type="number" min={0} aria-label={`Contract amount for ${m.name}`} placeholder="Contract amount ₹" className="w-40" value={chosen.payout || ""} onChange={(e) => update({ payout: Number(e.target.value || 0) })} />
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">Salaried staff are paid through HRMS. Switch on “On contract” only to pay someone separately for this project.</p>
        </div>

        <div className="space-y-3">
          {section("Timeline & value")}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <FormField
              name="deliveryDate"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Delivery Date</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      value={field.value && !Number.isNaN(field.value.getTime()) ? field.value.toLocaleDateString("en-CA") : ""}
                      onChange={(e) => field.onChange(e.target.value ? new Date(`${e.target.value}T00:00:00`) : undefined)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="amount"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Project Amount (₹)</FormLabel>
                  <FormControl>
                    <Input placeholder="0" type="number" min={0} value={field.value || ""} onChange={(e) => field.onChange(Number(e.target.value || 0))} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {editingId && (
              <>
                <FormField
                  name="progress"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Progress (%)</FormLabel>
                      <FormControl>
                        <Input placeholder="0" type="number" min={0} max={100} value={field.value ?? 0} onChange={(e) => field.onChange(Number(e.target.value || 0))} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name="workUrl"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Project Work URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}
          </div>
        </div>

        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          {editingId ? "Save Changes" : "Create Project"}
        </Button>
      </form>
    </Form>
  );
}
