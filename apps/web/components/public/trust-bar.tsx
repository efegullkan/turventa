import { CalendarCheck, Layers, Map, MapPin } from "lucide-react";
import type { TourDTO } from "@turventa/shared";
import { CountUp, Reveal } from "./motion";

/** A quick "what you're getting" strip under the hero search. Every number is
 * derived from the agency's own published tours — nothing is made up. */
export function TrustBar({ tours }: { tours: TourDTO[] }) {
  if (tours.length === 0) return null;

  const destinationCount = new Set(tours.map((tour) => tour.location)).size;
  const categoryCount = new Set(tours.map((tour) => tour.category)).size;

  const items = [
    { icon: Map, value: String(tours.length), label: "Hazır tur rotası" },
    { icon: MapPin, value: String(destinationCount), label: "Farklı gezi noktası" },
    { icon: Layers, value: String(categoryCount), label: "Tur kategorisi" },
    { icon: CalendarCheck, value: "Online", label: "Rezervasyon talebi" },
  ];

  return (
    <section data-sharp className="py-10 sm:py-12">
      <div className="container">
        <Reveal>
          <div
            className="grid grid-cols-2 gap-px overflow-hidden border border-border bg-border shadow-card lg:grid-cols-4"
            style={{ borderRadius: "var(--radius-card)" }}
          >
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="group flex items-center gap-4 bg-white px-5 py-5 transition-colors hover:bg-surface sm:px-7">
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110"
                    style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 10%, white)", color: "var(--agency-primary)" }}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span>
                    <span className="block text-2xl font-extrabold leading-none text-dark">
                      <CountUp value={item.value} />
                    </span>
                    <span className="mt-1 block text-sm text-muted">{item.label}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
