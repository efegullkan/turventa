"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminAuthProvider, useAdminAuthContext } from "@/lib/admin-auth-context";

const titles: Record<string, string> = {
  "/admin": "Genel Bakış",
  "/admin/acenteler": "Acenteler",
  "/admin/paketler": "Paketler",
  "/admin/blog": "Kurumsal Blog",
  "/admin/blog/yeni": "Yeni Yazı",
  "/admin/denetim-kayitlari": "Denetim Kayıtları",
};

function resolveTitle(pathname: string): string {
  if (titles[pathname]) return titles[pathname];
  if (/^\/admin\/acenteler\/[^/]+$/.test(pathname)) return "Acente Detayı";
  if (/^\/admin\/blog\/[^/]+$/.test(pathname)) return "Yazıyı Düzenle";
  return "Platform Yönetimi";
}

function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { admin, isLoading, logout } = useAdminAuthContext();

  // The login page renders outside this guarded shell (see app/admin/login,
  // which is NOT inside this layout's route group) — anything reaching here
  // must have a verified admin session.
  if (isLoading || !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <p className="text-sm text-muted">Yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-surface">
      <AdminSidebar
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
        adminName={admin.name}
        adminEmail={admin.email}
        onLogout={logout}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-white/80 px-4 backdrop-blur sm:px-6">
          <button
            onClick={() => setMobileNavOpen(true)}
            aria-label="Menüyü aç"
            className="text-muted hover:text-dark md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h2 className="text-base font-semibold text-dark">{resolveTitle(pathname)}</h2>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // The login page must render completely outside the guard — it's reached
  // precisely because there is no valid session yet, so wrapping it in the
  // same AdminAuthProvider/AdminShell would redirect-loop against itself.
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  return (
    <AdminAuthProvider>
      <AdminShell>{children}</AdminShell>
    </AdminAuthProvider>
  );
}
