"use client";

import { optimisticPatch } from "@/lib/optimistic";
import { TableRowsSkeleton } from "@/components/ui/skeletons";
import { Combobox } from "@/components/ui/combobox";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Clock3,
  Plus,
  RefreshCw,
  Users,
  Video,
  Wrench,
} from "lucide-react";
import { apiFetch } from "@/lib/api-fetch";
import { saveProspect } from "@/lib/save-prospect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatCard } from "@/components/ui/stat-card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { trendOf } from "@/lib/trend";
import { BookingCostRows, costsProblem, costsToSave, newCost, type CostRow } from "@/components/booking-cost-rows";
import { PlanShootsPanel } from "@/components/plan-shoots-panel";
import { monthOf, planRoomError, shootDays, type PlanRow } from "@/lib/plan-usage";

type BookingOption = {
  id: string;
  name?: string;
  title?: string;
  clientId?: string;
  jobRole?: string;
  hasPhone?: boolean;
  itemName?: string;
  category?: string;
  quantityAvailable?: number;
  unit?: string;
  price?: number;
};

type BookingOptions = {
  clients: BookingOption[];
  projects: BookingOption[];
  teamMembers: BookingOption[];
  inventory: BookingOption[];
  services: BookingOption[];
  teamTemplates: Array<{ name: string; status: string }>;
  plans: PlanRow[];
};

type ScheduleDraft = {
  /** Event shoots: which part of the event this slot covers. */
  functionName: string;
  date: string;
  startTime: string;
  endTime: string;
  venueName: string;
  venueAddress: string;
  teamMemberIds: string[];
  inventoryItems: Array<{ inventoryId: string; quantity: number }>;
};

type BookingItemDraft = {
  name: string;
  description: string;
  quantity: string;
  rate: string;
};

type BookingDraft = {
  clientId: string;
  projectId: string;
  title: string;
  dueDate: string;
  schedule: ScheduleDraft[];
  items: BookingItemDraft[];
  discount: string;
  applyGst: boolean;
  gstRate: string;
  notes: string;
  costs: CostRow[];
  isDemo: boolean;
  shootType: "social" | "event";
  eventType: string;
  /** "" until chosen by hand: then the plan is used while it has room. */
  planUse: "" | "included" | "extra";
  /** Set while the client is typed in by hand instead of picked. */
  newClient: { name: string; phone: string } | null;
};

type TeamNotice = { sent: string[]; failed: string[] };

type Booking = {
  _id: string;
  bookingNo: string;
  clientName: string;
  projectTitle?: string;
  title: string;
  schedule: Array<
    Omit<ScheduleDraft, "inventoryItems"> & {
      inventoryItems: Array<{
        inventoryId: string;
        quantity: number;
        itemName: string;
      }>;
        teamMembers: Array<{ memberId: string; name: string; jobRole: string }>;
    }
  >;
  items: Array<{ amount: number }>;
  totalAmount: number;
  status: string;
  invoiceNo?: string;
  invoiceStatus?: string;
  invoiceError?: string;
  clientId: string;
  isDemo?: boolean;
  shootType?: "social" | "event";
  eventType?: string;
  planUse?: "included" | "extra";
  reelsDone?: number;
  /** Who has been told on WhatsApp, by "s<slot>_<member id>". */
  teamTold?: Record<string, string>;
  demoOutcome?: "waiting" | "converted" | "lost";
  costs?: Array<Partial<Omit<CostRow, "amount">> & { label: string; amount: number }>;
  feedback?: string;
  createdAt: string;
};

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const createScheduleDraft = (): ScheduleDraft => ({
  functionName: "",
  date: today(),
  startTime: "",
  endTime: "",
  venueName: "",
  venueAddress: "",
  teamMemberIds: [],
  inventoryItems: [],
});

const createBookingDraft = (): BookingDraft => ({
  clientId: "",
  projectId: "",
  title: "",
  dueDate: "",
  schedule: [createScheduleDraft()],
  items: [{ name: "Social media shoot", description: "", quantity: "1", rate: "" }],
  discount: "0",
  applyGst: false,
  gstRate: "18",
  notes: "",
  costs: [],
  isDemo: false,
  shootType: "social",
  eventType: "",
  planUse: "",
  newClient: null,
});

const EVENT_TYPES = ["Wedding", "Pre-wedding", "Engagement", "Birthday", "Corporate event", "Product launch", "Conference", "Concert", "Religious event"];
const SERVICE_NAME = { social: "Social media shoot", event: "Event shoot" };

/** The two messages Meta must approve before the team can be messaged any time. */
const TEAM_TEMPLATES = [
  {
    name: "shoot_assigned_team", category: "UTILITY", language: "en", footer: "Pixelate Nest | pixelatenest.com",
    body: "Hello {{1}},\n\nYou have been assigned to the following shoot.\n\n*Shoot:* {{2}}\n*Type:* {{3}}\n*Date and time:* {{4}}\n*Venue:* {{5}}\n\n*Client:* {{6}}\n*Client phone:* {{7}}\n*Equipment:* {{8}}\n\nPlease check your equipment and reach the venue on time. If you are not available, reply to this message as soon as possible.\n\nThank you,\nTeam Pixelate Nest",
    variables: ["name", "shoot", "type", "when", "where", "client", "client_phone", "gear"],
    exampleValues: ["Rahul", "Sharma wedding, Reception", "Event shoot: Wedding", "12 Jan 2027, 17:00 to 23:00", "Hotel Maurya, Patna", "Amit Sharma", "9876543210", "Sony A7 x1, Tripod x2"],
  },
  {
    name: "shoot_unassigned_team", category: "UTILITY", language: "en", footer: "Pixelate Nest | pixelatenest.com",
    body: "Hello {{1}},\n\nPlease note that you are no longer required for the following shoot.\n\n*Shoot:* {{2}}\n*Date and time:* {{3}}\n*Reason:* {{4}}\n\nNo action is needed from you. For any question, please contact the office.\n\nThank you,\nTeam Pixelate Nest",
    variables: ["name", "shoot", "when", "reason"],
    exampleValues: ["Rahul", "Sharma wedding, Reception", "12 Jan 2027, 17:00 to 23:00", "The team was changed"],
  },
];

