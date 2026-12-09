import { notFound, redirect } from "next/navigation";
import type { ApiResponse } from "@turventa/shared";

interface TourPageProps {
  params: Promise<{ tourSlug: string }>;
}

/**
 * Legacy pre-storefront route. Tours now only live at
 * `/agency/[agencySlug]/turlar/[tourSlug]` (branded, tenant-scoped). This
 * page no longer renders a tour itself — it exists solely so an old
 * bookmark or shared link still resolves to the real, branded page instead
 * of a dead end.
 */
export default async function LegacyTourRedirectPage({ params }: TourPageProps) {
  const { tourSlug } = await params;
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

  let response: Response;
  try {
    response = await fetch(`${apiUrl}/tours/resolve-agency/${tourSlug}`, { cache: "no-store" });
  } catch {
    notFound();
  }

  if (!response.ok) {
    notFound();
  }

  const payload = (await response.json()) as ApiResponse<{ agencySlug: string }>;
  if (!payload.success) {
    notFound();
  }

  redirect(`/agency/${payload.data.agencySlug}/turlar/${tourSlug}`);
}
