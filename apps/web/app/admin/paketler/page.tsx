"use client";

import { useEffect, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import type { PackageDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAdminAuthContext } from "@/lib/admin-auth-context";
import { cn, formatCurrency, formatStorageMb } from "@/lib/utils";

interface FormState {
  id: string | null;
  name: string;
  description: string;
  monthlyPrice: string;
  yearlyPrice: string;
  maxTours: string;
  maxUsers: string;
  maxCampaigns: string;
  maxBlogPosts: string;
  maxStorageMb: string;
  premiumDesigns: boolean;
  advancedReports: boolean;
  blog: boolean;
  calendar: boolean;
  reviewReplies: boolean;
  removeBranding: boolean;
  reporting: boolean;
  customDomainEnabled: boolean;
  isActive: boolean;
}

const EMPTY_FORM: FormState = {
  id: null,
  name: "",
  description: "",
  monthlyPrice: "",
  yearlyPrice: "",
  maxTours: "",
  maxUsers: "",
  maxCampaigns: "",
  maxBlogPosts: "",
  maxStorageMb: "500",
  premiumDesigns: true,
  advancedReports: true,
  blog: true,
  calendar: true,
  reviewReplies: true,
  removeBranding: false,
  reporting: true,
  customDomainEnabled: false,
  isActive: true,
};

function toForm(pkg: PackageDTO): FormState {
  const limit = (value: number | null) => (value === null ? "" : String(value));
  return {
    id: pkg.id,
    name: pkg.name,
    description: pkg.description ?? "",
    monthlyPrice: String(pkg.monthlyPrice),
    yearlyPrice: String(pkg.yearlyPrice),
    maxTours: limit(pkg.maxTours),
    maxUsers: limit(pkg.maxUsers),
    maxCampaigns: limit(pkg.maxCampaigns),
    maxBlogPosts: limit(pkg.maxBlogPosts),
    maxStorageMb: limit(pkg.maxStorageMb),
    premiumDesigns: pkg.features.premiumDesigns !== false,
    advancedReports: pkg.features.advancedReports !== false,
    blog: pkg.features.blog !== false,
    calendar: pkg.features.calendar !== false,
    reviewReplies: pkg.features.reviewReplies !== false,
    removeBranding: pkg.features.removeBranding === true,
    reporting: pkg.features.reporting !== false,
    customDomainEnabled: pkg.customDomainEnabled,
    isActive: pkg.isActive,
  };
}

const optionalNumber = (value: string) => (value.trim() === "" ? null : Number(value));

/** Rows of the comparison table: every property a plan can differ in. */
const ROWS: Array<{ label: string; render: (pkg: PackageDTO) => React.ReactNode }> = [
  { label: "Tur", render: (pkg) => limitCell(pkg.maxTours) },
  { label: "Kullanıcı", render: (pkg) => limitCell(pkg.maxUsers) },
  { label: "Kampanya", render: (pkg) => limitCell(pkg.maxCampaigns) },
  { label: "Blog yazısı", render: (pkg) => limitCell(pkg.maxBlogPosts) },
  { label: "Depolama alanı", render: (pkg) => (pkg.maxStorageMb === null ? limitCell(null) : <span className="font-semibold text-dark">{formatStorageMb(pkg.maxStorageMb)}</span>) },
  { label: "Premium ve Adventure tasarımlar", render: (pkg) => flagCell(pkg.features.premiumDesigns !== false) },
  { label: "Gelişmiş raporlar", render: (pkg) => flagCell(pkg.features.advancedReports !== false) },
  { label: "Blog yönetimi", render: (pkg) => flagCell(pkg.features.blog !== false) },
  { label: "Tur takvimi", render: (pkg) => flagCell(pkg.features.calendar !== false) },
  { label: "Yorumlara yanıt verme", render: (pkg) => flagCell(pkg.features.reviewReplies !== false) },
  { label: "Turventa imzasını kaldırma", render: (pkg) => flagCell(pkg.features.removeBranding === true) },
  { label: "CSV dışa aktarma", render: (pkg) => flagCell(pkg.features.reporting !== false) },
  { label: "Özel alan adı", render: (pkg) => flagCell(pkg.customDomainEnabled) },
];

function limitCell(value: number | null) {
  return value === null ? <span className="font-medium text-emerald-600">Sınırsız</span> : <span className="font-semibold text-dark">{value}</span>;
}

function flagCell(on: boolean) {
  return on ? <Check className="mx-auto h-4 w-4 text-emerald-500" /> : <Minus className="mx-auto h-4 w-4 text-muted/50" />;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-dark">
        {label} {hint ? <span className="font-normal text-muted">{hint}</span> : null}
      </label>
      {children}
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-dark">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 rounded border-border" />
      {label}
    </label>
  );
}

