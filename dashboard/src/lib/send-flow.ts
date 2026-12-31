// One way to send a PDF on WhatsApp: saved → PDF preview → message review → sending → sent.
// Any page calls openSendFlow; the modal (components/ui/send-flow-modal.tsx) sits in the dashboard layout,
// so it stays open when the page behind it changes.
import { handOff } from "@/lib/action-flow";

export type SendFlow = {
  /** "Quotation", "Invoice", "Payment receipt"… */
  what: string;
  no?: string;
  /** Set when the document was saved just now, e.g. "Quotation created". */
  saved?: string;
  client: { name: string; phone?: string; id?: string };
  makePdf: () => Promise<{ blob: Blob; filename: string }>;
  /** The route that sends. Called with `preview: true` it answers { message } and sends nothing. */
  api: string;
  body: Record<string, unknown>;
  /** The server picks the number and attaches the PDF itself. */
  serverSide?: boolean;
  /** A file already on the server: it is uploaded from there instead of from the browser. */
  storedPdf?: string;
  onSent?: () => void;
  onOptIn?: () => void;
};

let flow: (SendFlow & { id: number }) | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const set = (f: typeof flow) => { flow = f; listeners.forEach((l) => l()); };

export const sendFlow = {
  get: () => flow,
  server: () => null,
  subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
};

export function openSendFlow(f: SendFlow) {
  handOff();
  // lets the menu or dialog that was just used finish closing before this one takes the focus
  setTimeout(() => set({ ...f, id: nextId++ }), 30);
}
export const closeSendFlow = () => set(null);

/** Digits with country code; a 10-digit number is Indian. "" when it cannot be a phone number. */
export function waNumber(raw?: string | null): string {
  const text = String(raw ?? "").trim();
  const digits = text.replace(/\D/g, "");
  const full = !text.startsWith("+") && digits.length === 10 ? "91" + digits : digits;
  return /^\d{11,15}$/.test(full) ? full : "";
}
