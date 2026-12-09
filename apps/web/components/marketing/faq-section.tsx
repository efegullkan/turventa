"use client";

import { TRIAL_DAYS } from "@turventa/shared";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, Minus, Plus, Rocket, Search, SearchX, ShieldCheck, Tag, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DASHBOARD_DEMO_PATH, DEMO_SITE_PATH } from "@/lib/marketing-config";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

const CATEGORIES = [
  { id: "baslangic", label: "Başlangıç", icon: Rocket },
  { id: "site", label: "Site ve rezervasyon", icon: Tag },
  { id: "ekip", label: "Ekip ve güvenlik", icon: ShieldCheck },
  { id: "plan", label: "Plan ve ücret", icon: Users },
] as const;

type CategoryId = (typeof CATEGORIES)[number]["id"];

const FAQS: { category: CategoryId; q: string; a: string }[] = [
  {
    category: "baslangic",
    q: "Turventa kimler için?",
    a: "Tur ve paket satışı yapan, kendi markasıyla online satış kanalı kurmak isteyen seyahat acenteleri için tasarlandı. Tek kişilik butik acenteden çok kullanıcılı ekiplere kadar ölçeklenir.",
  },
  {
    category: "baslangic",
    q: "Teknik bilgiye ihtiyacım var mı?",
    a: "Hayır. Kayıt olduktan sonra turlarınızı panelden bir form doldurur gibi eklersiniz; web siteniz ve rezervasyon sistemi otomatik hazır olur. Ajans, yazılımcı veya hosting gerekmez.",
  },
  {
    category: "baslangic",
    q: "Kurulum ne kadar sürer?",
    a: "Kayıt olduğunuz anda web siteniz ve yönetim paneliniz oluşur. İlk turunuzu aynı gün ekleyip yayınlayabilirsiniz; taslak olarak hazırlayıp hazır olunca yayına da alabilirsiniz.",
  },
  {
    category: "baslangic",
    q: "Ücretsiz deneme var mı?",
    a: `Evet. En uygun fiyatlı planı seçtiğinizde ${TRIAL_DAYS} gün ücretsiz deneme başlar ve kredi kartı istenmez. Diğer planlar kayıt olduğunuzda hemen aktif olur.`,
  },
  {
    category: "site",
    q: "Kendi logom ve renklerimle site olur mu?",
    a: "Evet. Kayıt olduğunuz anda turventa.com/agency/acente-adiniz adresinde logonuz ve renklerinizle bir satış siteniz oluşur. Üç farklı tasarım yönünden (Modern, Premium, Macera) birini seçebilir, sayfalarınızı ve menünüzü düzenleyebilirsiniz.",
  },
  {
    category: "site",
    q: "Rezervasyon ve ödeme nasıl çalışıyor?",
    a: "Müşteri kalkış tarihini ve kişi sayısını seçip talep gönderdiğinde kontenjan kilitlenir ve talep panelinize düşer. Siz onaylar ya da reddedersiniz. Ödeme şu an platform üzerinden alınmaz; acente ile müşteri arasında yürür, ödeme kayıtlarını panelden girersiniz.",
  },
  {
    category: "site",
    q: "Müşterilerim hesap açabilir mi?",
    a: "Evet. Müşterileriniz sitenizde hesap oluşturup rezervasyon taleplerini takip edebilir, beğendikleri turları favorilerine ekleyebilir.",
  },
  {
    category: "site",
    q: "Kampanya ve indirimleri nasıl yayınlarım?",
    a: "Panelden yüzde ya da sabit tutarlı bir kampanya oluşturur, tarih aralığını ve varsa indirim kodunu belirlersiniz. Kampanya sitenizde ana sayfada ve ilgili tur kartlarında otomatik görünür, performansı raporlarda izlenir.",
  },
  {
    category: "ekip",
    q: "Çalışanlarım da kullanabilir mi?",
    a: "Evet. Ana yönetici olarak çalışanlarınıza ayrı hesap açar, her bölüm için erişim yok, görüntüleme veya tam yetki verirsiniz. Değişiklik anında geçerli olur; istediğiniz an hesabı devre dışı bırakabilirsiniz. Kullanıcı sayısı planınıza göre belirlenir.",
  },
  {
    category: "ekip",
    q: "Verilerim diğer acentelerle karışır mı?",
    a: "Hayır. Her acentenin turları, müşterileri ve rezervasyonları diğerlerinden tamamen izole tutulur; bir acente başka bir acentenin verisine erişemez.",
  },
  {
    category: "plan",
    q: "Plan limitime ulaşırsam ne olur?",
    a: "Aktif tur ya da kullanıcı limitine ulaştığınızda yeni tur veya kullanıcı eklemek için paketinizi yükseltmeniz istenir. Mevcut verileriniz ve yayındaki turlarınız etkilenmez.",
  },
  {
    category: "plan",
    q: "İstediğim zaman bırakabilir miyim?",
    a: "Evet. Uzun vadeli taahhüt yoktur; istediğiniz zaman kullanmayı bırakabilirsiniz.",
  },
];

