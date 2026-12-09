"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { TRIAL_DAYS } from "@turventa/shared";
import type { OfferPreviewDTO, PackageDTO } from "@turventa/shared";
import { AuthLayout } from "@/components/marketing/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OfferCodeBox } from "@/components/billing/offer-code-box";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { storeAuthToken } from "@/lib/auth";
import { formatCurrency, formatStorageMb, cn } from "@/lib/utils";
import { offerDuration, offerHeadline } from "@/lib/offers";

interface RegisterResponse {
  token: string;
}

type Step = "plan" | "details";

function featureList(pkg: PackageDTO): string[] {
  const features = [
    pkg.maxTours === null ? "Sınırsız aktif tur" : `${pkg.maxTours} aktif tur`,
    pkg.maxUsers === null ? "Sınırsız kullanıcı" : `${pkg.maxUsers} kullanıcı`,
  ];
  features.push(pkg.maxCampaigns === null ? "Sınırsız kampanya" : `${pkg.maxCampaigns} kampanya`);
  features.push(pkg.maxStorageMb === null ? "Sınırsız depolama alanı" : `${formatStorageMb(pkg.maxStorageMb)} depolama alanı`);
  if (pkg.features.blog !== false) features.push(pkg.maxBlogPosts === null ? "Sınırsız blog yazısı" : `${pkg.maxBlogPosts} blog yazısı`);
  if (pkg.features.calendar !== false) features.push("Tur takvimi");
  if (pkg.features.reviewReplies !== false) features.push("Yorumlara yanıt verme");
  features.push(pkg.features.premiumDesigns !== false ? "3 tasarım yönü" : "Modern tasarım yönü");
  if (pkg.features.advancedReports !== false) features.push("Gelişmiş raporlar");
  if (pkg.features.reporting !== false) features.push("CSV rapor indirme");
  if (pkg.customDomainEnabled) features.push("Özel alan adı desteği (alan adı ücreti ayrı)");
  if (pkg.features.removeBranding === true) features.push("Turventa imzasını kaldırma");
  return features;
}

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("plan");
  const [packages, setPackages] = useState<PackageDTO[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(true);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);

  const [agencyName, setAgencyName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [offer, setOffer] = useState<OfferPreviewDTO | null>(null);
  // A code that came in the link (/register?teklif=KOD) is checked as soon as the page opens.
  const [linkCode, setLinkCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function applyOffer(code: string) {
    const preview = await apiClient.get<OfferPreviewDTO>(`/public/offers/preview?code=${encodeURIComponent(code)}`);
    setOffer(preview);
    // A code tied to one plan: jump to that plan so the price shown is the price paid.
    if (preview.packageId) setSelectedPackageId(preview.packageId);
  }

  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get("teklif");
    if (fromLink) {
      setLinkCode(fromLink.trim().toUpperCase());
      applyOffer(fromLink).catch(() => undefined);
    }
    apiClient
      .get<PackageDTO[]>("/public/packages")
      .then((result) => {
        setPackages(result);
        if (result.length > 0) {
          const requestedId = new URLSearchParams(window.location.search).get("plan");
          const requested = result.find((pkg) => pkg.id === requestedId);
          if (requested) {
            // Arrived from a plan on the pricing section — the choice is
            // already made, so go straight to the account details.
            setSelectedPackageId(requested.id);
            setStep("details");
          } else {
            const recommendedIndex = Math.floor((result.length - 1) / 2);
            setSelectedPackageId(result[recommendedIndex].id);
          }
        }
      })
      .catch(() => setPackages([]))
      .finally(() => setPackagesLoading(false));
  }, []);

  const selectedPackage = packages.find((pkg) => pkg.id === selectedPackageId) ?? null;
  const recommendedIndex = packages.length > 1 ? Math.floor((packages.length - 1) / 2) : -1;
  // Packages come back cheapest-first (see GET /public/packages) — the free
  // 30-day trial is an entry-level offer, so only the cheapest plan gets it.
  // Any other plan is approved and activated immediately at signup instead
  // (no payment collection exists yet to gate it behind).
  const trialEligibleId = packages[0]?.id ?? null;
  const isSelectedTrialEligible = selectedPackageId !== null && selectedPackageId === trialEligibleId;

  // The code only counts on the plan it is for (any plan if it isn't tied to one).
  const offerFits = offer !== null && (offer.packageId === null || offer.packageId === selectedPackageId);
  const offerPlanName = offer?.packageId ? offer.prices[0]?.packageName ?? null : null;
  function discountedPrice(pkg: PackageDTO): number | null {
    return offer?.prices.find((entry) => entry.packageId === pkg.id)?.price ?? null;
  }
  const offerBox = (
    <OfferCodeBox
      applied={
        offer
          ? {
              title: `${offer.name} · ${offerHeadline(offer)}`,
              detail: offerFits
                ? [offerDuration(offer.durationMonths), offerPlanName ? `${offerPlanName} planında` : null].filter(Boolean).join(" · ")
                : `Bu kod yalnızca ${offerPlanName} planında geçerli — o planı seçtiğinizde uygulanır.`,
            }
          : null
      }
      onApply={applyOffer}
      onRemove={() => setOffer(null)}
      initialCode={linkCode}
    />
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const data = await apiClient.post<RegisterResponse>("/auth/register", {
        agencyName,
        firstName,
        lastName,
        email,
        password,
        packageId: selectedPackageId,
        offerCode: offer && offerFits ? offer.code : undefined,
        acceptedTerms,
      });
      storeAuthToken(data.token);
      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Kayıt oluşturulamadı. Lütfen tekrar deneyin."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (step === "plan") {
    return (
      <AuthLayout
        title="Planınızı seçin"
        subtitle={`${packages[0]?.name ?? "En uygun"} planı ${TRIAL_DAYS} gün ücretsiz — diğer planlar kayıt sonrası hemen aktif olur, kredi kartı gerekmez.`}
        maxWidthClassName="max-w-3xl"
        footer={
          <>
            Zaten hesabınız var mı?{" "}
            <Link href="/login" className="font-medium text-brand hover:underline">
              Giriş Yap
            </Link>
          </>
        }
      >
        {packagesLoading ? (
          <p className="text-sm text-muted">Paketler yükleniyor...</p>
        ) : packages.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              Paketler şu anda yüklenemedi, varsayılan planla devam edebilirsiniz.
            </p>
            <Button className="w-full" onClick={() => setStep("details")}>
              Devam Et
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {packages.map((pkg, index) => {
                const isSelected = pkg.id === selectedPackageId;
                const isRecommended = index === recommendedIndex;
                const isTrialEligible = pkg.id === trialEligibleId;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPackageId(pkg.id)}
                    className={cn(
                      "flex flex-col rounded-xl border p-5 text-left transition-all duration-200",
                      isSelected
                        ? "border-brand bg-brand/5 shadow-lifted"
                        : "border-border bg-white hover:border-brand/40 hover:shadow-card"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold uppercase tracking-wide text-muted">{pkg.name}</p>
                      {isSelected ? (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {isTrialEligible ? (
                        <span className="inline-flex w-fit items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          {TRIAL_DAYS} gün ücretsiz
                        </span>
                      ) : null}
                      {isRecommended ? (
                        <span className="inline-flex w-fit items-center rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">
                          Önerilen
                        </span>
                      ) : null}
                    </div>

                    {discountedPrice(pkg) !== null ? (
                      <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
                        <span className="text-xl font-semibold text-emerald-700">
                          {discountedPrice(pkg) === 0 ? "Ücretsiz" : formatCurrency(discountedPrice(pkg) ?? 0, pkg.currency)}
                          {discountedPrice(pkg) !== 0 ? <span className="text-xs font-normal text-muted"> /ay</span> : null}
                        </span>
                        <span className="text-sm text-muted line-through">{formatCurrency(pkg.monthlyPrice, pkg.currency)}</span>
                      </p>
                    ) : (
                      <p className="mt-3 text-xl font-semibold text-dark">
                        {pkg.monthlyPrice <= 0 ? "Ücretsiz" : formatCurrency(pkg.monthlyPrice, pkg.currency)}
                        {pkg.monthlyPrice > 0 ? <span className="text-xs font-normal text-muted"> /ay</span> : null}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-muted">
                      {isTrialEligible ? `İlk ${TRIAL_DAYS} gün ücretsiz, sonra bu fiyattan devam eder` : "Kayıt sonrası hemen aktif olur"}
                    </p>

                    {pkg.description ? <p className="mt-3 text-xs leading-relaxed text-muted">{pkg.description}</p> : null}

                    <ul className="mt-3 space-y-1.5 border-t border-border pt-3">
                      {featureList(pkg).map((feature) => (
                        <li key={feature} className="flex items-start gap-1.5 text-xs text-dark">
                          <Check className="mt-0.5 h-3 w-3 shrink-0 text-brand" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>

            {offerBox}

            <Button className="w-full" disabled={!selectedPackageId} onClick={() => setStep("details")}>
              Devam Et
            </Button>
          </div>
        )}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Hesabınızı oluşturun"
      subtitle={
        selectedPackage
          ? isSelectedTrialEligible
            ? `${selectedPackage.name} planıyla ${TRIAL_DAYS} gün ücretsiz deneme başlıyor.`
            : `${selectedPackage.name} planı kayıt olduğunuzda hemen aktif olur.`
          : "Acenteniz için Turventa hesabı oluşturun."
      }
      footer={
        <>
          Zaten hesabınız var mı?{" "}
          <Link href="/login" className="font-medium text-brand hover:underline">
            Giriş Yap
          </Link>
        </>
      }
    >
      <button
        type="button"
        onClick={() => setStep("plan")}
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-dark"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Planı değiştir
      </button>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="agencyName" className="mb-1.5 block text-sm font-medium text-dark">
            Acente Adı
          </label>
          <Input
            id="agencyName"
            required
            value={agencyName}
            onChange={(event) => setAgencyName(event.target.value)}
            placeholder="Örnek Seyahat Acentesi"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="firstName" className="mb-1.5 block text-sm font-medium text-dark">
              Ad
            </label>
            <Input
              id="firstName"
              required
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="lastName" className="mb-1.5 block text-sm font-medium text-dark">
              Soyad
            </label>
            <Input
              id="lastName"
              required
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-dark">
            E-posta
          </label>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="ornek@acenta.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-dark">
            Şifre
          </label>
          <Input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="En az 8 karakter"
          />
        </div>

        {offerBox}

        <label className="flex items-start gap-2.5 text-sm text-muted">
          <input
            type="checkbox"
            required
            checked={acceptedTerms}
            onChange={(event) => setAcceptedTerms(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-[#4F6BFF]"
          />
          <span>
            <Link href="/kullanim-sartlari" target="_blank" className="font-medium text-brand hover:underline">
              Kullanım Şartları
            </Link>
            ,{" "}
            <Link href="/gizlilik" target="_blank" className="font-medium text-brand hover:underline">
              Gizlilik Politikası
            </Link>{" "}
            ve{" "}
            <Link href="/veri-isleme-sozlesmesi" target="_blank" className="font-medium text-brand hover:underline">
              Veri İşleme Sözleşmesi
            </Link>
            &apos;ni okudum, kabul ediyorum.
          </span>
        </label>
        <p className="text-xs text-muted">
          Kişisel verilerinizin işlenmesi hakkında bilgi için{" "}
          <Link href="/kvkk" target="_blank" className="font-medium text-brand hover:underline">
            KVKK Aydınlatma Metni
          </Link>
          &apos;ne bakabilirsiniz.
        </p>

        {error ? <p className="text-sm text-rose-600">{error}</p> : null}

        <Button type="submit" className="w-full" disabled={isSubmitting || !acceptedTerms}>
          {isSubmitting
            ? "Hesap oluşturuluyor..."
            : isSelectedTrialEligible
              ? "Ücretsiz Başla"
              : "Hesabı Oluştur"}
        </Button>
      </form>
    </AuthLayout>
  );
}
