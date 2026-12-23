import { cn } from "@/lib/utils";

/** Client picture, or their initial when none is uploaded. */
export function ClientAvatar({ src, name, className }: { src?: string | null; name?: string; className?: string }) {
  return (
    <span className={cn("mr-2 inline-flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-black bg-[#024BAB] align-middle text-[10px] font-bold text-white", className)}>
      {src ? <img loading="lazy" decoding="async" src={src} alt="" className="h-full w-full bg-white object-contain" /> : name?.trim()?.[0]?.toUpperCase() || "?"}
    </span>
  );
}
