"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { AuthProvider, useAuthContext } from "@/lib/auth-context";
import { BillingProvider } from "@/lib/billing-context";
import { PlanBanner } from "@/components/billing/plan-banner";
import { ReadOnlyBanner } from "@/components/billing/read-only-banner";
import { EmailVerifyBanner } from "@/components/layout/email-verify-banner";
import { READ_ONLY_EVENT } from "@/lib/api-client";
import { PLAN_PATH } from "@/lib/billing";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Eye } from "lucide-react";
import { canAccessRoute } from "@/lib/dashboard-access";
import { AccessDenied } from "@/components/layout/access-denied";
import { DemoDashboardBanner } from "@/components/dashboard/demo-dashboard-banner";

const titles: Record<string, string> = {
  "/dashboard": "Genel Bakış",
  "/dashboard/tours": "Turlar",
  "/dashboard/tours/new": "Yeni Tur",
  "/dashboard/bookings": "Rezervasyonlar",
  "/dashboard/customers": "Müşteriler",
  "/dashboard/campaigns": "Kampanyalar",
  "/dashboard/campaigns/new": "Yeni Kampanya",
  "/dashboard/reports": "Raporlar",
  "/dashboard/channels": "Satış Kanalları",
  "/dashboard/website": "Web Siten",
  "/dashboard/website/design": "Tasarım",
  "/dashboard/website/pages": "Sayfalar",
  "/dashboard/website/navigation": "Navigasyon",
  "/dashboard/website/settings": "Medya Kütüphanesi",
  "/dashboard/blog": "Blog",
  "/dashboard/blog/yeni": "Yeni Yazı",
  "/dashboard/settings": "Ayarlar",
  "/dashboard/ekip": "Ekip Yönetimi",
  "/dashboard/plan": "Plan & Ödeme",
  "/dashboard/domain": "Alan Adı",
  "/dashboard/kategoriler": "Tur Kategorileri",
  "/dashboard/reviews": "Değerlendirmeler",
  "/dashboard/calendar": "Tur Takvimi",
};

function resolveTitle(pathname: string): string {
  if (titles[pathname]) return titles[pathname];
  if (/^\/dashboard\/tours\/[^/]+\/edit$/.test(pathname)) return "Turu Düzenle";
  if (/^\/dashboard\/blog\/[^/]+$/.test(pathname)) return "Yazıyı Düzenle";
  return "Turventa";
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [blockedOpen, setBlockedOpen] = useState(false);
  const { user, onboarding, isLoading, logout, can, isOwner } = useAuthContext();

  useEffect(() => {
    const onBlocked = () => setBlockedOpen(true);
    window.addEventListener(READ_ONLY_EVENT, onBlocked);
    return () => window.removeEventListener(READ_ONLY_EVENT, onBlocked);
  }, []);

  const title = resolveTitle(pathname);

  // Server is the source of truth for onboarding completion — an agency
  // that hasn't finished setup is sent to the wizard regardless of how it
  // landed on a /dashboard/* URL (fresh registration, direct link, a saved
  // bookmark, etc.).
  useEffect(() => {
    if (!isLoading && onboarding && !onboarding.completed && user?.role === "admin") {
      router.replace("/onboarding");
    }
  }, [isLoading, onboarding, user, router]);

  // Staff users never see the onboarding wizard — setting the agency up is the
  // main manager's job (the API refuses it for them too).
  if (isLoading || (onboarding && !onboarding.completed && isOwner)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <p className="text-sm text-muted">Yükleniyor...</p>
      </div>
    );
  }

  const userName = user ? `${user.firstName} ${user.lastName}` : "";
  const initials = getInitials(userName);

  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
        userName={userName}
        userEmail={user?.email ?? ""}
        userInitials={initials}
        onLogout={logout}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <DemoDashboardBanner />
        <Topbar
          title={title}
          onMenuClick={() => setMobileNavOpen(true)}
          userInitials={initials}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {canAccessRoute(pathname, can, isOwner) ? (
            <>
              <ReadOnlyBanner />
              <EmailVerifyBanner />
              <PlanBanner />
              {children}
            </>
          ) : (
            <AccessDenied />
          )}
        </main>
      </div>

      <Modal open={blockedOpen} onClose={() => setBlockedOpen(false)} title="Hesabınız salt okunur modda">
        <div className="space-y-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <Eye className="h-5 w-5" />
          </span>
          <p className="text-sm text-muted">
            Aboneliğinizin süresi dolduğu için bu değişiklik kaydedilmedi. Verilerinizi görüntülemeye ve dışa aktarmaya devam
            edebilirsiniz; ekleme ve düzenleme planınız yenilenince yeniden açılır.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setBlockedOpen(false)}>
              Tamam
            </Button>
            {isOwner ? (
              <Link href={PLAN_PATH} onClick={() => setBlockedOpen(false)}>
                <Button>Planı yenile</Button>
              </Link>
            ) : null}
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <BillingProvider>
        <DashboardShell>{children}</DashboardShell>
      </BillingProvider>
    </AuthProvider>
  );
}
