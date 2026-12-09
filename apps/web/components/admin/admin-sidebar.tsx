"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Building2, Package, BadgePercent, MonitorPlay, ScrollText, Newspaper, LogOut, X, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/admin", label: "Genel Bakış", icon: LayoutGrid },
  { href: "/admin/acenteler", label: "Acenteler", icon: Building2 },
  { href: "/admin/paketler", label: "Paketler", icon: Package },
  { href: "/admin/demolar", label: "Demolar", icon: MonitorPlay },
  { href: "/admin/teklifler", label: "Teklifler", icon: BadgePercent },
  { href: "/admin/blog", label: "Kurumsal Blog", icon: Newspaper },
  { href: "/admin/denetim-kayitlari", label: "Denetim Kayıtları", icon: ScrollText },
];

interface AdminSidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  adminName?: string;
  adminEmail?: string;
  onLogout?: () => void;
}

/** Deliberately dark/navy, unlike the agency dashboard's white Sidebar, and
 * carries an explicit "PLATFORM YÖNETİMİ" marker — there should never be a
 * moment of confusion about which area is being viewed. */
export function AdminSidebar({
  mobileOpen = false,
  onMobileClose,
  adminName = "",
  adminEmail = "",
  onLogout,
}: AdminSidebarProps) {
  const pathname = usePathname();

  const content = (
    <div className="flex h-full flex-col bg-dark text-white">
      <div className="flex h-16 items-center justify-between px-5">
        <div className="flex items-center gap-2">
          <Logo iconOnly />
          <span className="text-xs font-semibold uppercase tracking-wider text-white/50">Platform</span>
        </div>
        {onMobileClose ? (
          <button onClick={onMobileClose} aria-label="Menüyü kapat" className="text-white/60 hover:text-white md:hidden">
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <div className="mx-4 mb-2 flex items-center gap-2 rounded-md bg-white/5 px-3 py-2 text-xs text-white/70">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        Platform Yönetimi
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {navItems.map((item) => {
          const isActive = item.href === "/admin" ? pathname === item.href : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onMobileClose}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-md px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">
            {(adminName || "?").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{adminName || "Yönetici"}</p>
            <p className="truncate text-xs text-white/50">{adminEmail}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="mt-1 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/60 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Çıkış Yap
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden h-screen w-64 shrink-0 md:sticky md:top-0 md:flex">{content}</aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-dark/60" onClick={onMobileClose} aria-hidden="true" />
          <aside className="relative h-full w-72 shadow-lifted">{content}</aside>
        </div>
      ) : null}
    </>
  );
}
