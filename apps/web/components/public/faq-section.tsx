"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import type { FaqSectionConfig, WebsiteTheme } from "@turventa/shared";
import { cn } from "@/lib/utils";
import { sectionSpacing } from "@/lib/website-theme";
import { Reveal } from "./motion";

interface FAQSectionProps {
  agencySlug: string;
  config: FaqSectionConfig;
  theme: WebsiteTheme;
}

/** Two columns on desktop — heading and "ask us" prompt on the left, the
 * accordion on the right — stacking on mobile. */
export function FAQSection({ agencySlug, config, theme }: FAQSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  if (config.items.length === 0) return null;

  return (
    <section data-sharp className={`border-t border-border ${sectionSpacing(theme)}`}>
      <div className="container grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-32">
            <span className="text-sm font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--agency-primary)" }}>
              Merak Edilenler
            </span>
            <h2
              className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
              style={{ fontFamily: "var(--font-heading-active)", color: "var(--agency-secondary)" }}
            >
              {config.heading || "Sıkça Sorulan Sorular"}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
              Aradığınız cevabı bulamadınız mı? Ekibimiz size yardımcı olmaktan memnuniyet duyar.
            </p>
            <Link
              href={`/agency/${agencySlug}/iletisim`}
              className="mt-6 inline-flex h-12 items-center gap-2 px-6 text-base font-semibold text-white shadow-card transition-transform hover:scale-[1.02]"
              style={{ backgroundColor: "var(--agency-primary)", borderRadius: "var(--radius-button)" }}
            >
              Bize Ulaşın
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="space-y-3 lg:col-span-8">
          {config.items.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <Reveal
                key={`${item.question}-${index}`}
                delay={index * 70}
                className={cn(
                  "overflow-hidden border bg-white",
                  isOpen ? "shadow-card" : "shadow-subtle hover:shadow-card"
                )}
                style={{
                  borderRadius: "var(--radius-card)",
                  borderColor: isOpen ? "color-mix(in srgb, var(--agency-primary) 35%, white)" : undefined,
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
                  style={{ outlineColor: "var(--agency-primary)" }}
                  aria-expanded={isOpen}
                >
                  <span className="flex items-center gap-4">
                    <span
                      className="w-7 shrink-0 text-sm font-bold tabular-nums transition-colors duration-300"
                      style={{ color: isOpen ? "var(--agency-primary)" : "rgb(152 162 179)" }}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-base font-semibold text-dark sm:text-lg">{item.question}</span>
                  </span>
                  <ChevronDown
                    className={cn("h-5 w-5 shrink-0 transition-transform duration-300", isOpen && "rotate-180")}
                    style={{ color: isOpen ? "var(--agency-primary)" : undefined }}
                  />
                </button>
                <div
                  className="grid transition-[grid-template-rows] duration-500 ease-out"
                  style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                >
                  <div className="overflow-hidden">
                    <p className="px-6 pb-6 pl-[68px] text-base leading-relaxed text-muted">{item.answer}</p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
