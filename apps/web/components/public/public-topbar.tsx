import Link from "next/link";
import { Mail, MapPin, Phone, Search, Tag } from "lucide-react";
import type { AgencyDTO } from "@turventa/shared";
import { Countdown } from "./motion";

interface PublicTopBarProps {
  agency: AgencyDTO;
  announcement?: { text: string; href: string; endAt: string } | null;
}

/** Slim strip above the header. Left: the agency's live campaign (a real
 * discount, linking to the campaigns page) or, when there is none, its city.
 * Right: the contact details the agency actually has on file, plus a quick
 * link to look up a booking. */
export function PublicTopBar({ agency, announcement }: PublicTopBarProps) {
  if (!agency.phone && !agency.email && !agency.city && !announcement) return null;

  return (
    <div
      data-print-hide
      className={announcement ? "text-white" : "hidden text-white sm:block"}
      style={{ backgroundColor: "var(--agency-secondary)" }}
    >
      <div className="container flex min-h-10 items-center justify-between gap-6 py-1.5 text-[13px]">
        <div className="flex min-w-0 items-center gap-3">
          {announcement ? (
            <Link
              href={announcement.href}
              className="group inline-flex min-w-0 items-center gap-2 rounded-full bg-white/10 py-1 pl-2.5 pr-3 transition-colors hover:bg-white/20"
            >
              <Tag className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--agency-accent, #fbbf24)" }} />
              <span className="truncate font-semibold">{announcement.text}</span>
              <Countdown endAt={announcement.endAt} variant="inline" className="hidden shrink-0 md:inline-flex" />
            </Link>
          ) : agency.city ? (
            <span className="flex items-center gap-1.5 opacity-90">
              <MapPin className="h-3.5 w-3.5" />
              {agency.city}
            </span>
          ) : null}
        </div>

        <div className="hidden items-center gap-5 sm:flex">
          <Link
            href={`/agency/${agency.slug}/rezervasyon`}
            className="flex items-center gap-1.5 opacity-90 transition-opacity hover:opacity-100"
          >
            <Search className="h-3.5 w-3.5" />
            Rezervasyon Sorgula
          </Link>
          {agency.phone ? (
            <a href={`tel:${agency.phone}`} className="flex items-center gap-1.5 opacity-90 transition-opacity hover:opacity-100">
              <Phone className="h-3.5 w-3.5" />
              {agency.phone}
            </a>
          ) : null}
          {agency.email ? (
            <a href={`mailto:${agency.email}`} className="hidden items-center gap-1.5 opacity-90 transition-opacity hover:opacity-100 lg:flex">
              <Mail className="h-3.5 w-3.5" />
              {agency.email}
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
