"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Copy, Tag } from "lucide-react";
import type { PublicCampaignCardDTO } from "@turventa/shared";
import { track } from "@/lib/analytics";
import { formatCurrency, formatDate } from "@/lib/utils";

function discountLabel(campaign: PublicCampaignCardDTO): string {
  const amount = campaign.discountType === "percentage" ? `%${campaign.discountValue}` : formatCurrency(campaign.discountValue);
  return campaign.requiresCode ? `Kodla ${amount} indirim` : `${amount} indirim`;
}

export function CampaignCard({ agencySlug, campaign }: { agencySlug: string; campaign: PublicCampaignCardDTO }) {
  const trackedRef = useRef(false);

  useEffect(() => {
    if (trackedRef.current) return;
    trackedRef.current = true;
    track(agencySlug, "campaign_view", { campaignId: campaign.id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleClick() {
    track(agencySlug, "campaign_click", { campaignId: campaign.id });
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-white shadow-subtle">
      {campaign.bannerImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={campaign.bannerImageUrl} alt="" className="h-40 w-full object-cover" />
      ) : (
        <div
          className="flex h-40 w-full items-center justify-center text-white"
          style={{ background: "linear-gradient(145deg, var(--agency-secondary), var(--agency-primary))" }}
        >
          <Tag className="h-10 w-10" />
        </div>
      )}
      <div className="p-5">
        <span
          className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold text-white"
          style={{ backgroundColor: "var(--agency-primary)" }}
        >
          {discountLabel(campaign)}
        </span>
        <h3 className="mt-2 text-lg font-semibold text-dark">{campaign.name}</h3>
        {campaign.shortPromoText ? <p className="mt-1 text-sm text-muted">{campaign.shortPromoText}</p> : null}
        {campaign.description ? <p className="mt-2 whitespace-pre-line text-sm text-muted">{campaign.description}</p> : null}

        <p className="mt-3 text-xs text-muted">
          {formatDate(campaign.endAt)} tarihine kadar geçerli
          {campaign.minimumAmount !== null ? ` · Minimum ${formatCurrency(campaign.minimumAmount)}` : ""}
        </p>

        {campaign.publicCodes.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {campaign.publicCodes.map((code) => (
              <span
                key={code}
                className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-border bg-surface px-2.5 py-1 font-mono text-xs font-semibold text-dark"
              >
                <Copy className="h-3 w-3" />
                {code}
              </span>
            ))}
          </div>
        ) : null}

        {campaign.terms ? <p className="mt-3 text-xs leading-relaxed text-muted">{campaign.terms}</p> : null}

        <Link
          href={campaign.appliesToAllTours ? `/agency/${agencySlug}/turlar` : `/agency/${agencySlug}/turlar`}
          onClick={handleClick}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold"
          style={{ color: "var(--agency-primary)" }}
        >
          Turları İncele →
        </Link>

        {!campaign.appliesToAllTours && campaign.tours.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {campaign.tours.map((tour) => (
              <Link
                key={tour.id}
                href={`/agency/${agencySlug}/turlar/${tour.slug}`}
                onClick={handleClick}
                className="rounded-full border border-border px-3 py-1 text-xs text-dark hover:bg-surface"
              >
                {tour.name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
