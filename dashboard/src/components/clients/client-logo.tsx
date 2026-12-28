"use client";
import { useState } from "react";
import { Camera } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { shrinkImage } from "@/lib/shrink-image";

/** Round client logo; click it to add or change the picture. */
export function ClientLogo({ client, onSave }: { client: any; onSave: (logo: string) => Promise<void> }) {
  const [busy, setBusy] = useState(false);

  async function pick(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      await onSave(await shrinkImage(file));
    } catch {
      toast({ title: "Could not save the picture", description: "Use a PNG, JPG or WEBP image.", variant: "destructive" });
    }
    setBusy(false);
  }

  return (
    <label
      title={client.logo ? "Change logo" : "Add logo"}
      onClick={(e) => e.stopPropagation()}
      className="group relative w-9 h-9 shrink-0 rounded-full border border-black overflow-hidden flex items-center justify-center text-sm font-bold cursor-pointer bg-[#024BAB] text-white"
    >
      {client.logo ? <img loading="lazy" decoding="async" src={client.logo} alt="" className="w-full h-full object-contain bg-white" /> : client.name?.[0]?.toUpperCase()}
      <span className={`absolute inset-0 flex items-center justify-center bg-black/60 text-white ${busy ? "opacity-100 animate-pulse" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"}`}>
        <Camera className="w-4 h-4" />
      </span>
      <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
    </label>
  );
}
