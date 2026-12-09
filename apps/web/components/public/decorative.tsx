import { cn } from "@/lib/utils";

/** Soft wave transition from a full-bleed hero image into the page body below it. */
export function WaveDivider({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      aria-hidden
      className={cn("block h-10 w-full text-white sm:h-16", className)}
    >
      <path
        fill="currentColor"
        d="M0,32 C240,80 480,80 720,48 C960,16 1200,0 1440,32 L1440,80 L0,80 Z"
      />
    </svg>
  );
}

/** Dotted curved flight path — a small, recognisable "travel" motif used behind hero copy. */
export function FlightPath({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 90"
      fill="none"
      aria-hidden
      className={cn("pointer-events-none", className)}
    >
      <path
        d="M4 70C40 20 120 4 214 14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="1 7"
        strokeLinecap="round"
      />
      <g transform="translate(200 9) rotate(28)">
        <path
          d="M0 6L13 0L0 -6L3 0Z"
          fill="currentColor"
        />
      </g>
    </svg>
  );
}

/** Subtle dotted "map" texture for dark brand-colored sections — evokes a nautical chart / globe grid. */
export function DotGridPattern({ className, id = "dot-grid" }: { className?: string; id?: string }) {
  return (
    <svg aria-hidden className={cn("absolute inset-0 h-full w-full", className)}>
      <defs>
        <pattern id={id} width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.5" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Passport/stamp-style circular ring used to frame small icon badges. */
export function StampRing({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("absolute inset-0 h-full w-full", className)}>
      <circle
        cx="32"
        cy="32"
        r="29"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="2.5 4"
      />
    </svg>
  );
}
