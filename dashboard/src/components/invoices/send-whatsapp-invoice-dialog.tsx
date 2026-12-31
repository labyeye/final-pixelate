import React, { useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { sendInvoice } from "@/lib/send-docs";
import { WhatsAppIcon } from "@/components/nest-hr-wa/wa-icon";
import { Check, MessageCircleOff } from "lucide-react";
import { RowAction } from "@/components/ui/row-action";

export function WhatsAppOptInToggle({
  client,
  onClientUpdate,
}: {
  client?: any;
  onClientUpdate?: (updated: any) => void | Promise<void>;
}) {
  const [toggling, setToggling] = useState(false);
  const togglingRef = React.useRef(false);
  const optedIn = client?.whatsapp_opted_in === true;
  const clientId = String(client?._id ?? client?.id ?? "");

  if (!clientId) return null;

  const toggle = async () => {
    if (togglingRef.current) return;
    togglingRef.current = true;
    setToggling(true);
    try {
      if (!optedIn) {
        const res = await apiFetch("/api/whatsapp-optin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientId, source: "manual_toggle" }),
        });
        if (!res.ok) throw new Error("Opt-in failed");
      } else {
        const res = await apiFetch("/api/whatsapp-optin", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientId }),
        });
        if (!res.ok) throw new Error("Opt-out failed");
      }
      await onClientUpdate?.(null);
    } catch (e) {
      console.error("WhatsApp opt-in toggle failed", e);
    } finally {
      togglingRef.current = false;
      setToggling(false);
    }
  };

  return (
    <RowAction
      icon={optedIn ? Check : MessageCircleOff}
      label={optedIn ? "WhatsApp allowed. Click to stop" : "WhatsApp not allowed yet. Click to allow"}
      tone="whatsapp"
      busy={toggling}
      onClick={toggle}
    />
  );
}

export function WhatsAppInvoiceSendButton({ invoice, client, onClientUpdate, onSent }: {
  invoice: any;
  client?: any;
  onClientUpdate?: () => void;
  onSent?: () => void;
}) {
  const sentOn = invoice?.whatsapp_sent_at ? ` on ${new Date(invoice.whatsapp_sent_at).toLocaleDateString("en-IN")}` : "";
  return (
    <RowAction
      icon={WhatsAppIcon}
      label={invoice?.whatsapp_sent ? `Send again on WhatsApp (already sent${sentOn})` : "Send on WhatsApp"}
      tone="whatsapp"
      onClick={() => sendInvoice(invoice, client, { onOptIn: onClientUpdate, onSent })}
    />
  );
}
