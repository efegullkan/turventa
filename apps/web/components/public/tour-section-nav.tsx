"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export interface SectionNavItem {
  id: string;
  label: string;
}

/** Sticky "jump to" bar for the long tour page. Highlights whichever section
 * is currently in view and scrolls smoothly to the others. */
export function TourSectionNav({ items }: { items: SectionNavItem[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const targets = items
      .map((item) => document.getElementById(item.id))
      .filter((node): node is HTMLElement => node !== null);
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: 0 }
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav
      aria-label="Sayfa bölümleri"
      data-print-hide
      data-sharp
      className="sticky top-20 z-30 -mx-1 mb-8 overflow-x-auto rounded-2xl border border-border bg-white/90 px-2 py-2 shadow-card backdrop-blur-xl sm:top-24"
    >
      <ul className="flex min-w-max items-center gap-1">
        {items.map((item) => {
          const isActive = item.id === active;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "relative block rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-300",
                  isActive ? "text-white" : "text-muted hover:bg-surface hover:text-dark"
                )}
                style={isActive ? { backgroundColor: "var(--agency-primary)" } : undefined}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
