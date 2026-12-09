"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthContext } from "@/lib/auth-context";
import { canAccessRoute } from "@/lib/dashboard-access";

const FALLBACK_PAGES = [
  { href: "/dashboard", label: "Genel Bakış" },
  { href: "/dashboard/bookings", label: "Rezervasyonlar" },
  { href: "/dashboard/tours", label: "Turlar" },
  { href: "/dashboard/customers", label: "Müşteriler" },
  { href: "/dashboard/campaigns", label: "Kampanyalar" },
  { href: "/dashboard/reports", label: "Raporlar" },
];

/** Shown instead of a page the signed-in user has no permission for (a typed
 * URL or an old bookmark) — the sidebar already hides the link itself. */
export function AccessDenied() {
  const { can, isOwner } = useAuthContext();
  const fallback = FALLBACK_PAGES.find((page) => canAccessRoute(page.href, can, isOwner)) ?? FALLBACK_PAGES[0];

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <ShieldAlert className="h-6 w-6" />
      </span>
      <h1 className="mt-4 text-lg font-semibold text-dark">Bu sayfaya erişim yetkiniz yok</h1>
      <p className="mt-2 text-sm text-muted">
        Hesabınıza bu bölüm için izin verilmemiş. Erişmeniz gerekiyorsa acente yöneticinizden yetki isteyin.
      </p>
      <Link href={fallback.href} className="mt-6">
        <Button>{fallback.label} sayfasına dön</Button>
      </Link>
    </div>
  );
}