export function MarketingFAQSection() {
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [query, setQuery] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(FAQS[0].q);

  const normalizedQuery = query.trim().toLocaleLowerCase("tr");
  const filtered = useMemo(
    () =>
      FAQS.filter((item) => {
        if (category !== "all" && item.category !== category) return false;
        if (!normalizedQuery) return true;
        return (item.q + " " + item.a).toLocaleLowerCase("tr").includes(normalizedQuery);
      }),
    [category, normalizedQuery]
  );

  return (
    <section id="sss" className="scroll-mt-20 bg-surface py-20 sm:py-28">
      <div className="container">
        <SectionHeading
          eyebrow="Merak edilenler"
          title="Aklınıza takılan her şeyin cevabı burada"
          subtitle="Kategoriye göre gezin ya da sorunuzu yazarak arayın."
        />

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[0.8fr_1.4fr] lg:gap-12">
          {/* help card */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="relative overflow-hidden rounded-3xl bg-navy p-7 text-white shadow-lifted-lg">
              <div aria-hidden className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-brand/40 blur-3xl" />
              <div aria-hidden className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-brand-soft/20 blur-3xl" />
              <div className="relative">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-soft">En iyi cevap</p>
                <h3 className="mt-2 text-2xl font-extrabold leading-tight">Önce kendiniz görün</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/70">
                  Örnek bir acentenin gerçek müşteri sitesini gezin; kayıt olursanız sizin için de aynısı oluşur.
                </p>
                <Link
                  href={DEMO_SITE_PATH}
                  target="_blank"
                  className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-white/25 bg-white/10 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                >
                  Örnek siteyi gezin <ExternalLink className="h-4 w-4" />
                </Link>
                <Link
                  href={DASHBOARD_DEMO_PATH}
                  target="_blank"
                  className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-white/25 bg-white/10 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                >
                  Yönetim panelini deneyin <ExternalLink className="h-4 w-4" />
                </Link>
                <Link href="/register" className="group mt-3 block">
                  <Button className="marketing-shine h-11 w-full bg-brand hover:bg-brand/90">
                    {TRIAL_DAYS} gün ücretsiz başlayın
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Button>
                </Link>
              </div>
            </div>
            <p className="mt-4 px-1 text-xs leading-relaxed text-muted">
              Kredi kartı gerekmez ve taahhüt yoktur — istediğiniz zaman bırakabilirsiniz.
            </p>
          </aside>

          {/* questions */}
          <div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Sorunuzu yazın… (örn. ödeme, ekip, site)"
                aria-label="Sorularda ara"
                className="h-14 w-full rounded-2xl border border-border bg-white pl-12 pr-4 text-base text-dark shadow-card outline-none transition-shadow placeholder:text-muted/70 focus:border-brand/50 focus:shadow-lifted focus:ring-4 focus:ring-brand/10"
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {[{ id: "all" as const, label: "Tümü", icon: null }, ...CATEGORIES].map((item) => {
                const Icon = item.icon;
                const isActive = category === item.id;
                const count = item.id === "all" ? FAQS.length : FAQS.filter((faq) => faq.category === item.id).length;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    aria-pressed={isActive}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-300",
                      isActive
                        ? "border-brand bg-brand text-white shadow-lifted"
                        : "border-border bg-white text-muted hover:border-brand/40 hover:text-dark"
                    )}
                  >
                    {Icon ? <Icon className="h-4 w-4" /> : null}
                    {item.label}
                    <span className={cn("rounded-full px-1.5 text-[10px] font-bold", isActive ? "bg-white/25" : "bg-surface")}>{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 space-y-3">
              {filtered.length === 0 ? (
                <div className="anim-slide-up rounded-2xl border border-dashed border-border bg-white p-10 text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface text-muted">
                    <SearchX className="h-6 w-6" />
                  </span>
                  <p className="mt-4 text-base font-bold text-dark">Bu aramayla eşleşen soru bulunamadı</p>
                  <p className="mt-1 text-sm text-muted">Farklı bir kelime deneyin ya da hemen ücretsiz deneyip kendiniz görün.</p>
                  <Link href="/register" className="mt-5 inline-block">
                    <Button>Ücretsiz Başla</Button>
                  </Link>
                </div>
              ) : (
                filtered.map((item, index) => {
                  const isOpen = openKey === item.q;
                  const CategoryIcon = CATEGORIES.find((entry) => entry.id === item.category)?.icon ?? Rocket;
                  return (
                    <div
                      key={item.q}
                      className={cn(
                        "anim-slide-up overflow-hidden rounded-2xl border bg-white transition-all duration-300",
                        isOpen ? "border-brand/40 shadow-lifted" : "border-border shadow-subtle hover:border-brand/25 hover:shadow-card"
                      )}
                      style={{ animationDelay: `${index * 40}ms` }}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenKey(isOpen ? null : item.q)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center gap-4 px-5 py-4 text-left"
                      >
                        <span
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-300",
                            isOpen ? "bg-brand text-white" : "bg-surface text-muted"
                          )}
                        >
                          <CategoryIcon className="h-[18px] w-[18px]" />
                        </span>
                        <span className="min-w-0 flex-1 text-[15px] font-bold leading-snug text-dark sm:text-base">{item.q}</span>
                        <span
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300",
                            isOpen ? "border-brand bg-brand/10 text-brand" : "border-border text-muted"
                          )}
                        >
                          {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                        </span>
                      </button>
                      <div
                        className="grid transition-[grid-template-rows] duration-500 ease-out"
                        style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                      >
                        <div className="overflow-hidden">
                          <p className="px-5 pb-5 pr-6 text-sm leading-relaxed text-muted sm:pl-[76px] sm:text-[15px]">{item.a}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
