"use client";

import { useState } from "react";
import type { AgencyDTO, OnboardingStatusDTO } from "@turventa/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";

interface StepBusinessInfoProps {
  agency: AgencyDTO;
  onSaved: (onboarding: OnboardingStatusDTO, agencyPatch: Partial<AgencyDTO>) => void;
}

export function StepBusinessInfo({ agency, onSaved }: StepBusinessInfoProps) {
  const { token } = useAuthContext();
  const [name, setName] = useState(agency.name ?? "");
  const [description, setDescription] = useState(agency.description ?? "");
  const [phone, setPhone] = useState(agency.phone ?? "");
  const [email, setEmail] = useState(agency.email ?? "");
  const [city, setCity] = useState(agency.city ?? "");
  const [address, setAddress] = useState(agency.address ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setError(null);
    setIsSaving(true);

    try {
      const onboarding = await apiClient.patch<OnboardingStatusDTO>(
        "/onboarding/business-info",
        { name, description, phone, email, city, address: address || undefined },
        token
      );
      onSaved(onboarding, { name, description, phone, email, city, address: address || null });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Bilgiler kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-dark">Acentenizi tanıyalım</h2>
        <p className="mt-1 text-sm text-muted">
          Bu bilgiler web sitenizde ve iletişim bölümünde müşterilerinize gösterilecek.
        </p>
      </div>

      <div>
        <label htmlFor="agency-name" className="mb-1.5 block text-sm font-medium text-dark">
          Acente Adı
        </label>
        <Input id="agency-name" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>

      <div>
        <label htmlFor="agency-description" className="mb-1.5 block text-sm font-medium text-dark">
          Kısa Açıklama
        </label>
        <Textarea
          id="agency-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="Acentenizi bir-iki cümleyle anlatın"
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="agency-phone" className="mb-1.5 block text-sm font-medium text-dark">
            Telefon
          </label>
          <Input
            id="agency-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0532 000 00 00"
            required
          />
        </div>
        <div>
          <label htmlFor="agency-email" className="mb-1.5 block text-sm font-medium text-dark">
            E-posta
          </label>
          <Input
            id="agency-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="info@acenteniz.com"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="agency-city" className="mb-1.5 block text-sm font-medium text-dark">
            Şehir
          </label>
          <Input id="agency-city" value={city} onChange={(e) => setCity(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="agency-address" className="mb-1.5 block text-sm font-medium text-dark">
            Adres <span className="font-normal text-muted">(opsiyonel)</span>
          </label>
          <Input id="agency-address" value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Kaydediliyor..." : "Devam Et"}
        </Button>
      </div>
    </form>
  );
}
