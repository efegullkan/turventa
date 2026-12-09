import type { Metadata } from "next";
import { cache } from "react";
import type {
  ApiResponse,
  AgencyDTO,
  PublicCampaignCardDTO,
  TourDepartureDTO,
  TourDisplayDiscountDTO,
  TourDTO,
  TourReviewsPageDTO,
  WebsiteNavItemDTO,
  WebsitePageMetaDTO,
  WebsitePageType,
  WebsiteSectionDTO,
  WebsiteTheme,
} from "@turventa/shared";

import { isDemoSlug } from "./demo/constants";
import { getDemoReviewsPage } from "./demo/reviews";
import {
  getDemoAgency,
  getDemoBannerCampaigns,
  getDemoBookingLookup,
  getDemoCampaigns,
  getDemoDepartures,
  getDemoTourBySlug,
  getDemoTourDiscounts,
  getDemoTours,
  getDemoWebsiteConfig,
} from "./demo/data";

/**
 * Server-side data access for the agency public storefront (app/agency/[agencySlug]).
 * Wrapped in React's `cache()` so a layout and its nested pages that both need
 * the same agency/tour data within one request only hit the API once.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

async function fetchJson<T>(path: string): Promise<T | null> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { cache: "no-store" });
  } catch {
    return null;
  }

  if (!response.ok) return null;

  const payload = (await response.json()) as ApiResponse<T>;
  return payload.success ? payload.data : null;
}

export interface PublicSiteStatus {
  state: "available" | "unavailable" | "not_found";
  agency: AgencyDTO | null;
}

/** Tells a missing agency from one whose site is switched off (subscription
 * run out), so the latter can get a proper page instead of a 404. Null only
 * when the API itself can't be reached. */
export const getSiteStatus = cache(async (agencySlug: string): Promise<PublicSiteStatus | null> => {
  if (isDemoSlug(agencySlug)) {
    const agency = await getDemoAgency(agencySlug);
    return agency ? { state: "available", agency } : { state: "not_found", agency: null };
  }
  return fetchJson<PublicSiteStatus>(`/agencies/site-status/${agencySlug}`);
});

export const getAgencyBySlug = cache(async (agencySlug: string): Promise<AgencyDTO | null> => {
  if (isDemoSlug(agencySlug)) return getDemoAgency(agencySlug);
  return fetchJson<AgencyDTO>(`/agencies/public/${agencySlug}`);
});

export interface PublicWebsiteConfig {
  /** Whether the "made with Turventa" line shows (absent = yes). */
  branding?: { showTurventaCredit: boolean };
  theme: WebsiteTheme;
  sections: WebsiteSectionDTO[];
  navItems: WebsiteNavItemDTO[];
  pages: Partial<Record<WebsitePageType, WebsitePageMetaDTO>>;
}

export const getWebsiteConfig = cache(async (agencySlug: string): Promise<PublicWebsiteConfig | null> => {
  if (isDemoSlug(agencySlug)) return getDemoWebsiteConfig(agencySlug);
  return fetchJson<PublicWebsiteConfig>(`/public/agencies/${agencySlug}/website`);
});

export const getAgencyTours = cache(async (agencySlug: string): Promise<TourDTO[]> => {
  if (isDemoSlug(agencySlug)) return getDemoTours(agencySlug);
  const tours = await fetchJson<TourDTO[]>(`/tours/by-agency/${agencySlug}`);
  return tours ?? [];
});

export const getAgencyTourBySlug = cache(
  async (agencySlug: string, tourSlug: string): Promise<TourDTO | null> => {
    if (isDemoSlug(agencySlug)) return getDemoTourBySlug(agencySlug, tourSlug);
    return fetchJson<TourDTO>(`/tours/public/${agencySlug}/${tourSlug}`);
  }
);

/** First page of a tour's published reviews, with the rating summary. */
export const getTourReviews = cache(async (agencySlug: string, tourSlug: string): Promise<TourReviewsPageDTO> => {
  if (isDemoSlug(agencySlug)) return getDemoReviewsPage(tourSlug);
  const page = await fetchJson<TourReviewsPageDTO>(`/public/agencies/${agencySlug}/tours/${tourSlug}/reviews`);
  return page ?? { summary: { average: null, count: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } }, items: [], page: 1, pageSize: 10, total: 0 };
});

export const getTourDepartures = cache(
  async (agencySlug: string, tourSlug: string): Promise<TourDepartureDTO[]> => {
    if (isDemoSlug(agencySlug)) return getDemoDepartures(agencySlug, tourSlug);
    const departures = await fetchJson<TourDepartureDTO[]>(
      `/public/agencies/${agencySlug}/tours/${tourSlug}/departures`
    );
    return departures ?? [];
  }
);

export interface PublicBookingLookup {
  reference: string;
  tourName: string;
  tourLocation: string;
  tourCoverImageUrl: string | null;
  departureStartDate: string | null;
  departureEndDate: string | null;
  participantCount: number;
  adultCount: number | null;
  childCount: number | null;
  amountBeforeDiscount: number;
  discountAmount: number;
  totalPrice: number;
  currency: string;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  createdAt: string;
}

export const getPublicCampaigns = cache(async (agencySlug: string): Promise<PublicCampaignCardDTO[]> => {
  if (isDemoSlug(agencySlug)) return getDemoCampaigns(agencySlug);
  const campaigns = await fetchJson<PublicCampaignCardDTO[]>(`/public/agencies/${agencySlug}/campaigns`);
  return campaigns ?? [];
});

export const getBannerCampaigns = cache(async (agencySlug: string): Promise<PublicCampaignCardDTO[]> => {
  if (isDemoSlug(agencySlug)) return getDemoBannerCampaigns(agencySlug);
  const campaigns = await fetchJson<PublicCampaignCardDTO[]>(`/public/agencies/${agencySlug}/campaigns/banner`);
  return campaigns ?? [];
});

/** One request for every tour id on the page — never one request per card
 * (see campaigns.controller.ts tourDiscounts / campaigns.service.ts
 * resolveDisplayDiscountsForTours, which does the same batching server-side). */
export const getTourDiscounts = cache(
  async (agencySlug: string, tourIds: string[]): Promise<Record<string, TourDisplayDiscountDTO>> => {
    if (tourIds.length === 0) return {};
    if (isDemoSlug(agencySlug)) return getDemoTourDiscounts(agencySlug, tourIds);
    const rows = await fetchJson<TourDisplayDiscountDTO[]>(
      `/public/agencies/${agencySlug}/campaigns/tour-discounts?tourIds=${tourIds.join(",")}`
    );
    const map: Record<string, TourDisplayDiscountDTO> = {};
    for (const row of rows ?? []) map[row.tourId] = row;
    return map;
  }
);

export const getBookingByReference = cache(
  async (agencySlug: string, reference: string): Promise<PublicBookingLookup | null> => {
    if (isDemoSlug(agencySlug)) return /^demo/i.test(reference) ? getDemoBookingLookup(agencySlug, reference) : null;
    return fetchJson<PublicBookingLookup>(
      `/public/agencies/${agencySlug}/bookings/${encodeURIComponent(reference)}`
    );
  }
);

/** Metadata for a page that found no agency/content. While an agency's site
 * is switched off the layout shows the "closed" page, so the tab should carry
 * the agency's name (and stay out of search results) rather than "not found". */
export async function notFoundMetadata(agencySlug: string): Promise<Metadata> {
  const status = await getSiteStatus(agencySlug);
  if (status?.state === "unavailable") {
    return { title: status.agency?.name, robots: { index: false, follow: false } };
  }
  return { title: "Sayfa bulunamadı" };
}
