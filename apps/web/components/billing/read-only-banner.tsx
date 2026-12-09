"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Eye } from "lucide-react";
import { useAuthContext } from "@/lib/auth-context";
import { PLAN_PATH } from "@/lib/billing";

/** Shown on every dashboard page once the subscription has run out. The API
 * refuses all changes at that point; this tells people why before they hit it. */
export function ReadOnlyBanner() {
  const { readOnly, isOwner } = useAuthContext();
  const pathname = usePathname();
  if (!readOnly || pathname === PLAN_PATH) return null;

  return (
    <div
      data-print-hide
      className="mb-5 flex items-center gap-3 rounded-xl border border-rose-200 bg-gradient-to-r from-rose-50 via-white to-rose-50 px-4 py-3 shadow-subtle"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
        <Eye className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-dark">Hesabınız salt okunur modda</p>
        <p className="text-xs text-muted">
          Aboneliğiniz sona erdi: verilerinizi görüntüleyebilirsiniz ancak ekleme ve düzenleme kapalı, web siteniz de ziyaretçilere
          kapalı.{isOwner ? "" : " Planın yenilenmesi için acente yöneticinizle iletişime geçin."}
        </p>
      </div>
      {isOwner ? (
        <Link
          href={PLAN_PATH}
          className="hidden shrink-0 items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-subtle transition-colors hover:bg-rose-700 sm:inline-flex"
        >
          Planı yenile
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      ) : null}
    </div>
  );
}