export default function AdminPackagesPage() {
  const { token } = useAdminAuthContext();
  const [packages, setPackages] = useState<PackageDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function load() {
    if (!token) return;
    apiClient
      .get<PackageDTO[]>("/admin/packages", token)
      .then(setPackages)
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Paketler yüklenemedi."))
      .finally(() => setIsLoading(false));
  }

  useEffect(load, [token]);

  function openModal(next: FormState) {
    setForm(next);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setFormError(null);
    setIsSaving(true);

    const payload = {
      name: form.name,
      description: form.description || null,
      monthlyPrice: Number(form.monthlyPrice),
      yearlyPrice: Number(form.yearlyPrice),
      currency: "TRY",
      maxTours: optionalNumber(form.maxTours),
      maxUsers: optionalNumber(form.maxUsers),
      maxCampaigns: optionalNumber(form.maxCampaigns),
      maxBlogPosts: optionalNumber(form.maxBlogPosts),
      maxStorageMb: optionalNumber(form.maxStorageMb),
      customDomainEnabled: form.customDomainEnabled,
      features: {
        reporting: form.reporting,
        premiumDesigns: form.premiumDesigns,
        advancedReports: form.advancedReports,
        blog: form.blog,
        calendar: form.calendar,
        reviewReplies: form.reviewReplies,
        removeBranding: form.removeBranding,
      },
      isActive: form.isActive,
    };

    try {
      if (form.id) await apiClient.patch(`/admin/packages/${form.id}`, payload, token);
      else await apiClient.post("/admin/packages", payload, token);
      setModalOpen(false);
      load();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : "Paket kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Paketler"
        subtitle="Planları yan yana karşılaştırın; bir paketin altındaki Düzenle ile değiştirin."
        actions={
          <Button onClick={() => openModal(EMPTY_FORM)}>
            <Plus className="h-4 w-4" />
            Yeni paket
          </Button>
        }
      />

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-white shadow-card">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="w-56 p-4 text-left text-xs font-semibold uppercase tracking-wide text-muted">Özellik</th>
                {packages.map((pkg) => (
                  <th key={pkg.id} className={cn("p-4 text-center align-top", !pkg.isActive && "opacity-60")}>
                    <p className="text-base font-bold text-dark">{pkg.name}</p>
                    <p className="mt-0.5 text-lg font-extrabold text-dark">
                      {formatCurrency(pkg.monthlyPrice, pkg.currency)}
                      <span className="text-xs font-normal text-muted"> /ay</span>
                    </p>
                    <p className="text-xs font-normal text-muted">Yıllık {formatCurrency(pkg.yearlyPrice, pkg.currency)}</p>
                    {!pkg.isActive ? <Badge variant="neutral" className="mt-1">Pasif</Badge> : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.label} className="border-b border-border/60 last:border-0">
                  <td className="p-4 text-dark">{row.label}</td>
                  {packages.map((pkg) => (
                    <td key={pkg.id} className="p-4 text-center">
                      {row.render(pkg)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="bg-surface/60">
                <td className="p-4" />
                {packages.map((pkg) => (
                  <td key={pkg.id} className="p-3 text-center">
                    <Button variant="outline" size="sm" onClick={() => openModal(toForm(pkg))}>
                      Düzenle
                    </Button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={form.id ? "Paketi düzenle" : "Yeni paket"} className="max-h-[90vh] max-w-xl overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Temel</h3>
            <Field label="Paket adı">
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label="Açıklama">
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Aylık fiyat (₺)">
                <Input type="number" min={0} step="0.01" value={form.monthlyPrice} onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })} required />
              </Field>
              <Field label="Yıllık fiyat (₺)">
                <Input type="number" min={0} step="0.01" value={form.yearlyPrice} onChange={(e) => setForm({ ...form, yearlyPrice: e.target.value })} required />
              </Field>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Limitler <span className="font-normal normal-case">(boş bırakırsanız sınırsız)</span></h3>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Tur">
                <Input type="number" min={0} value={form.maxTours} onChange={(e) => setForm({ ...form, maxTours: e.target.value })} />
              </Field>
              <Field label="Kullanıcı">
                <Input type="number" min={0} value={form.maxUsers} onChange={(e) => setForm({ ...form, maxUsers: e.target.value })} />
              </Field>
              <Field label="Kampanya">
                <Input type="number" min={0} value={form.maxCampaigns} onChange={(e) => setForm({ ...form, maxCampaigns: e.target.value })} />
              </Field>
              <Field label="Blog yazısı">
                <Input type="number" min={0} value={form.maxBlogPosts} onChange={(e) => setForm({ ...form, maxBlogPosts: e.target.value })} />
              </Field>
              <Field label="Depolama (MB)">
                <Input type="number" min={0} value={form.maxStorageMb} onChange={(e) => setForm({ ...form, maxStorageMb: e.target.value })} placeholder="Boş = sınırsız" />
              </Field>
            </div>
          </section>

          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Özellikler</h3>
            <Toggle label="Premium ve Adventure tasarım yönleri" checked={form.premiumDesigns} onChange={(value) => setForm({ ...form, premiumDesigns: value })} />
            <Toggle label="Gelişmiş raporlar (huni, kaynaklar, kampanya)" checked={form.advancedReports} onChange={(value) => setForm({ ...form, advancedReports: value })} />
            <Toggle label="Blog yönetimi" checked={form.blog} onChange={(value) => setForm({ ...form, blog: value })} />
            <Toggle label="Tur takvimi" checked={form.calendar} onChange={(value) => setForm({ ...form, calendar: value })} />
            <Toggle label="Müşteri yorumlarına yanıt verme" checked={form.reviewReplies} onChange={(value) => setForm({ ...form, reviewReplies: value })} />
            <Toggle label="Sitede Turventa imzasını kaldırma" checked={form.removeBranding} onChange={(value) => setForm({ ...form, removeBranding: value })} />
            <Toggle label="Raporları CSV olarak indirme" checked={form.reporting} onChange={(value) => setForm({ ...form, reporting: value })} />
            <Toggle label="Özel alan adı" checked={form.customDomainEnabled} onChange={(value) => setForm({ ...form, customDomainEnabled: value })} />
          </section>

          <section>
            <Toggle label="Paket aktif (yeni kayıtlarda ve plan seçiminde görünür)" checked={form.isActive} onChange={(value) => setForm({ ...form, isActive: value })} />
          </section>

          {formError ? <p className="text-sm text-rose-600">{formError}</p> : null}

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)} disabled={isSaving}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
