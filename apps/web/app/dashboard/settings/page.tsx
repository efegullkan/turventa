"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { storeAuthToken } from "@/lib/auth";
import type { AgencyDTO, UserDTO } from "@turventa/shared";

type FormMessage = { type: "success" | "error"; text: string } | null;

export default function SettingsPage() {
  const { token, user, agency, setUser, setAgency, can } = useAuthContext();
  const canEditAgency = can("settings.manage");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [agencyName, setAgencyName] = useState("");

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");

  const [isSavingAgency, setIsSavingAgency] = useState(false);
  const [agencyMessage, setAgencyMessage] = useState<FormMessage>(null);

  const [isSavingBrand, setIsSavingBrand] = useState(false);
  const [brandMessage, setBrandMessage] = useState<FormMessage>(null);

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<FormMessage>(null);

  useEffect(() => {
    if (!agency) return;
    setAgencyName(agency.name);
    setDescription(agency.description ?? "");
    setPhone(agency.phone ?? "");
    setEmail(agency.email ?? "");
    setAddress(agency.address ?? "");
    setInstagramUrl(agency.instagramUrl ?? "");
    setFacebookUrl(agency.facebookUrl ?? "");
    setWebsiteUrl(agency.websiteUrl ?? "");
  }, [agency]);

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName);
      setLastName(user.lastName);
    }
  }, [user]);

  async function saveAgency(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setIsSavingAgency(true);
    setAgencyMessage(null);

    try {
      const data = await apiClient.patch<{ agency: AgencyDTO }>("/agencies/me", { name: agencyName }, token);
      setAgency(data.agency);
      setAgencyMessage({ type: "success", text: "Acente bilgileri güncellendi." });
    } catch (err) {
      setAgencyMessage({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Güncellenemedi, lütfen tekrar deneyin.",
      });
    } finally {
      setIsSavingAgency(false);
    }
  }

  async function saveBrand(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setIsSavingBrand(true);
    setBrandMessage(null);

    try {
      const data = await apiClient.patch<{ agency: AgencyDTO }>(
        "/agencies/me",
        { description, phone, email, address, instagramUrl, facebookUrl, websiteUrl },
        token
      );
      setAgency(data.agency);
      setBrandMessage({ type: "success", text: "Web sitenizdeki Hakkımızda ve İletişim bilgileri güncellendi." });
    } catch (err) {
      setBrandMessage({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Güncellenemedi, lütfen tekrar deneyin.",
      });
    } finally {
      setIsSavingBrand(false);
    }
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setIsSavingProfile(true);
    setProfileMessage(null);

    try {
      const data = await apiClient.patch<{ user: UserDTO }>("/auth/me", { firstName, lastName }, token);
      setUser(data.user);
      setProfileMessage({ type: "success", text: "Hesap bilgileri güncellendi." });
    } catch (err) {
      setProfileMessage({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Güncellenemedi, lütfen tekrar deneyin.",
      });
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function savePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setIsSavingPassword(true);
    setPasswordMessage(null);

    try {
      const result = await apiClient.post<{ token: string }>("/auth/me/password", { currentPassword, newPassword }, token);
      // Every other device was signed out; keep this one signed in.
      storeAuthToken(result.token);
      setCurrentPassword("");
      setNewPassword("");
      setPasswordMessage({ type: "success", text: "Şifreniz güncellendi." });
    } catch (err) {
      setPasswordMessage({
        type: "error",
        text: err instanceof ApiClientError ? err.message : "Şifre güncellenemedi, lütfen tekrar deneyin.",
      });
    } finally {
      setIsSavingPassword(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ayarlar"
        subtitle={canEditAgency ? "Acente ve hesap bilgilerinizi yönetin." : "Hesap bilgilerinizi ve şifrenizi yönetin."}
      />

      {canEditAgency ? (
        <>
      <Card>
        <CardHeader>
          <CardTitle>Acente Bilgileri</CardTitle>
          <p className="text-xs text-muted">
            Logo ve renklerinizi düzenlemek için{" "}
            <Link href="/dashboard/website/design" className="font-medium text-brand hover:underline">
              Web Siten &rarr; Tasarım
            </Link>{" "}
            sayfasını kullanın.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveAgency} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="agencyName" className="mb-1.5 block text-sm font-medium text-dark">
                  Acente Adı
                </label>
                <Input
                  id="agencyName"
                  value={agencyName}
                  onChange={(event) => setAgencyName(event.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="agencySlug" className="mb-1.5 block text-sm font-medium text-dark">
                  Acente Adresi (URL)
                </label>
                <Input id="agencySlug" value={agency ? `turventa.com/agency/${agency.slug}` : ""} disabled />
              </div>
            </div>

            {agencyMessage ? (
              <p className={`text-sm ${agencyMessage.type === "success" ? "text-emerald-600" : "text-rose-600"}`}>
                {agencyMessage.text}
              </p>
            ) : null}
            <div className="flex justify-end">
              <Button type="submit" variant="outline" disabled={isSavingAgency}>
                {isSavingAgency ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Hakkımızda &amp; İletişim</CardTitle>
          <p className="text-xs text-muted">
            Bu bilgiler web sitenizdeki{" "}
            <code className="rounded bg-surface px-1 py-0.5 text-dark">Hakkımızda</code> ve{" "}
            <code className="rounded bg-surface px-1 py-0.5 text-dark">İletişim</code> sayfalarında doğrudan
            müşterilerinize gösterilir.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveBrand} className="space-y-4">
            <div>
              <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-dark">
                Acente Hakkında
              </label>
              <Textarea
                id="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Acentenizi müşterilerinize kısaca tanıtın."
                rows={4}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-dark">
                  Telefon
                </label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="0850 123 45 67"
                />
              </div>
              <div>
                <label htmlFor="contactEmail" className="mb-1.5 block text-sm font-medium text-dark">
                  E-posta
                </label>
                <Input
                  id="contactEmail"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="info@acenta.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="address" className="mb-1.5 block text-sm font-medium text-dark">
                Adres
              </label>
              <Input
                id="address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Mahalle, cadde, no, ilçe / il"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="instagramUrl" className="mb-1.5 block text-sm font-medium text-dark">
                  Instagram
                </label>
                <Input
                  id="instagramUrl"
                  type="url"
                  value={instagramUrl}
                  onChange={(event) => setInstagramUrl(event.target.value)}
                  placeholder="https://instagram.com/..."
                />
              </div>
              <div>
                <label htmlFor="facebookUrl" className="mb-1.5 block text-sm font-medium text-dark">
                  Facebook
                </label>
                <Input
                  id="facebookUrl"
                  type="url"
                  value={facebookUrl}
                  onChange={(event) => setFacebookUrl(event.target.value)}
                  placeholder="https://facebook.com/..."
                />
              </div>
              <div>
                <label htmlFor="websiteUrl" className="mb-1.5 block text-sm font-medium text-dark">
                  Web Sitesi
                </label>
                <Input
                  id="websiteUrl"
                  type="url"
                  value={websiteUrl}
                  onChange={(event) => setWebsiteUrl(event.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>

            {brandMessage ? (
              <p className={`text-sm ${brandMessage.type === "success" ? "text-emerald-600" : "text-rose-600"}`}>
                {brandMessage.text}
              </p>
            ) : null}
            <div className="flex justify-end">
              <Button type="submit" variant="outline" disabled={isSavingBrand}>
                {isSavingBrand ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

        </>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Hesap Bilgileri</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="firstName" className="mb-1.5 block text-sm font-medium text-dark">
                  Ad
                </label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="lastName" className="mb-1.5 block text-sm font-medium text-dark">
                  Soyad
                </label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <label htmlFor="userEmail" className="mb-1.5 block text-sm font-medium text-dark">
                E-posta
              </label>
              <Input id="userEmail" type="email" value={user?.email ?? ""} disabled />
            </div>
            {profileMessage ? (
              <p className={`text-sm ${profileMessage.type === "success" ? "text-emerald-600" : "text-rose-600"}`}>
                {profileMessage.text}
              </p>
            ) : null}
            <div className="flex justify-end">
              <Button type="submit" variant="outline" disabled={isSavingProfile}>
                {isSavingProfile ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Şifre Değiştir</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={savePassword} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="currentPassword" className="mb-1.5 block text-sm font-medium text-dark">
                  Mevcut şifre
                </label>
                <Input
                  id="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="newPassword" className="mb-1.5 block text-sm font-medium text-dark">
                  Yeni şifre
                </label>
                <Input
                  id="newPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                />
                <p className="mt-1 text-xs text-muted">En az 8 karakter.</p>
              </div>
            </div>
            {passwordMessage ? (
              <p className={`text-sm ${passwordMessage.type === "success" ? "text-emerald-600" : "text-rose-600"}`}>
                {passwordMessage.text}
              </p>
            ) : null}
            <div className="flex justify-end">
              <Button type="submit" variant="outline" disabled={isSavingPassword}>
                {isSavingPassword ? "Kaydediliyor..." : "Şifreyi Güncelle"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
