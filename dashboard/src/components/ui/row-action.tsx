import * as React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TONES = {
  default: "text-black hover:bg-[#024BAB] hover:text-white",
  danger: "text-red-600 hover:bg-red-600 hover:text-white",
  whatsapp: "text-[#128C4A] hover:bg-[#25D366] hover:text-white",
};

export interface RowActionProps extends Omit<ButtonProps, "children" | "variant" | "size" | "asChild"> {
  icon: React.ElementType<{ className?: string }>;
  /** Shown on hover and read by screen readers. */
  label: string;
  tone?: keyof typeof TONES;
  busy?: boolean;
  /** Makes it a link; other sites and files open in a new tab with `newTab`. */
  href?: string;
  newTab?: boolean;
}

/** The one action button for table rows and cards: small round icon, name on hover, colour change on hover. */
export const RowAction = React.forwardRef<HTMLButtonElement, RowActionProps>(
  ({ icon: Icon, label, tone = "default", busy, href, newTab, className, disabled, title, ...props }, ref) => {
    const shared = {
      ref,
      variant: "outline" as const,
      title: title ?? label,
      "aria-label": label,
      className: cn("h-7 w-7 shrink-0 !rounded-full bg-white p-0 !shadow-[2px_2px_0_#0a0a0a] [&_svg]:size-3.5 disabled:pointer-events-auto disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-current", TONES[tone], className),
      ...props,
    };
    const icon = busy ? <Loader2 className="animate-spin" /> : <Icon />;
    if (href) {
      return (
        <Button asChild {...shared}>
          {newTab ? <a href={href} target="_blank" rel="noopener noreferrer">{icon}</a> : <Link href={href}>{icon}</Link>}
        </Button>
      );
    }
    return <Button type="button" disabled={disabled || busy} {...shared}>{icon}</Button>;
  },
);
RowAction.displayName = "RowAction";
