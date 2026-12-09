"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BadgePercent, Check, Copy, Link2, Plus } from "lucide-react";
import type { OfferDiscountType, PackageDTO, PlanOfferDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAdminAuthContext } from "@/lib/admin-auth-context";
import { offerDuration, offerHeadline } from "@/lib/offers";
import { formatDate } from "@/lib/utils";

function offerState(offer: PlanOfferDTO): { label: string; variant: "success" | "neutral" | "warning" } {
  if (!offer.isActive) return { label: "Kapalı", variant: "neutral" };
  if (offer.expiresAt && new Date(offer.expiresAt).getTime() <= Date.now()) return { label: "Süresi doldu", variant: "warning" };
  if (offer.maxRedemptions !== null && offer.redeemedCount >= offer.maxRedemptions) return { label: "Hakkı doldu", variant: "warning" };
  return { label: "Aktif", variant: "success" };
}

function CopyButton({ text, label, icon }: { text: string; label: string; icon: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={() => {
        navigator.clipboard
          ?.writeText(text)
          .then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          })
          .catch(() => undefined);
      }}
      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-dark"
    >
      {copied ? <Check className="h-4 w-4 text-emerald-600" /> : icon}
    </button>
  );
}

export default function AdminOffersPage() {
  const { token } = useAdminAuthContext();
  const [offers, setOffers] = useState<PlanOfferDTO[]>([]);
  const [packages, setPackages] = useState<PackageDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<OfferDiscountType>("percent");
  const [value, setValue] = useState("");
  const [packageId, setPackageId] = useState("");
  const [months, setMonths] = useState("");
  const [maxRedemptions, setMaxRedemptions] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [list, pkgs] = await Promise.all([apiClient.get<PlanOfferDTO[]>("/admin/offers", token), apiClient.get<PackageDTO[]>("/admin/packages", token)]);
      setOffers(list);
      setPackages(pkgs);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Teklifler yüklenemedi.");
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  function resetForm() {
    setCode("");
    setName("");
    setType("percent");
    setValue("");
    setPackageId("");
    setMonths("");
    setMaxRedemptions("");
    setExpiresAt("");
    setFormError(null);
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setSaving(true);
    setFormError(null);
    try {
      await apiClient.post(
        "/admin/offers",
        {
          code,
          name,
          discountType: type,
          discountValue: Number(value),
          packageId: packageId || null,
          durationMonths: months ? Number(months) : null,
          maxRedemptions: maxRedemptions ? Number(maxRedemptions) : null,
          // The chosen day counts through its last second.
          expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59`).toISOString() : null,
        },
        token
      );
      setOpen(false);
      resetForm();
      await load();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : "Teklif oluşturulamadı.");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(offer: PlanOfferDTO) {
    if (!token) return;
    setBusyId(offer.id);
    try {
      await apiClient.patch(`/admin/offers/${offer.id}`, { isActive: !offer.isActive }, token);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Teklif güncellenemedi.");
    } finally {
      setBusyId(null);
    }
  }

  const codeOffers = offers.filter((offer) => offer.code);
  const privateOffers = offers.filter((offer) => !offer.code && offer.acentaId);
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teklifler"
        subtitle="İndirim kodları ve acentelere özel fiyatlar. Kodu müşteriye verin; kayıt olurken veya plan sayfasında girince fiyatı düşer."
        actions={
          <Button
            onClick={() => {
              resetForm();
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Yeni teklif kodu
          </Button>
        }
      />

      {error ? <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Teklif kodları</h2>
            {codeOffers.length === 0 ? (
              <EmptyState
                icon={<BadgePercent className="h-5 w-5" />}
                title="Henüz teklif kodu yok"
                description="Örneğin ANADOLU25 gibi bir kod oluşturup bir müşterinize verin. Yalnızca tek bir acenteye özel fiyat için ise acente sayfasındaki “Özel fiyat” bölümünü kullanın."
              />
            ) : (
              <div className="space-y-3">
                {codeOffers.map((offer) => {
                  const state = offerState(offer);
                  return (
                    <Card key={offer.id}>
                      <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-surface px-2 py-1 font-mono text-sm font-bold tracking-wide text-dark">{offer.code}</span>
                            <Badge variant={state.variant}>{state.label}</Badge>
                          </div>
                          <p className="mt-1.5 text-sm font-medium text-dark">
                            {offer.name} · {offerHeadline(offer)}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">
                            {offer.packageName ? `${offer.packageName} planında` : "Tüm planlarda"} · {offerDuration(offer.durationMonths)} ·{" "}
                            {offer.redeemedCount}
                            {offer.maxRedemptions !== null ? ` / ${offer.maxRedemptions}` : ""} kullanım
                            {offer.expiresAt ? ` · ${formatDate(offer.expiresAt)} tarihine kadar` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <CopyButton text={offer.code ?? ""} label="Kodu kopyala" icon={<Copy className="h-4 w-4" />} />
                          <CopyButton
                            text={`${origin}/register?teklif=${encodeURIComponent(offer.code ?? "")}`}
                            label="Kayıt bağlantısını kopyala"
                            icon={<Link2 className="h-4 w-4" />}
                          />
                          <Button variant="outline" size="sm" disabled={busyId === offer.id} onClick={() => toggle(offer)}>
                            {offer.isActive ? "Kapat" : "Aç"}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {privateOffers.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Acentelere özel fiyatlar</h2>
              <Card>
                <CardContent className="divide-y divide-border p-0">
                  {privateOffers.map((offer) => (
                    <div key={offer.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                      <div className="min-w-0">
                        <Link href={`/admin/acenteler/${offer.acentaId}`} className="font-semibold text-dark hover:text-brand hover:underline">
                          {offer.agencyName ?? "Acente"}
                        </Link>
                        <p className="text-xs text-muted">
                          {offer.name} · {offerHeadline(offer)} · {offer.packageName ?? "tüm planlar"} · {offerDuration(offer.durationMonths)}
                        </p>
                      </div>
                      <span className="text-xs text-muted">{formatDate(offer.createdAt)}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <p className="text-xs text-muted">Özel fiyatı değiştirmek veya kaldırmak için acentenin sayfasını açın.</p>
            </section>
          ) : null}
        </>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Yeni teklif kodu" description="Kod büyük harfe çevrilir; boşluk ve Türkçe karakter farkı gözetilmez.">
        <form onSubmit={create} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Kod</label>
            <Input required value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="ANADOLU25" maxLength={40} className="font-mono" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Ad (müşteri görür)</label>
            <Input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Anadolu Turizm indirimi" maxLength={120} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Tür</label>
            <Select value={type} onChange={(event) => setType(event.target.value as OfferDiscountType)}>
              <option value="percent">Yüzde indirim (%)</option>
              <option value="fixed_price">Sabit aylık fiyat (₺)</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">{type === "percent" ? "İndirim oranı (%)" : "Aylık fiyat (₺)"}</label>
            <Input
              required
              type="number"
              min={type === "percent" ? 1 : 0}
              max={type === "percent" ? 100 : undefined}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder={type === "percent" ? "25" : "999"}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Geçerli plan</label>
            <Select value={packageId} onChange={(event) => setPackageId(event.target.value)}>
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
            <label className="mb-1 block text-xs font-medium text-muted">Kaç ay sürsün (boş = süresiz)</label>
            <Input type="number" min={1} value={months} onChange={(event) => setMonths(event.target.value)} placeholder="Süresiz" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Kullanım limiti (boş = sınırsız)</label>
            <Input type="number" min={1} value={maxRedemptions} onChange={(event) => setMaxRedemptions(event.target.value)} placeholder="Sınırsız" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Son kullanma günü (boş = yok)</label>
            <Input type="date" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} />
          </div>
          {formError ? <p className="text-sm text-rose-600 sm:col-span-2">{formError}</p> : null}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Oluşturuluyor..." : "Oluştur"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
