"use client";

import { useState } from "react";
import { Calendar, Check, ChevronDown, Info, X as XIcon } from "lucide-react";
import type { TourDTO } from "@turventa/shared";
import { dayRangeLabel, isItineraryEmpty, parseItinerary } from "@/lib/itinerary";

function toList(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

interface SectionProps {
  id?: string;
  title: string;
  icon: React.ReactNode;
  content: string | null;
  emptyNote: string;
  children: (content: string) => React.ReactNode;
}

function Section({ id, title, icon, content, emptyNote, children }: SectionProps) {
  return (
    <div id={id} className="scroll-mt-40 border border-border bg-white p-6 shadow-subtle sm:p-8" style={{ borderRadius: "var(--radius-card)" }}>
      <div className="flex items-center gap-3">
        <span
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 10%, white)", color: "var(--agency-primary)" }}
        >
          {icon}
        </span>
        <h2 className="text-xl font-semibold text-dark sm:text-2xl">{title}</h2>
      </div>
      <div className="mt-5">{content ? children(content) : <p className="text-base text-muted">{emptyNote}</p>}</div>
    </div>
  );
}

/** Day-by-day program as a connected timeline whose nodes expand like an
 * accordion — one entry per block, which may span a merged range of days
 * (e.g. "3–5. Gün: Serbest Zaman"). Falls back to the plain numbered-list
 * rendering for older tours whose itinerary is still freeform text rather
 * than the structured day-block format. */
function ItineraryAccordion({ itinerary }: { itinerary: string }) {
  const blocks = parseItinerary(itinerary);
  const [openId, setOpenId] = useState<string | null>(blocks?.[0]?.id ?? null);

  if (!blocks || blocks.length === 0) {
    return (
      <ol className="space-y-4 text-base text-muted">
        {toList(itinerary).map((item, index) => (
          <li key={index} className="flex gap-3">
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
              style={{ backgroundColor: "var(--agency-primary)" }}
            >
              {index + 1}
            </span>
            <span className="pt-0.5 leading-relaxed">{item}</span>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <div>
      {blocks.map((block, index) => {
        const isOpen = openId === block.id;
        const isLast = index === blocks.length - 1;
        const label = dayRangeLabel(block).replace(/\.\s*Gün$/, "");
        return (
          <div key={block.id} className="relative flex gap-4">
            <div className="flex shrink-0 flex-col items-center">
              <div
                className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl leading-none transition-colors"
                style={{
                  backgroundColor: isOpen ? "var(--agency-primary)" : "color-mix(in srgb, var(--agency-primary) 10%, white)",
                  color: isOpen ? "#fff" : "var(--agency-primary)",
                }}
              >
                <span className="text-base font-bold">{label}</span>
                <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider opacity-80">Gün</span>
              </div>
              {!isLast ? <span className="my-1 w-px flex-1 bg-border" /> : null}
            </div>

            <div className={`min-w-0 flex-1 ${isLast ? "pb-1" : "pb-6"}`}>
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : block.id)}
                className="flex w-full items-center gap-3 pt-3 text-left"
                aria-expanded={isOpen}
              >
                <span className="min-w-0 flex-1 text-lg font-semibold text-dark">
                  {block.title || "Program"}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-muted transition-transform ${isOpen ? "rotate-180" : ""}`}
                />
              </button>
              {isOpen && block.content ? (
                <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-muted">{block.content}</p>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Tour content sections — renders the agency's real Program/Dahil/Hariç/Önemli Bilgiler text if present. */
export function TourItinerary({ tour }: { tour: TourDTO }) {
  return (
    <div data-sharp className="space-y-6">
      <Section
        id="program"
        title="Program"
        icon={<Calendar className="h-5 w-5" />}
        content={isItineraryEmpty(tour.itinerary) ? null : tour.itinerary}
        emptyNote="Günlük program akışı yakında eklenecektir."
      >
        {(content) => <ItineraryAccordion itinerary={content} />}
      </Section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Section
          id="dahil"
          title="Dahil Olanlar"
          icon={<Check className="h-5 w-5" />}
          content={tour.included}
          emptyNote="Bu turun dahil olan hizmet listesi yakında eklenecektir."
        >
          {(content) => (
            <ul className="space-y-3 text-base text-muted">
              {toList(content).map((item, index) => (
                <li key={index} className="flex items-start gap-2.5">
                  <Check className="mt-1 h-4 w-4 shrink-0" style={{ color: "var(--agency-primary)" }} />
                  {item}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title="Hariç Olanlar"
          icon={<XIcon className="h-5 w-5" />}
          content={tour.excluded}
          emptyNote="Dahil olmayan kalemler yakında eklenecektir."
        >
          {(content) => (
            <ul className="space-y-3 text-base text-muted">
              {toList(content).map((item, index) => (
                <li key={index} className="flex items-start gap-2.5">
                  <XIcon className="mt-1 h-4 w-4 shrink-0 text-rose-500" />
                  {item}
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section
        id="onemli-bilgiler"
        title="Önemli Bilgiler"
        icon={<Info className="h-5 w-5" />}
        content={tour.importantInfo}
        emptyNote="Katılım şartları ve önemli notlar yakında eklenecektir."
      >
        {(content) => <p className="whitespace-pre-line text-base leading-relaxed text-muted">{content}</p>}
      </Section>
    </div>
  );
}
