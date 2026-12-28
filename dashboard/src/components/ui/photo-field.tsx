"use client";
import { Upload, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { shrinkImage } from "@/lib/shrink-image";

/** Photo / logo box shown at the top of a form (same layout as the Nest HR employee form). */
export function PhotoField({ value, onChange, name, title = "Profile Photo", max, hint = "Click the upload icon. PNG, JPG or WEBP.", onFile }: { value?: string; onChange: (dataUrl: string) => void; name?: string; title?: string; max?: number; hint?: string; /** The untouched picture, before it is shrunk. */ onFile?: (file: File) => void }) {
  async function pick(file?: File) {
    if (!file) return;
    try {
      onChange(await shrinkImage(file, max));
      onFile?.(file);
    } catch {
      toast({ title: "Could not read the picture", description: "Use a PNG, JPG or WEBP image.", variant: "destructive" });
    }
  }
  return (
    <div className="flex items-start gap-4 p-4 bg-[#F8FAFF] border-2 border-black">
      <div className="relative shrink-0">
        <div className="w-20 h-20 border-2 border-black overflow-hidden bg-[#024BAB] flex items-center justify-center">
          {value ? <img src={value} alt="Preview" className="w-full h-full object-contain bg-white" /> : <span className="text-2xl font-bold text-white">{name?.trim()?.[0]?.toUpperCase() || "?"}</span>}
        </div>
        <label className="absolute -bottom-2 -right-2 w-7 h-7 bg-[#024BAB] border-2 border-black flex items-center justify-center cursor-pointer hover:bg-[#01368A] focus-within:ring-2 focus-within:ring-black">
          <Upload className="w-3.5 h-3.5 text-white" />
          <span className="sr-only">Upload {title}</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </div>
      <div className="flex-1">
        <p className="text-xs font-bold uppercase tracking-wider text-black mb-1">{title}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
        {value && (
          <button type="button" onClick={() => onChange("")} className="mt-2 text-xs font-bold text-red-600 flex items-center gap-1 hover:underline">
            <X className="w-3 h-3" /> Remove photo
          </button>
        )}
      </div>
    </div>
  );
}
