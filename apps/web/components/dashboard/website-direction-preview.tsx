import type { WebsiteDesignDirection } from "@turventa/shared";

/** A tiny, static mockup of each design direction's real homepage layout —
 * not just a color swatch — so an agency can see at a glance that Premium
 * Travel and Adventure & Discovery are genuinely different compositions
 * from Modern Travel, not just the same page recolored. Purely decorative:
 * no live data, no network images. */
export function WebsiteDirectionPreview({ direction }: { direction: WebsiteDesignDirection }) {
  if (direction === "premium_travel") {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-[#f6f3ee]">
        <div className="flex h-[22%] items-center justify-between px-3">
          <div className="h-1 w-6 rounded-full bg-[#2b2b2b]" />
          <div className="flex gap-1.5">
            <div className="h-1 w-3 rounded-full bg-[#2b2b2b]/40" />
            <div className="h-1 w-3 rounded-full bg-[#2b2b2b]/40" />
            <div className="h-1 w-3 rounded-full bg-[#2b2b2b]/40" />
          </div>
        </div>
        <div className="relative mx-3 h-[48%] overflow-hidden" style={{ background: "linear-gradient(160deg, #8a7a63, #3d3a35)" }}>
          <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-1">
            <div className="h-1.5 w-16 rounded-full bg-white/90" />
            <div className="h-1 w-10 rounded-full bg-white/50" />
          </div>
        </div>
        <div className="flex h-[30%] items-center justify-center gap-2 px-3 pt-2">
          <div className="aspect-[4/5] flex-1 bg-[#d8cfc2]" />
          <div className="aspect-[4/5] flex-1 bg-[#cabfae]" />
          <div className="aspect-[4/5] flex-1 bg-[#d8cfc2]" />
        </div>
      </div>
    );
  }

  if (direction === "adventure_discovery") {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-white">
        <div className="flex h-[16%] items-center justify-between px-3">
          <div className="h-2 w-6 rounded-full bg-orange-500" />
          <div className="h-2 w-10 rounded-full bg-orange-500" />
        </div>
        <div className="relative mx-2 h-[42%] overflow-hidden rounded-xl" style={{ background: "linear-gradient(135deg, #1b4332, #ea7317)" }}>
          <div className="absolute left-2 top-2 h-2 w-10 rounded-full bg-white" />
          <div className="absolute bottom-2 left-2 h-1.5 w-16 rounded-sm bg-white/90" />
        </div>
        <div className="grid grid-cols-3 gap-1.5 px-2 pt-2" style={{ height: "34%" }}>
          <div className="rounded-lg border-2 border-orange-300 bg-orange-50" />
          <div className="rounded-lg border-2 border-emerald-300 bg-emerald-50" />
          <div className="rounded-lg border-2 border-orange-300 bg-orange-50" />
        </div>
      </div>
    );
  }

  // modern_travel
  return (
    <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-white">
      <div className="flex h-[16%] items-center justify-between px-3">
        <div className="h-1.5 w-6 rounded-full bg-[#172554]" />
        <div className="flex gap-1.5">
          <div className="h-1 w-3 rounded-full bg-muted" />
          <div className="h-1 w-3 rounded-full bg-muted" />
          <div className="h-1 w-3 rounded-full bg-muted" />
        </div>
      </div>
      <div className="relative mx-0 h-[44%] overflow-hidden" style={{ background: "linear-gradient(135deg, #172554, #4f6bff)" }}>
        <div className="absolute inset-x-3 bottom-3">
          <div className="h-1.5 w-20 rounded-full bg-white/90" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1.5 px-2 pt-2" style={{ height: "36%" }}>
        <div className="rounded-md border border-border bg-white shadow-sm" />
        <div className="rounded-md border border-border bg-white shadow-sm" />
        <div className="rounded-md border border-border bg-white shadow-sm" />
      </div>
    </div>
  );
}
