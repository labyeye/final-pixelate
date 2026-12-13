"use client";

import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { labelIcon } from "@/components/ui/label-icon";

const labelVariants = cva(
  "text-xs font-bold text-black leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
);

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> &
    VariantProps<typeof labelVariants> & { required?: boolean }
>(({ className, children, required, ...props }, ref) => {
  // Plain-text titles get an icon; a trailing "*" in the text becomes the red star.
  const parts = React.Children.toArray(children);
  const isText = parts.length > 0 && parts.every((p) => typeof p === "string" || typeof p === "number");
  const text = isText ? parts.join("") : "";
  const Icon = isText ? labelIcon(text) : null;
  const star = required || /\*\s*$/.test(text);
  return (
    <LabelPrimitive.Root ref={ref} className={cn(labelVariants(), className)} {...props}>
      {Icon && <Icon aria-hidden className="mr-1.5 inline-block h-3.5 w-3.5 align-[-2px] text-[#024BAB]" />}
      {isText ? text.replace(/\s*\*\s*$/, "") : children}
      {star && <span aria-hidden className="ml-0.5 text-red-600">*</span>}
    </LabelPrimitive.Root>
  );
});
Label.displayName = LabelPrimitive.Root.displayName;

export { Label };
