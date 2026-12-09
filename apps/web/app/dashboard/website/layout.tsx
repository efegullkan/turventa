"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/dashboard/website", label: "Genel Bakış" },
  { href: "/dashboard/website/design", label: "Tasarım" },
  { href: "/dashboard/website/pages", label: "Sayfalar" },
  { href: "/dashboard/website/navigation", label: "Navigasyon" },
  { href: "/dashboard/website/settings", label: "Medya Kütüphanesi" },
];

export default function WebsiteStudioLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <div className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((tab) => {
          const isActive = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "shrink-0 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "border-brand text-brand"
                  : "border-transparent text-muted hover:text-dark"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
      {children}
    </div>
  );
}
