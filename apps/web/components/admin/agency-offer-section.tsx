"use client";

import { useState } from "react";
import { BadgePercent } from "lucide-react";
import type { OfferDiscountType, PackageDTO, SubscriptionDTO } from "@turventa/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { apiClient } from "@/lib/api-client";
import { offerHeadline } from "@/lib/offers";
import { formatCurrency, formatDate } from "@/lib/utils";

interface AgencyOfferSectionProps {
  agencyId: string;
  token: string;
  subscription: SubscriptionDTO;
  packages: PackageDTO[];
  busy: boolean;
  /** The page's shared "run, refresh, show a notice" wrapper. */
  act: (run: () => Promise<unknown>, success: string, failure: string) => Promise<void>;
}

/** "Bu müşteriye özel fiyat": a price for one agency, no code to hand out. */
export function AgencyOfferSection({ agencyId, token, subscription, packages, busy, act }: AgencyOfferSectionProps) {
  const offer = subscription.offer;
  const [name, setName] = useState("");
  const [type, setType] = useState<OfferDiscountType>("fixed_price");
  const [value, setValue] = useState("");
  const [packageId, setPackageId] = useState("");
  const [months, setMonths] = useState("");

  const amount = Number(value);
  const valid = value !== "" && Number.isFinite(amount) && (type === "percent" ? amount >= 1 && amount <= 100 : amount >= 0);
  const list = subscription.package?.monthlyPrice ?? null;

  return (
    <div className="border-t border-border pt-5">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-dark">
        <BadgePercent className="h-4 w-4 text-brand" />
        Özel fiyat
      </p>
      <p className="text-xs text-muted">
        Bu acenteye özel, kod gerektirmeyen bir fiyat tanımlayın. Plan sayfasında ve &quot;sonraki ödeme tutarı&quot;nda bu fiyatı görür;
        siz de bu tutarı tahsil edersiniz.
      </p>

      {offer ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
          <div className="min-w-0 text-sm">
            <p className="font-semibold text-emerald-900">
              {offer.name} · {offerHeadline(offer)}
            </p>
            <p className="mt-0.5 text-xs text-emerald-800/80">
              {offer.packageId ? `${packages.find((pkg) => pkg.id === offer.packageId)?.name ?? "Belirli plan"} planında` : "Tüm planlarda"}
              {" · "}
              {offer.endsAt ? `${formatDate(offer.endsAt)} tarihine kadar` : "süresiz"}
              {subscription.effectiveMonthlyPrice !== null && list !== null && subscription.effectiveMonthlyPrice !== list
                ? ` · şu an ${formatCurrency(subscription.effectiveMonthlyPrice)} / ay (liste ${formatCurrency(list)})`
                : ""}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() =>
              window.confirm("Bu acentenin özel fiyatı kaldırılsın mı? Liste fiyatına döner.") &&
              act(() => apiClient.delete(`/admin/agencies/${agencyId}/offer`, token), "Özel fiyat kaldırıldı.", "Özel fiyat kaldırılamadı.")
            }
          >
            Kaldır
          </Button>
        </div>
      ) : null}

      <div className="mt-3 grid max-w-2xl gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-muted">Ad (acente görür)</label>
          <Input value={name} disabled={busy} onChange={(event) => setName(event.target.value)} placeholder="Özel fiyat" maxLength={120} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">Tür</label>
          <Select value={type} disabled={busy} onChange={(event) => setType(event.target.value as OfferDiscountType)}>
            <option value="fixed_price">Sabit aylık fiyat (₺)</option>
            <option value="percent">Yüzde indirim (%)</option>
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">{type === "percent" ? "İndirim oranı (%)" : "Aylık fiyat (₺)"}</label>
          <Input
            type="number"
            min={type === "percent" ? 1 : 0}
            max={type === "percent" ? 100 : undefined}
            value={value}
            disabled={busy}
            onChange={(event) => setValue(event.target.value)}
            placeholder={type === "percent" ? "25" : "999"}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">Geçerli plan</label>
          <Select value={packageId} disabled={busy} onChange={(event) => setPackageId(event.target.value)}>
            <option value="">Tüm planlar</option>
            {packages
              .filter((pkg) => pkg.isActive)
              .map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.name}
                </option>
              ))}
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted">Kaç ay (boş = süresiz)</label>
          <Input type="number" min={1} value={months} disabled={busy} onChange={(event) => setMonths(event.target.value)} placeholder="Süresiz" />
        </div>
        <div className="sm:col-span-2">
          <Button
            variant="outline"
            disabled={busy || !valid}
            onClick={() =>
              act(
                () =>
                  apiClient.post(
                    `/admin/agencies/${agencyId}/offer`,
                    {
                      name: name.trim() || undefined,
                      discountType: type,
                      discountValue: amount,
                      packageId: packageId || null,
                      durationMonths: months ? Number(months) : null,
                    },
                    token
                  ),
                offer ? "Özel fiyat güncellendi." : "Özel fiyat tanımlandı.",
                "Özel fiyat kaydedilemedi."
              ).then(() => setValue(""))
            }
          >
            {offer ? "Özel fiyatı değiştir" : "Özel fiyat tanımla"}
          </Button>
        </div>
      </div>
    </div>
  );
}
