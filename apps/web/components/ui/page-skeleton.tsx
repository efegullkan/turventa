import { cn } from "@/lib/utils";

function Block({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-border/60", className)} />;
}

/** Placeholder shown while a route's data loads: a heading, a row of figures and a content panel. */
export function PageSkeleton({ className }: { className?: string }) {
  return (
    <div role="status" aria-label="Yükleniyor" className={cn("space-y-6", className)}>
      <div className="space-y-2">
        <Block className="h-7 w-56" />
        <Block className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Block key={item} className="h-24" />
        ))}
      </div>
      <Block className="h-72" />
      <span className="sr-only">Yükleniyor...</span>
    </div>
  );
}
