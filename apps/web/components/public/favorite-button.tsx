"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import type { TourDTO } from "@turventa/shared";
import { useCustomerAuth } from "@/lib/customer-auth-context";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";

/** A heart toggle for a tour's favorite status. Not logged in → sends the
 * visitor to sign in first (bounced back here afterward) rather than
 * silently failing or pretending the click worked. */
export function FavoriteButton({ agencySlug, tour }: { agencySlug: string; tour: TourDTO }) {
  const router = useRouter();
  const pathname = usePathname();
  const { customer, token } = useCustomerAuth();
  const [isFavorited, setIsFavorited] = useState(false);
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (!token) {
      setIsFavorited(false);
      return;
    }
    apiClient
      .get<TourDTO[]>(`/public/agencies/${agencySlug}/favorites`, token)
      .then((favorites) => setIsFavorited(favorites.some((favorite) => favorite.id === tour.id)))
      .catch(() => undefined);
  }, [token, agencySlug, tour.id]);

  async function toggle() {
    if (!customer || !token) {
      router.push(`/agency/${agencySlug}/giris?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    if (isPending) return;
    setIsPending(true);
    const next = !isFavorited;
    setIsFavorited(next);
    try {
      if (next) {
        await apiClient.post(`/public/agencies/${agencySlug}/favorites/${tour.id}`, undefined, token);
      } else {
        await apiClient.delete(`/public/agencies/${agencySlug}/favorites/${tour.id}`, token);
      }
    } catch {
      setIsFavorited(!next);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isPending}
      aria-label={isFavorited ? "Favorilerden çıkar" : "Favorilere ekle"}
      aria-pressed={isFavorited}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-white shadow-sm transition-transform hover:scale-105 disabled:opacity-60"
    >
      <Heart
        className={cn("h-4.5 w-4.5 transition-colors", isFavorited ? "fill-current" : "fill-none")}
        style={{ color: isFavorited ? "var(--agency-primary)" : undefined }}
      />
    </button>
  );
}
