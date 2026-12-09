"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import type { AgencyDTO, WebsiteNavItemDTO, WebsiteTheme } from "@turventa/shared";
import { cn } from "@/lib/utils";
import { useCustomerAuth } from "@/lib/customer-auth-context";
import { AgencyLogo } from "./agency-logo";

interface PublicHeaderProps {
  agency: AgencyDTO;
  navItems?: WebsiteNavItemDTO[];
  logoUrl?: string | null;
  theme?: WebsiteTheme;
}

export function PublicHeader({ agency, navItems: configuredNavItems = [], logoUrl, theme }: PublicHeaderProps) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const base = `/agency/${agency.slug}`;
  const direction = theme?.designDirection ?? "modern_travel";
  const { customer } = useCustomerAuth();
  const accountHref = customer ? `${base}/hesabim` : `${base}/giris`;
  const accountLabel = customer ? "Hesabım" : "Giriş Yap";

  // Pages with a full-bleed dark hero image behind the header: the homepage
  // and tour detail pages. The header starts transparent there and turns
  // solid once the user scrolls past the hero.
  const isTourDetail = pathname.startsWith(`${base}/turlar/`) && pathname !== `${base}/turlar`;
  const overlay = pathname === base || isTourDetail;

  useEffect(() => {
    if (!overlay) return;
    function handleScroll() {
      setScrolled(window.scrollY > 40);
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [overlay]);

  const isTransparent = overlay && !scrolled && !open;

  const visibleConfigured = configuredNavItems.filter((item) => item.isVisible);
  const navItems =
    visibleConfigured.length > 0
      ? visibleConfigured.map((item) => ({
          href: item.kind === "external" ? item.target : `${base}${item.target}`,
          label: item.label,
          external: item.kind === "external",
        }))
      : [
          { href: `${base}/turlar`, label: "Turlar", external: false },
          { href: `${base}/blog`, label: "Blog", external: false },
          { href: `${base}/hakkimizda`, label: "Hakkımızda", external: false },
          { href: `${base}/iletisim`, label: "İletişim", external: false },
        ];

  if (direction === "premium_travel") {
    return (
      <header
        data-print-hide
        className={cn(
          "sticky top-0 z-40 transition-colors duration-300",
          isTransparent ? "bg-transparent" : "border-b border-border bg-white/95 backdrop-blur"
        )}
      >
        <div className="container flex h-20 items-center justify-between gap-6 sm:h-24">
          <Link href={base} className="min-w-0 shrink-0">
            <AgencyLogo agency={agency} logoUrl={logoUrl} light={isTransparent} />
          </Link>

          <nav className="hidden items-center gap-8 xl:gap-10 lg:flex">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noreferrer" : undefined}
                  className={cn(
                    "text-xs font-medium uppercase tracking-[0.2em] transition-opacity hover:opacity-70",
                    isTransparent ? "text-white" : "text-dark"
                  )}
                  style={{ opacity: isActive ? 1 : isTransparent ? 0.85 : 0.65 }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex">
            <Link
              href={accountHref}
              className={cn(
                "whitespace-nowrap text-xs font-medium uppercase tracking-[0.2em] underline-offset-4 transition-opacity hover:opacity-70 hover:underline",
                isTransparent ? "text-white" : "text-dark"
              )}
            >
              {accountLabel}
            </Link>
          </div>

          <button
            className={cn("lg:hidden", isTransparent ? "text-white" : "text-dark")}
            onClick={() => setOpen((value) => !value)}
            aria-label="Menüyü aç/kapat"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {open ? (
          <div className="border-t border-border bg-white lg:hidden">
            <div className="container flex flex-col gap-1 py-5">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-dark"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href={accountHref}
                onClick={() => setOpen(false)}
                className="mt-2 border-t border-border py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-dark"
              >
                {accountLabel}
              </Link>
            </div>
          </div>
        ) : null}
      </header>
    );
  }

  if (direction === "adventure_discovery") {
    return (
      <header data-print-hide className="sticky top-0 z-40 pt-3 sm:pt-4">
        <div className="container">
          <div
            className={cn(
              "flex h-14 items-center justify-between rounded-full px-4 transition-all duration-300 sm:h-16 sm:px-6",
              isTransparent ? "bg-white/15 backdrop-blur-md" : "bg-white shadow-lifted"
            )}
          >
            <Link href={base} className="min-w-0">
              <AgencyLogo agency={agency} logoUrl={logoUrl} light={isTransparent} />
            </Link>

            <nav className="hidden items-center gap-1 lg:flex">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noreferrer" : undefined}
                    className={cn(
                      "rounded-full px-4 py-2 text-sm font-bold transition-colors",
                      isTransparent ? "text-white hover:bg-white/15" : "text-dark hover:bg-surface"
                    )}
                    style={isActive ? { backgroundColor: "var(--agency-primary)", color: "white" } : undefined}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="hidden lg:flex">
              <Link
                href={accountHref}
                className="rounded-full px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-transform hover:scale-105"
                style={{ backgroundColor: "var(--agency-primary)" }}
              >
                {accountLabel}
              </Link>
            </div>

            <button
              className={cn("lg:hidden", isTransparent ? "text-white" : "text-dark")}
              onClick={() => setOpen((value) => !value)}
              aria-label="Menüyü aç/kapat"
            >
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>

          {open ? (
            <div className="mt-2 rounded-3xl bg-white p-3 shadow-lifted lg:hidden">
              <div className="flex flex-col gap-1">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="rounded-2xl px-4 py-2.5 text-sm font-bold text-dark hover:bg-surface"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  href={accountHref}
                  onClick={() => setOpen(false)}
                  className="mt-1 rounded-2xl px-4 py-2.5 text-center text-sm font-bold text-white"
                  style={{ backgroundColor: "var(--agency-primary)" }}
                >
                  {accountLabel}
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </header>
    );
  }

  // modern_travel (default)
  return (
    <header
      data-print-hide
      className={cn(
        "sticky top-0 z-40 transition-colors duration-300",
        isTransparent ? "bg-transparent" : "border-b border-border bg-white/95 shadow-sm backdrop-blur"
      )}
    >
      <div className="container flex h-20 items-center justify-between gap-6 sm:h-24">
        <Link href={base} className="min-w-0 shrink-0">
          <AgencyLogo agency={agency} logoUrl={logoUrl} light={isTransparent} />
        </Link>

        <nav className="hidden items-center gap-9 md:flex">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            if (isTransparent) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noreferrer" : undefined}
                  className={cn(
                    "text-base font-medium text-white transition-opacity hover:opacity-80",
                    isActive ? "opacity-100" : "opacity-85"
                  )}
                >
                  {item.label}
                </Link>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noreferrer" : undefined}
                className="text-base font-medium transition-colors"
                style={isActive ? { color: "var(--agency-primary)" } : undefined}
              >
                <span className={isActive ? undefined : "text-muted hover:text-dark"}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex">
          <Link
            href={accountHref}
            className={cn(
              "rounded-full border px-6 py-2.5 text-sm font-semibold transition-colors",
              isTransparent
                ? "border-white/40 text-white hover:bg-white/10"
                : "border-border text-dark hover:bg-surface"
            )}
          >
            {accountLabel}
          </Link>
        </div>

        <button
          className={cn("md:hidden", isTransparent ? "text-white" : "text-dark")}
          onClick={() => setOpen((value) => !value)}
          aria-label="Menüyü aç/kapat"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-border bg-white md:hidden">
          <div className="container flex flex-col gap-1 py-4">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-dark hover:bg-surface"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href={accountHref}
              onClick={() => setOpen(false)}
              className="mt-2 rounded-md border border-border px-3 py-2.5 text-center text-sm font-medium text-dark hover:bg-surface"
            >
              {accountLabel}
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
