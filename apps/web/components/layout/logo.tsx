import { cn } from "@/lib/utils";

/** The approved TURVENTA brand mark — every usage renders through this one
 * component, so swapping the asset only ever needs to happen here. */
export function Logo({ className, iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  if (iconOnly) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/brand/turventa-icon.png" alt="Turventa" className={cn("h-8 w-8 object-contain", className)} />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/turventa-logo.png" alt="Turventa" className={cn("h-9 w-auto object-contain", className)} />
  );
}
