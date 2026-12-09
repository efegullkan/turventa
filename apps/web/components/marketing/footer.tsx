import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { LEGAL_PAGES } from "@/lib/legal";

const columns = [
  {
    title: "Ürün",
    links: [
      { href: "/#ozellikler", label: "Özellikler" },
      { href: "/#web-sitesi", label: "Web siteniz" },
      { href: "/#nasil-calisir", label: "Nasıl çalışır?" },
      { href: "/pricing", label: "Fiyatlandırma" },
    ],
  },
  {
    title: "Kaynaklar",
    links: [
      { href: "/blog", label: "Blog" },
      { href: "/destek", label: "Destek" },
      { href: "/fotograf-kaynaklari", label: "Fotoğraf Kaynakları" },
    ],
  },
  {
    title: "Yasal",
    links: LEGAL_PAGES.map((page) => ({ href: page.href, label: page.label })),
  },
  {
    title: "Şirket",
    links: [
      { href: "/about", label: "Hakkımızda" },
      { href: "/login", label: "Giriş Yap" },
    ],
  },
];

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-white">
      <div className="container flex flex-col gap-12 py-16 md:flex-row md:justify-between">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Seyahat acenteleri için tur yönetimi, online rezervasyon ve markalı satış sitesi.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 sm:gap-12">
          {columns.map((column) => (
            <div key={column.title}>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-dark">{column.title}</p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-muted transition-colors hover:text-dark">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="container flex flex-col gap-2 border-t border-border py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} Turventa. Tüm hakları saklıdır.</p>
        <p>Acenteler için dijital satış platformu.</p>
      </div>
    </footer>
  );
}
