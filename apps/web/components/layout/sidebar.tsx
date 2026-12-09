"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Map,
  CalendarCheck,
  CalendarRange,
  Users,
  Share2,
  Globe,
  Newspaper,
  Settings,
  LogOut,
  BarChart3,
  Tag,
  FolderTree,
  UserCog,
  CreditCard,
  AtSign,
  Lock,
  Star,
  X,
} from "lucide-react";
import { Logo } from "./logo";
import { cn } from "@/lib/utils";
import { useAuthContext } from "@/lib/auth-context";
import { canAccessRoute } from "@/lib/dashboard-access";
import { PlanWidget } from "@/components/billing/plan-widget";
import { usePlanFeatures, type GatedFeature } from "@/lib/plan-access";

/** Menu entries that belong to a plan feature: when the plan lacks it the entry stays
 * visible, with a lock and the plan that opens it — a gentle nudge, not a hidden page. */
const FEATURE_BY_HREF: Record<string, GatedFeature> = {
  "/dashboard/blog": "blog",
  "/dashboard/calendar": "calendar",
};

const navGroups = [
  {
    label: "Genel",
    items: [{ href: "/dashboard", label: "Genel Bakış", icon: LayoutGrid }],
  },
  {
    label: "İşletme Yönetimi",
    items: [
      { href: "/dashboard/bookings", label: "Rezervasyonlar", icon: CalendarCheck },
      { href: "/dashboard/calendar", label: "Tur Takvimi", icon: CalendarRange },
      { href: "/dashboard/tours", label: "Turlar", icon: Map },
      { href: "/dashboard/kategoriler", label: "Tur Kategorileri", icon: FolderTree },
      { href: "/dashboard/reviews", label: "Değerlendirmeler", icon: Star },
      { href: "/dashboard/customers", label: "Müşteriler (CRM)", icon: Users },
      { href: "/dashboard/campaigns", label: "Kampanyalar", icon: Tag },
      { href: "/dashboard/reports", label: "Raporlar", icon: BarChart3 },
      { href: "/dashboard/channels", label: "Satış Kanalları", icon: Share2 },
    ],
  },
  {
    label: "Web Sitesi",
    items: [
      { href: "/dashboard/website", label: "Web Siten", icon: Globe },
      { href: "/dashboard/blog", label: "Blog", icon: Newspaper },
      { href: "/dashboard/domain", label: "Alan Adı", icon: AtSign },
    ],
  },
  {
    label: "Hesap",
    items: [
      { href: "/dashboard/ekip", label: "Ekip Yönetimi", icon: UserCog },
      { href: "/dashboard/plan", label: "Plan & Ödeme", icon: CreditCard },
      { href: "/dashboard/settings", label: "Ayarlar", icon: Settings },
    ],
  },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  userName?: string;
  userEmail?: string;
  userInitials?: string;
  onLogout?: () => void;
}

export function Sidebar({
  mobileOpen = false,
  onMobileClose,
  userName = "",
  userEmail = "",
  userInitials = "?",
  onLogout,
}: SidebarProps) {
  const pathname = usePathname();
  const { can, isOwner, user } = useAuthContext();
  const { isLocked, unlockingPlan } = usePlanFeatures();

  // Only offer what this user may open; empty groups disappear entirely.
  const visibleGroups = navGroups
    .map((group) => ({ ...group, items: group.items.filter((item) => canAccessRoute(item.href, can, isOwner)) }))
    .filter((group) => group.items.length > 0);

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo />
        {onMobileClose ? (
          <button
            onClick={onMobileClose}
            aria-label="Menüyü kapat"
            className="text-muted hover:text-dark md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
        {visibleGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted/70">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive =
                  item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onMobileClose}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-brand/10 text-brand"
                        : "text-muted hover:bg-surface hover:text-dark"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="flex-1 whitespace-nowrap">{item.label}</span>
                    {FEATURE_BY_HREF[item.href] && isLocked(FEATURE_BY_HREF[item.href]) ? (
                      <span
                        title={
                          unlockingPlan(FEATURE_BY_HREF[item.href])
                            ? `${unlockingPlan(FEATURE_BY_HREF[item.href])} planıyla açılır`
                            : "Bu özellik planınızda yok"
                        }
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand"
                      >
                        <Lock className="h-3 w-3" />
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <PlanWidget onNavigate={onMobileClose} />

      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 rounded-md px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white">
            {userInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-dark">{userName || "Kullanıcı"}</p>
            <p className="truncate text-xs text-muted">{userEmail}</p>
            {user ? (
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand">
                {user.role === "admin" ? "Ana Yönetici" : "Ekip Üyesi"}
              </p>
            ) : null}
          </div>
        </div>
        <button
          onClick={onLogout}
          className="mt-1 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-dark"
        >
          <LogOut className="h-4 w-4" />
          Çıkış Yap
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden h-screen w-64 shrink-0 border-r border-border bg-white md:sticky md:top-0 md:flex">
        {content}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-dark/40" onClick={onMobileClose} aria-hidden="true" />
          <aside className="relative h-full w-72 bg-white shadow-lifted">{content}</aside>
        </div>
      ) : null}
    </>
  );
}