const teamNote = (notice?: TeamNotice) =>
  [
    notice?.sent.length && `WhatsApp sent to ${notice.sent.join(", ")}.`,
    notice?.failed.length && `WhatsApp NOT sent to ${notice.failed.join(", ")}.`,
  ].filter(Boolean).join(" ");

const costOf = (booking: Booking) =>
  (booking.costs || []).reduce((sum, cost) => sum + Number(cost.amount || 0), 0);

const formatCurrency = (amount: number) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value: string) => {
  if (!value) return "Date not set";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const fieldClass =
  "h-10 w-full rounded-md border border-black/20 bg-white px-3 text-sm outline-none transition focus:border-[#024BAB] focus:ring-2 focus:ring-[#024BAB]/20";

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [options, setOptions] = useState<BookingOptions>({
    clients: [],
    projects: [],
    teamMembers: [],
    inventory: [],
    services: [],
    teamTemplates: [],
    plans: [],
  });
  const [loading, setLoading] = useState(true);
  const [optionsReady, setOptionsReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<BookingDraft>(createBookingDraft);
  const [saving, setSaving] = useState(false);
  const [busyBookingId, setBusyBookingId] = useState("");
  const [costsFor, setCostsFor] = useState<Booking | null>(null);
  const [costs, setCosts] = useState<CostRow[]>([]);
  const [teamFor, setTeamFor] = useState<Booking | null>(null);
  const [team, setTeam] = useState<string[][]>([]);
  const [typeFilter, setTypeFilter] = useState<"all" | "social" | "event">("all");
  const { toast } = useToast();

  const loadData = async () => {
    setLoadError("");
    try {
      const get = async (url: string) => {
        const res = await apiFetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error("Could not load bookings or booking options.");
        return res.json();
      };
      // the table needs only the bookings, so it does not wait for the form's options
      const [, optionsData] = await Promise.all([
        get("/api/bookings").then((rows) => {
          setBookings(Array.isArray(rows) ? rows : []);
          setLoading(false);
        }),
        get("/api/bookings/options"),
      ]);
      setOptions({
        clients: Array.isArray(optionsData.clients) ? optionsData.clients : [],
        projects: Array.isArray(optionsData.projects) ? optionsData.projects : [],
        teamMembers: Array.isArray(optionsData.teamMembers)
          ? optionsData.teamMembers
          : [],
        inventory: Array.isArray(optionsData.inventory)
          ? optionsData.inventory
          : [],
        services: Array.isArray(optionsData.services) ? optionsData.services : [],
        teamTemplates: Array.isArray(optionsData.teamTemplates) ? optionsData.teamTemplates : [],
        plans: Array.isArray(optionsData.plans) ? optionsData.plans : [],
      });
      setOptionsReady(true);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not load bookings.";
      setLoadError(message);
      console.error("Failed to load shoot bookings:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const selectedProjects = useMemo(
    () => options.projects.filter((project) => project.clientId === form.clientId),
    [form.clientId, options.projects],
  );
  const days = shootDays(form.schedule);
  const plan = form.shootType === "social" && !form.isDemo && form.clientId
    ? options.plans.find((p) => p.clientId === form.clientId && p.monthly && days.some((d) => monthOf(p.months, d)))
    : undefined;
  const planProblem = plan ? planRoomError(plan.monthly!, plan.months, days) : "";
  const planUse = !plan ? "" : planProblem ? "extra" : form.planUse || "included";
  const included = planUse === "included";
  const subtotal = useMemo(
    () =>
      form.items.reduce(
        (sum, item) =>
          sum + Number(item.quantity || 0) * Number(item.rate || 0),
        0,
      ),
    [form.items],
  );
  const discount = Math.max(0, Number(form.discount || 0));
  const taxable = Math.max(0, subtotal - discount);
  const tax = form.applyGst
    ? (taxable * Math.max(0, Number(form.gstRate || 0))) / 100
    : 0;
  const total = taxable + tax;
  const upcoming = bookings.filter(
    (booking) =>
      booking.status !== "cancelled" &&
      (booking.schedule || []).some((slot) => slot.date >= today()),
  );
  const demos = bookings.filter((booking) => booking.isDemo && booking.status !== "cancelled");
  const convertedDemos = demos.filter((booking) => booking.demoOutcome === "converted");
  const demoCost = demos.reduce((sum, booking) => sum + costOf(booking), 0);
  const pendingInvoices = bookings.filter(
    (booking) => booking.invoiceStatus === "failed",
  );

  const shown = bookings.filter((booking) => typeFilter === "all" || (booking.shootType || "social") === typeFilter);
  const missingTemplates = TEAM_TEMPLATES.filter((t) => !options.teamTemplates.some((saved) => saved.name === t.name));
  const unapprovedTemplates = options.teamTemplates.filter((t) => t.status !== "APPROVED");

  const updateSchedule = (index: number, patch: Partial<ScheduleDraft>) => {
    setForm((current) => ({
      ...current,
      schedule: current.schedule.map((slot, slotIndex) =>
        slotIndex === index ? { ...slot, ...patch } : slot,
      ),
    }));
  };

  const toggleTeamMember = (index: number, memberId: string) => {
    const slot = form.schedule[index];
    const selected = slot.teamMemberIds.includes(memberId);
    updateSchedule(index, {
      teamMemberIds: selected
        ? slot.teamMemberIds.filter((id) => id !== memberId)
        : [...slot.teamMemberIds, memberId],
    });
  };

  const toggleInventory = (index: number, inventoryId: string) => {
    const slot = form.schedule[index];
    const selected = slot.inventoryItems.some(
      (item) => item.inventoryId === inventoryId,
    );
    updateSchedule(index, {
      inventoryItems: selected
        ? slot.inventoryItems.filter((item) => item.inventoryId !== inventoryId)
        : [...slot.inventoryItems, { inventoryId, quantity: 1 }],
    });
  };

  const updateItem = (index: number, patch: Partial<BookingItemDraft>) => {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));
  };

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const problem = costsProblem(form.costs);
    if (problem) {
      toast({ title: problem, variant: "destructive" });
      return;
    }
    if (!included && discount > subtotal) {
      toast({
        title: "Check the discount",
        description: "Discount cannot be greater than the service subtotal.",
        variant: "destructive",
      });
      return;
    }
    if (form.newClient ? !form.newClient.name.trim() : !form.clientId) {
      toast({ title: "Client is missing", description: "Pick a client, or type the new client's name.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      let clientId = form.clientId;
      if (form.newClient) {
        const list = await apiFetch("/api/clients?slim=1").then((r) => (r.ok ? r.json() : []));
        const { client, existed } = await saveProspect(list, { name: form.newClient.name.trim(), phone: form.newClient.phone.trim(), source: form.isDemo ? "Demo shoot" : "Shoot booking" });
        clientId = String(client._id || client.id);
        if (existed) toast({ title: "Client already saved", description: `This phone belongs to ${client.name}, so the booking was linked to them.` });
        // now a normal picked client, so saving again after an error can't add them twice
        setOptions((current) => ({ ...current, clients: [...current.clients.filter((c) => c.id !== clientId), { id: clientId, name: client.name }] }));
        setForm((current) => ({ ...current, clientId, newClient: null }));
      }
      const response = await apiFetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          isDemo: form.isDemo,
          shootType: form.shootType,
          eventType: form.eventType,
          ...(plan && { planId: plan.planId, planUse }),
          projectId: form.projectId || null,
          title: form.title,
          dueDate: form.dueDate,
          schedule: form.schedule.map((slot) => (form.shootType === "event" ? slot : { ...slot, functionName: "" })),
          items: form.items.map((item) => ({
            ...item,
            quantity: Number(item.quantity || 0),
            rate: Number(item.rate || 0),
          })),
          discount,
          gstRate: form.applyGst ? Number(form.gstRate || 0) : 0,
          notes: form.notes,
          costs: costsToSave(form.costs),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (result.expensesSaved === false)
        toast({ title: "Rent not added to Expenses", description: "The booking is saved. Open its costs and press Save costs to try again.", variant: "destructive" });
      if (!response.ok) {
        if (result.bookingId) {
          await loadData();
          setDialogOpen(false);
          setForm(createBookingDraft());
          toast({
            title: "Booking saved; invoice needs retry",
            description:
              "The booking is in the list. Use Retry invoice when the invoice service is available.",
            variant: "destructive",
          });
          return;
        }
        throw new Error(
          result.error || "Booking could not be saved.",
        );
      }
      toast({
        title: "Booking created",
        description: result.invoiceNo
          ? `Draft invoice ${result.invoiceNo} is ready in Invoicing. Set the booking to Confirmed to message the team.`
          : included
          ? "Part of the monthly plan, so no invoice was made. Set it to Confirmed to message the team."
          : "Free demo shoot, so no invoice was made. Set it to Confirmed to message the client and the team.",
      });
      setDialogOpen(false);
      setForm(createBookingDraft());
      await loadData();
    } catch (error) {
      toast({
        title: "Could not create booking",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (booking: Booking, status: string) => {
    setBusyBookingId(booking._id);
    try {
      const response = await optimisticPatch<any>(setBookings as any, (b) => b._id === booking._id, { status }, () =>
        apiFetch(`/api/bookings/${booking._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }),
      );
      const { notified, teamNotice } = await response.json().catch(() => ({}));
      const messageNote = notified === true ? " WhatsApp message sent to the client." : notified === false ? " WhatsApp message was NOT sent: check the client's phone and the template approval." : "";
      toast({ title: "Booking updated", description: `Status: ${status.replaceAll("_", " ")}.${messageNote} ${teamNote(teamNotice)}`, ...((notified === false || teamNotice?.failed.length) && { variant: "destructive" as const }) });
      await loadData();
    } catch (error) {
      toast({
        title: "Update failed",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusyBookingId("");
    }
  };

  /** Save the costs or the demo result of a booking. */
  const patchBooking = async (booking: Booking, patch: Partial<Booking>) => {
    setBusyBookingId(booking._id);
    try {
      await optimisticPatch<any>(setBookings as any, (b) => b._id === booking._id, patch, () =>
        apiFetch(`/api/bookings/${booking._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        }),
      );
      setCostsFor(null);
      toast({ title: "Saved" });
    } catch (error) {
      toast({ title: "Not saved", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setBusyBookingId("");
    }
  };

  /** A new booking with the same client, day and place. */
  const bookSameDay = (booking: Booking) => {
    const slot = booking.schedule.find((s) => s.date >= today()) || booking.schedule[0];
    setForm({
      ...createBookingDraft(),
      clientId: booking.clientId,
      title: booking.title,
      shootType: booking.shootType || "social",
      eventType: booking.eventType || "",
      items: [{ name: SERVICE_NAME[booking.shootType || "social"], description: "", quantity: "1", rate: "" }],
      schedule: [{ ...createScheduleDraft(), date: slot.date, venueName: slot.venueName, venueAddress: slot.venueAddress }],
    });
    setDialogOpen(true);
  };

  const openTeam = (booking: Booking) => {
    setTeam(booking.schedule.map((slot) => slot.teamMemberIds || []));
    setTeamFor(booking);
  };

  const saveTeam = async (booking: Booking) => {
    setBusyBookingId(booking._id);
    try {
      const response = await apiFetch(`/api/bookings/${booking._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ team }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Please try again.");
      setTeamFor(null);
      toast({
        title: "Team saved",
        description: teamNote(result.teamNotice) || (booking.status === "pending" ? "The team gets the message when you set the booking to Confirmed." : "Nobody needed a new message."),
        ...(result.teamNotice?.failed.length && { variant: "destructive" as const }),
      });
      await loadData();
    } catch (error) {
      toast({ title: "Team not saved", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setBusyBookingId("");
    }
  };

  const addTeamTemplates = async () => {
    const results = await Promise.all(
      missingTemplates.map((t) =>
        apiFetch("/api/whatsapp-templates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(t) }).catch(() => null),
      ),
    );
    if (results.every((res) => res?.ok || res?.status === 409)) toast({ title: "Messages added", description: "Open WhatsApp Templates and submit both to Meta." });
    else toast({ title: "Not added", description: "Please try again.", variant: "destructive" });
    await loadData();
  };

  const openCosts = (booking: Booking) => {
    setCosts(
      booking.costs?.length
        ? booking.costs.map((cost) => ({ ...newCost(cost.kind || "other"), ...cost, amount: String(cost.amount) }))
        : ["Travel", "Editing"].map((label) => newCost("other", label)),
    );
    setCostsFor(booking);
  };

  const retryInvoice = async (booking: Booking) => {
    setBusyBookingId(booking._id);
    try {
      const response = await apiFetch(`/api/bookings/${booking._id}/invoice`, {
        method: "POST",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || "Draft invoice could not be generated.");
      }
      toast({
        title: "Draft invoice generated",
        description: `${result.invoiceNo || result.id || "Invoice"} is ready.`,
      });
      await loadData();
    } catch (error) {
      toast({
        title: "Invoice generation failed",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusyBookingId("");
    }
  };

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#024BAB]">
            <CalendarDays className="h-4 w-4" />
            SHOOT & PRODUCTION SCHEDULING
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            Bookings
          </h1>
          <p className="mt-1 text-muted-foreground">
            Schedule client shoots, assign your team and reserve reusable gear.
          </p>
        </div>
        <Button
          onClick={() => {
            setForm(createBookingDraft());
            setDialogOpen(true);
          }}
          disabled={!optionsReady}
          className="font-bold"
        >
          <Plus className="mr-2 h-4 w-4" />
          New booking
        </Button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard loading={loading}
          icon={CalendarDays}
          label="Total bookings"
          value={bookings.length}
          trend={trendOf(bookings)}
          sub="All booking records"
          iconVariant="primary"
        />
        <StatCard loading={loading}
          icon={Clock3}
          label="Upcoming"
          value={upcoming.length}
          trend={trendOf(upcoming)}
          sub="Not cancelled"
          iconVariant="secondary"
        />
        <StatCard loading={loading}
          icon={AlertCircle}
          label="Invoice retry needed"
          value={pendingInvoices.length}
          trend={trendOf(pendingInvoices)}
          upIsBad
          sub="Booking saved; invoice pending"
          iconVariant="primary"
        />
        <StatCard loading={loading}
          icon={Video}
          label="Demo shoots converted"
          value={`${convertedDemos.length} / ${demos.length}`}
          trend={trendOf(convertedDemos)}
          sub={`${formatCurrency(demoCost)} spent on demos`}
          iconVariant="secondary"
        />
      </div>

      {loadError && (
        <div className="flex items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <span>{loadError}</span>
          <Button variant="outline" size="sm" onClick={() => void loadData()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </div>
      )}

      {optionsReady && !loadError && (missingTemplates.length > 0 || unapprovedTemplates.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <span>
            Team WhatsApp messages need Meta&apos;s approval. Until then they only reach people who messaged your business number in the last 24 hours.
          </span>
          {missingTemplates.length > 0 ? (
            <Button variant="outline" size="sm" onClick={() => void addTeamTemplates()}>Add the messages</Button>
          ) : (
            <Link href="/dashboard/whatsapp-templates" className="font-bold text-[#024BAB] hover:underline">Submit or sync in WhatsApp Templates</Link>
          )}
        </div>
      )}

      <PlanShootsPanel
        plans={options.plans}
        onSaved={loadData}
        onBook={(row) => {
          const draft = createBookingDraft();
          const start = row.monthly!.start;
          setForm({ ...draft, clientId: row.clientId, title: `${row.clientName} shoot`, schedule: [{ ...draft.schedule[0], date: start > today() ? start : today() }] });
          setDialogOpen(true);
        }}
      />

      <section className="overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-black/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold">Recent bookings</h2>
            <p className="text-sm text-muted-foreground">
              Draft invoices are created automatically and are never sent.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <select aria-label="Shoot type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)} className="h-9 rounded-md border border-black/20 bg-white px-2 text-sm">
              <option value="all">All shoots</option>
              <option value="social">Social media</option>
              <option value="event">Events</option>
            </select>
            <Link
              href="/invoicing"
              className="text-sm font-bold text-[#024BAB] hover:underline"
            >
              Open invoicing
            </Link>
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Booking</TableHead>
                <TableHead>Client / project</TableHead>
                <TableHead>Shoot schedule</TableHead>
                <TableHead>Team & gear</TableHead>
                <TableHead>Amount / invoice</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRowsSkeleton cols={6} />
              ) : shown.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-14 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-muted-foreground">
                      <Video className="h-9 w-9 opacity-40" />
                      <p className="font-semibold">{bookings.length ? "No bookings of this type" : "No bookings yet"}</p>
                      {!bookings.length && <p className="text-sm">Create your first shoot or production booking.</p>}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                shown.map((booking) => {
                  const schedule = booking.schedule || [];
                  const members = Array.from(
                    new Map(
                      schedule
                        .flatMap((slot) => slot.teamMembers || [])
                        .map((member) => [member.memberId, member]),
                    ).values(),
                  );
                  const open = !["cancelled", "completed"].includes(booking.status);
                  // only slots still to come: nobody is messaged about a day that is over
                  const notTold = ["confirmed", "in_progress"].includes(booking.status)
                    ? schedule.flatMap((slot, index) => (slot.date >= today() ? (slot.teamMembers || []).filter((member) => !booking.teamTold?.[`s${index}_${member.memberId}`]) : []))
                    : [];
                  const equipment = Array.from(
                    new Set(
                      schedule.flatMap((slot) =>
                        (slot.inventoryItems || []).map((item) => item.itemName),
                      ),
                    ),
                  );
                  return (
                    <TableRow key={booking._id}>
                      <TableCell className="min-w-40">
                        <div className="font-bold">{booking.bookingNo}</div>
                        <div className="max-w-48 truncate text-sm text-muted-foreground">
                          {booking.title}
                        </div>
                        {booking.shootType === "event" && (
                          <span className="mt-1 inline-block rounded bg-blue-100 px-1.5 text-xs font-bold text-blue-900">
                            {booking.eventType ? `Event: ${booking.eventType}` : "Event"}
                          </span>
                        )}
                        {booking.planUse && (
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                            <span className="rounded bg-green-100 px-1.5 font-bold text-green-900">{booking.planUse === "included" ? "Plan shoot" : "Extra shoot"}</span>
                            {booking.planUse === "included" && ["in_progress", "completed"].includes(booking.status) && (
                              <label className="flex items-center gap-1">
                                Reels shot
                                <input
                                  key={booking.reelsDone || 0}
                                  type="number"
                                  min={0}
                                  max={500}
                                  defaultValue={booking.reelsDone || ""}
                                  disabled={busyBookingId === booking._id}
                                  onBlur={(event) => {
                                    const reelsDone = Math.min(500, Math.max(0, Math.floor(Number(event.target.value) || 0)));
                                    if (reelsDone !== (booking.reelsDone || 0)) void patchBooking(booking, { reelsDone }).then(loadData);
                                  }}
                                  className="h-7 w-14 rounded-md border border-black/20 bg-white px-1"
                                />
                              </label>
                            )}
                          </div>
                        )}
                        {booking.isDemo && (
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="rounded bg-orange-100 px-1.5 text-xs font-bold text-orange-800">Demo</span>
                            <select
                              aria-label={`Demo result for ${booking.title}`}
                              value={booking.demoOutcome || "waiting"}
                              disabled={busyBookingId === booking._id}
                              onChange={(event) => void patchBooking(booking, { demoOutcome: event.target.value as Booking["demoOutcome"] })}
                              className="h-7 rounded-md border border-black/20 bg-white px-1 text-xs"
                            >
                              <option value="waiting">Waiting for answer</option>
                              <option value="converted">Converted</option>
                              <option value="lost">Not interested</option>
                            </select>
                            {booking.demoOutcome === "converted" && (
                              <Link href={`/quotations/create?client=${booking.clientId}`} className="text-xs font-bold text-[#024BAB] hover:underline">
                                Make quotation
                              </Link>
                            )}
                          </div>
                        )}
                        {booking.feedback && <div className="mt-1 text-xs text-muted-foreground">Feedback: {booking.feedback}</div>}
                      </TableCell>
                      <TableCell className="min-w-40">
                        <div className="font-medium">{booking.clientName}</div>
                        {booking.projectTitle && (
                          <div className="max-w-48 truncate text-sm text-muted-foreground">
                            {booking.projectTitle}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="min-w-44">
                        {schedule.slice(0, 2).map((slot, index) => (
                          <div key={`${slot.date}-${index}`} className="text-sm">
                            <span className="font-medium">{formatDate(slot.date)}</span>
                            {slot.startTime && (
                              <span className="text-muted-foreground">
                                {" "}· {slot.startTime}–{slot.endTime}
                              </span>
                            )}
                            {slot.functionName && <div className="truncate text-xs">{slot.functionName}</div>}
                            {slot.venueName && (
                              <div className="truncate text-xs text-muted-foreground">
                                {slot.venueName}
                              </div>
                            )}
                          </div>
                        ))}
                        {schedule.length > 2 && (
                          <div className="text-xs text-muted-foreground">
                            +{schedule.length - 2} more slot(s)
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="min-w-36">
                        <div className="flex items-center gap-1.5 text-sm">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="max-w-xs truncate" title={members.map((member) => member.name).join(", ")}>
                            {members.length ? members.map((member) => member.name).join(", ") : "No team assigned"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Wrench className="h-3.5 w-3.5" />
                          {equipment.length ? equipment.join(", ") : "No gear"}
                        </div>
                        {notTold.length > 0 && (
                          <div className="mt-1 text-xs font-medium text-amber-800">
                            Not told on WhatsApp: {Array.from(new Set(notTold.map((member) => member.name))).join(", ")}
                          </div>
                        )}
                        {open && schedule.some((slot) => slot.date >= today()) && (
                          <button type="button" onClick={() => bookSameDay(booking)} className="mr-3 mt-1 text-xs font-bold text-[#024BAB] hover:underline">
                            + Another shoot that day
                          </button>
                        )}
                        {open && (
                          <button type="button" onClick={() => openTeam(booking)} className="mt-1 text-xs font-bold text-[#024BAB] hover:underline">
                            {members.length ? "Change team" : "+ Assign team"}
                          </button>
                        )}
                      </TableCell>
                      <TableCell className="min-w-36">
                        <div className="font-bold">{formatCurrency(booking.totalAmount)}</div>
                        {booking.invoiceStatus === "failed" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="mt-1 h-7 px-2 text-xs"
                            disabled={busyBookingId === booking._id}
                            onClick={() => void retryInvoice(booking)}
                          >
                            <RefreshCw className="mr-1 h-3 w-3" />
                            Retry invoice
                          </Button>
                        ) : (
                          <div className="text-xs text-muted-foreground">
                            {booking.planUse === "included" ? "In the plan, no invoice" : booking.invoiceStatus === "not_needed" ? "Free, no invoice" : booking.invoiceNo || "Draft invoice"}
                          </div>
                        )}
                        <button type="button" onClick={() => openCosts(booking)} className="mt-1 text-xs font-bold text-[#024BAB] hover:underline">
                          {costOf(booking) ? `Cost ${formatCurrency(costOf(booking))} · Edit` : "+ Add costs"}
                        </button>
                      </TableCell>
                      <TableCell>
                        <select
                          aria-label={`Status for ${booking.bookingNo}`}
                          value={booking.status}
                          disabled={
                            busyBookingId === booking._id ||
                            booking.status === "cancelled"
                          }
                          onChange={(event) =>
                            void updateStatus(booking, event.target.value)
                          }
                          className="h-9 rounded-md border border-black/20 bg-white px-2 text-sm capitalize"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="in_progress">In progress</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <Dialog open={!!costsFor} onOpenChange={(open) => !open && setCostsFor(null)}>
        <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Costs: {costsFor?.title}</DialogTitle>
          </DialogHeader>
          {costsFor && (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                const problem = costsProblem(costs);
                if (problem) return void toast({ title: problem, variant: "destructive" });
                void patchBooking(costsFor, { costs: costsToSave(costs) }).then(loadData);
              }}
            >
              <BookingCostRows rows={costs} onChange={setCosts} kinds={["rent", "person", "other"]} />
              <p className="text-xs text-muted-foreground">Rent and outside people are added to Expenses as Pending. Other costs stay only on this booking.</p>
              {(() => {
                const spent = costs.reduce((sum, cost) => sum + Number(cost.amount || 0), 0);
                return (
                  <div className="space-y-1 border-t-2 border-black pt-3 text-sm">
                    <div className="flex justify-between"><span>Charged to client</span><span>{formatCurrency(costsFor.totalAmount)}</span></div>
                    <div className="flex justify-between"><span>Costs</span><span>{formatCurrency(spent)}</span></div>
                    <div className="flex justify-between font-bold"><span>{costsFor.totalAmount >= spent ? "Left over" : "Our spend"}</span><span>{formatCurrency(Math.abs(costsFor.totalAmount - spent))}</span></div>
                  </div>
                );
              })()}
              <Button type="submit" className="w-full" disabled={busyBookingId === costsFor._id}>Save costs</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!teamFor} onOpenChange={(open) => !open && setTeamFor(null)}>
        <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Team: {teamFor?.title}</DialogTitle>
          </DialogHeader>
          {teamFor && (
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void saveTeam(teamFor);
              }}
            >
              {teamFor.schedule.map((slot, index) => (
                <fieldset key={index} className="space-y-2">
                  <legend className="text-sm font-bold">
                    {[slot.functionName, formatDate(slot.date), slot.startTime && `${slot.startTime} to ${slot.endTime}`, slot.venueName].filter(Boolean).join(" · ")}
                  </legend>
                  <TeamPicker
                    members={options.teamMembers}
                    selected={team[index] || []}
                    onToggle={(id) => setTeam((rows) => rows.map((ids, i) => (i !== index ? ids : ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])))}
                    told={(id) => !!teamFor.teamTold?.[`s${index}_${id}`]}
                  />
                </fieldset>
              ))}
              <p className="text-xs text-muted-foreground">
                {teamFor.status === "pending"
                  ? "Nobody is messaged yet. The team gets the shoot details on WhatsApp when you set the booking to Confirmed."
                  : "On save, new people get the shoot details on WhatsApp and removed people are told not to come. Anyone not told yet is tried again."}
              </p>
              <Button type="submit" className="w-full" disabled={busyBookingId === teamFor._id}>
                {busyBookingId === teamFor._id ? "Saving…" : teamFor.status === "pending" ? "Save team" : "Save team and send messages"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open && !saving) setForm(createBookingDraft());
        }}
      >
        <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">
              Create shoot booking
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-6">
            <section className="grid gap-4 rounded-lg border border-black/10 bg-muted/20 p-4 md:grid-cols-2">
              <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold md:col-span-2">
                <legend className="mb-1.5">Type of shoot</legend>
                {(["social", "event"] as const).map((type) => (
                  <label key={type} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="shootType"
                      checked={form.shootType === type}
                      onChange={() =>
                        setForm((current) => ({
                          ...current,
                          shootType: type,
                          // swap the ready-filled service name, but keep one that was typed in
                          items: current.items.map((item) => (item.name === SERVICE_NAME[current.shootType] ? { ...item, name: SERVICE_NAME[type] } : item)),
                        }))
                      }
                      className="h-4 w-4 accent-[#024BAB]"
                    />
                    {type === "social" ? "Social media shoot" : "Event shoot"}
                  </label>
                ))}
              </fieldset>
              {form.shootType === "event" && (
                <label className="space-y-1.5 text-sm font-semibold md:col-span-2">
                  Which event?
                  <Input
                    required
                    maxLength={80}
                    list="booking-event-types"
                    value={form.eventType}
                    onChange={(event) => setForm((current) => ({ ...current, eventType: event.target.value }))}
                    placeholder="Wedding, birthday, corporate event…"
                  />
                  <datalist id="booking-event-types">
                    {EVENT_TYPES.map((type) => <option key={type} value={type} />)}
                  </datalist>
                </label>
              )}
              <label className="flex items-center gap-2 text-sm font-semibold md:col-span-2">
                <input
                  type="checkbox"
                  checked={form.isDemo}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      isDemo: event.target.checked,
                      // a demo is free unless a rate is typed in
                      items: current.items.map((item) => ({ ...item, rate: event.target.checked ? item.rate || "0" : item.rate === "0" ? "" : item.rate })),
                    }))
                  }
                  className="h-4 w-4 accent-[#024BAB]"
                />
                Demo shoot (free trial, no invoice unless you type a rate)
              </label>
              <div className="space-y-1.5 text-sm font-semibold">
                <div className="flex items-center justify-between">
                  {form.newClient ? "New client" : "Client"}
                  <button
                    type="button"
                    className="text-xs font-bold text-[#024BAB] underline"
                    onClick={() => setForm((current) => ({ ...current, clientId: "", projectId: "", newClient: current.newClient ? null : { name: "", phone: "" } }))}
                  >
                    {form.newClient ? "Choose from list" : "+ New client"}
                  </button>
                </div>
                {form.newClient ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Input aria-label="New client name" placeholder="Name *" value={form.newClient.name} onChange={(event) => setForm((current) => ({ ...current, newClient: { ...current.newClient!, name: event.target.value } }))} />
                    <Input aria-label="New client phone" type="tel" placeholder="WhatsApp number" value={form.newClient.phone} onChange={(event) => setForm((current) => ({ ...current, newClient: { ...current.newClient!, phone: event.target.value } }))} />
                  </div>
                ) : (
                <Combobox
                  options={options.clients.map((c: any) => ({ value: String(c.id), label: c.name, image: c.logo || "" }))}
                  value={form.clientId}
                  onChange={(clientId) => setForm((current) => ({ ...current, clientId, projectId: "" }))}
                  placeholder="Select a client"
                  searchPlaceholder="Search clients..."
                />
                )}
              </div>
              <label className="space-y-1.5 text-sm font-semibold">
                Link project (optional)
                <select
                  value={form.projectId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, projectId: event.target.value }))
                  }
                  disabled={!form.clientId}
                  className={fieldClass}
                >
                  <option value="">No project selected</option>
                  {selectedProjects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5 text-sm font-semibold md:col-span-2">
                Booking / shoot name
                <Input
                  required
                  minLength={2}
                  maxLength={160}
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, title: event.target.value }))
                  }
                  placeholder={form.shootType === "event" ? "e.g. Sharma family wedding" : "e.g. Product launch shoot"}
                />
              </label>
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold">Shoot schedule</h3>
                  <p className="text-sm text-muted-foreground">
                    Gear is reserved for these dates and time windows.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      schedule: [...current.schedule, createScheduleDraft()],
                    }))
                  }
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add slot
                </Button>
              </div>
              {form.schedule.map((slot, index) => (
                <div key={index} className="space-y-4 rounded-lg border border-black/10 p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">Slot {index + 1}</h4>
                    <button
                      type="button"
                      className="ml-auto mr-4 text-sm font-semibold text-[#024BAB] hover:underline"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          // same day, place, team and gear; the time is asked for, as two shoots can't overlap
                          schedule: current.schedule.flatMap((s, i) => (i === index ? [s, { ...s, functionName: "", startTime: "", endTime: "" }] : [s])),
                        }))
                      }
                    >
                      + Another shoot this day
                    </button>
                    {form.schedule.length > 1 && (
                      <button
                        type="button"
                        className="text-sm font-semibold text-red-600 hover:underline"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            schedule: current.schedule.filter((_, slotIndex) => slotIndex !== index),
                          }))
                        }
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {form.shootType === "event" && (
                      <label className="space-y-1.5 text-sm font-medium sm:col-span-2 lg:col-span-4">
                        Function (optional)
                        <Input
                          maxLength={120}
                          value={slot.functionName}
                          onChange={(event) => updateSchedule(index, { functionName: event.target.value })}
                          placeholder="Haldi, reception, award night…"
                        />
                      </label>
                    )}
                    <label className="space-y-1.5 text-sm font-medium">
                      Date
                      <Input
                        type="date"
                        required
                        value={slot.date}
                        onChange={(event) => updateSchedule(index, { date: event.target.value })}
                      />
                    </label>
                    <label className="space-y-1.5 text-sm font-medium">
                      Start time
                      <Input
                        type="time"
                        required={form.schedule.some((s, i) => i !== index && s.date === slot.date)}
                        value={slot.startTime}
                        onChange={(event) =>
                          updateSchedule(index, { startTime: event.target.value })
                        }
                      />
                    </label>
                    <label className="space-y-1.5 text-sm font-medium">
                      End time
                      <Input
                        type="time"
                        required={form.schedule.some((s, i) => i !== index && s.date === slot.date)}
                        value={slot.endTime}
                        onChange={(event) =>
                          updateSchedule(index, { endTime: event.target.value })
                        }
                      />
                    </label>
                    <label className="space-y-1.5 text-sm font-medium">
                      Shoot / venue name
                      <Input
                        value={slot.venueName}
                        onChange={(event) =>
                          updateSchedule(index, { venueName: event.target.value })
                        }
                        placeholder="Studio, client office…"
                      />
                    </label>
                    <label className="space-y-1.5 text-sm font-medium sm:col-span-2 lg:col-span-4">
                      Venue address
                      <Input
                        value={slot.venueAddress}
                        onChange={(event) =>
                          updateSchedule(index, { venueAddress: event.target.value })
                        }
                        placeholder="Address or location notes"
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="space-y-2">
                      <h5 className="text-sm font-bold">Assign team members</h5>
                      <TeamPicker members={options.teamMembers} selected={slot.teamMemberIds} onToggle={(id) => toggleTeamMember(index, id)} />
                    </div>
                    <div className="space-y-2">
                      <h5 className="text-sm font-bold">Reserve equipment</h5>
                      {options.inventory.length ? (
                        <div className="max-h-52 space-y-2 overflow-y-auto rounded-md border border-black/10 p-2">
                          {options.inventory.map((item) => {
                            const selected = slot.inventoryItems.find(
                              (selection) => selection.inventoryId === item.id,
                            );
                            return (
                              <div
                                key={item.id}
                                className="flex items-center gap-2 border-b border-black/5 pb-2 last:border-0 last:pb-0"
                              >
                                <input
                                  type="checkbox"
                                  checked={!!selected}
                                  onChange={() => toggleInventory(index, item.id)}
                                  aria-label={`Reserve ${item.itemName}`}
                                  className="h-4 w-4 accent-[#024BAB]"
                                />
                                <span className="min-w-0 flex-1 truncate text-sm">
                                  <span className="font-medium">{item.itemName}</span>
                                  <span className="ml-1 text-xs text-muted-foreground">
                                    {item.category} · {item.quantityAvailable} {item.unit} available
                                  </span>
                                </span>
                                {selected && (
                                  <Input
                                    type="number"
                                    min={1}
                                    max={item.quantityAvailable}
                                    aria-label={`${item.itemName} quantity`}
                                    value={selected.quantity}
                                    onChange={(event) =>
                                      updateSchedule(index, {
                                        inventoryItems: slot.inventoryItems.map((selection) =>
                                          selection.inventoryId === item.id
                                            ? {
                                                ...selection,
                                                quantity: Number(event.target.value || 1),
                                              }
                                            : selection,
                                        ),
                                      })
                                    }
                                    className="h-8 w-20"
                                  />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          Add available equipment in Inventory first.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </section>

            <section className="space-y-3 rounded-lg border border-black/10 p-4">
              <div>
                <h3 className="font-bold">Rent and outside people (optional)</h3>
                <p className="text-sm text-muted-foreground">Anything rented or anyone called from outside. The amount is added to Expenses as Pending, and the client does not see it.</p>
              </div>
              <BookingCostRows rows={form.costs} onChange={(costs) => setForm((current) => ({ ...current, costs }))} kinds={["rent", "person"]} />
            </section>

            {plan && (
              <fieldset className="space-y-2 rounded-lg border border-black/10 p-4 text-sm">
                <legend className="px-1 font-bold">This client has a monthly plan</legend>
                <label className="flex items-start gap-2">
                  <input type="radio" name="planUse" checked={included} disabled={!!planProblem} onChange={() => setForm((current) => ({ ...current, planUse: "included" }))} className="mt-0.5 h-4 w-4 accent-[#024BAB]" />
                  <span>
                    <b>Part of the plan</b>, no invoice
                    <span className="block text-xs text-muted-foreground">
                      {planProblem || `${monthOf(plan.months, days[0])?.shootsUsed ?? 0} of ${plan.monthly!.shoots} shoot days of that plan month are booked.`}
                    </span>
                  </span>
                </label>
                <label className="flex items-start gap-2">
                  <input type="radio" name="planUse" checked={planUse === "extra"} onChange={() => setForm((current) => ({ ...current, planUse: "extra" }))} className="mt-0.5 h-4 w-4 accent-[#024BAB]" />
                  <span><b>Extra shoot</b>, charged separately with an invoice</span>
                </label>
              </fieldset>
            )}

            {!included && <section className="space-y-4 rounded-lg border border-black/10 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold">Services & pricing</h3>
                  <p className="text-sm text-muted-foreground">
                    A draft invoice is created from these line items.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      items: [
                        ...current.items,
                        { name: "", description: "", quantity: "1", rate: "" },
                      ],
                    }))
                  }
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add service
                </Button>
              </div>
              <datalist id="booking-service-options">
                {options.services.map((service) => (
                  <option key={service.id} value={service.name} />
                ))}
              </datalist>
              {form.items.map((item, index) => (
                <div key={index} className="grid gap-3 rounded-md bg-muted/20 p-3 sm:grid-cols-12">
                  <label className="space-y-1 text-sm font-medium sm:col-span-4">
                    Service
                    <Input
                      required
                      list="booking-service-options"
                      value={item.name}
                      onChange={(event) => updateItem(index, { name: event.target.value })}
                      placeholder="Social media shoot"
                    />
                  </label>
                  <label className="space-y-1 text-sm font-medium sm:col-span-3">
                    Description
                    <Input
                      value={item.description}
                      onChange={(event) =>
                        updateItem(index, { description: event.target.value })
                      }
                      placeholder="Deliverables / notes"
                    />
                  </label>
                  <label className="space-y-1 text-sm font-medium sm:col-span-2">
                    Qty
                    <Input
                      type="number"
                      min={0.01}
                      step="0.01"
                      required
                      value={item.quantity}
                      onChange={(event) =>
                        updateItem(index, { quantity: event.target.value })
                      }
                    />
                  </label>
                  <label className="space-y-1 text-sm font-medium sm:col-span-2">
                    Rate (₹)
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      required
                      value={item.rate}
                      onChange={(event) =>
                        updateItem(index, { rate: event.target.value })
                      }
                    />
                  </label>
                  <div className="flex items-end justify-between sm:col-span-1 sm:justify-end">
                    <span className="pb-2 text-sm font-bold">
                      {formatCurrency(Number(item.quantity || 0) * Number(item.rate || 0))}
                    </span>
                    {form.items.length > 1 && (
                      <button
                        type="button"
                        className="pb-2 pl-2 text-xs font-semibold text-red-600"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            items: current.items.filter((_, itemIndex) => itemIndex !== index),
                          }))
                        }
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input
                      type="checkbox"
                      checked={form.applyGst}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, applyGst: event.target.checked }))
                      }
                      className="h-4 w-4 accent-[#024BAB]"
                    />
                    Apply GST
                  </label>
                  {form.applyGst && (
                    <label className="block max-w-40 space-y-1.5 text-sm font-medium">
                      GST rate (%)
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step="0.01"
                        value={form.gstRate}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, gstRate: event.target.value }))
                        }
                      />
                    </label>
                  )}
                  <label className="block max-w-48 space-y-1.5 text-sm font-medium">
                    Discount (₹)
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={form.discount}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, discount: event.target.value }))
                      }
                    />
                  </label>
                  <label className="block max-w-56 space-y-1.5 text-sm font-medium">
                    Invoice due date (optional)
                    <Input
                      type="date"
                      value={form.dueDate}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, dueDate: event.target.value }))
                      }
                    />
                  </label>
                </div>
                <div className="space-y-2 rounded-lg bg-[#F4F7FC] p-4 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Discount</span>
                    <span>− {formatCurrency(discount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST {form.applyGst ? `(${form.gstRate}%)` : ""}</span>
                    <span>{formatCurrency(tax)}</span>
                  </div>
                  <div className="mt-2 flex justify-between border-t border-black/10 pt-3 text-base font-black">
                    <span>Total</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>
              </div>
            </section>}

            <label className="block space-y-1.5 text-sm font-medium">
              Internal notes
              <textarea
                value={form.notes}
                maxLength={2000}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
                rows={3}
                className="w-full rounded-md border border-black/20 bg-white p-3 text-sm outline-none focus:border-[#024BAB] focus:ring-2 focus:ring-[#024BAB]/20"
                placeholder="Production notes, equipment handling, special instructions…"
              />
            </label>

            <div className="flex flex-col-reverse justify-between gap-3 border-t border-black/10 pt-4 sm:flex-row sm:items-center">
              <p className="text-xs text-muted-foreground">
                The team gets the shoot details on WhatsApp when you set the booking to Confirmed.{" "}
                {form.isDemo
                  ? "The client is messaged then too, and gets a feedback request when it is Completed."
                  : "The client sees the shoot in their portal under My Shoots."}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : included ? "Create plan booking" : form.isDemo && total === 0 ? "Create demo booking" : "Create booking & draft invoice"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TeamPicker({ members, selected, onToggle, told }: { members: BookingOption[]; selected: string[]; onToggle: (id: string) => void; told?: (id: string) => boolean }) {
  if (!members.length) return <p className="text-sm text-muted-foreground">No team members with a job role are available.</p>;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {members.map((member) => (
        <label key={member.id} className="flex cursor-pointer items-center gap-2 rounded-md border border-black/10 p-2 text-sm hover:bg-muted/40">
          <input type="checkbox" checked={selected.includes(member.id)} onChange={() => onToggle(member.id)} className="h-4 w-4 accent-[#024BAB]" />
          <span className="min-w-0">
            <span className="block truncate font-medium">{member.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{member.jobRole}</span>
            {!member.hasPhone && <span className="block text-xs font-medium text-red-700">No phone number saved</span>}
            {told?.(member.id) && <span className="block text-xs text-green-800">Told on WhatsApp</span>}
          </span>
        </label>
      ))}
    </div>
  );
}
