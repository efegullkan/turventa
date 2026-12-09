"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { KeyRound, Pencil, Plus, ShieldCheck, Trash2, UserCheck, UserX, Wand2 } from "lucide-react";
import type { PermissionKey, TeamOverviewDTO, UserDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { PermissionEditor, summarizePermissions } from "@/components/dashboard/permission-editor";
import { PLAN_PATH } from "@/lib/billing";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { cn, formatDate } from "@/lib/utils";

function generatePassword(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (value) => alphabet[value % alphabet.length]).join("");
}

function errorText(err: unknown): string {
  return err instanceof ApiClientError ? err.message : "İşlem tamamlanamadı, lütfen tekrar deneyin.";
}

interface MemberFormState {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  permissions: PermissionKey[];
}

const EMPTY_FORM: MemberFormState = { firstName: "", lastName: "", email: "", password: "", permissions: [] };

export default function TeamPage() {
  const { token, user: me } = useAuthContext();
  const [overview, setOverview] = useState<TeamOverviewDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  // add / edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UserDTO | null>(null);
  const [form, setForm] = useState<MemberFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // password reset modal
  const [resetTarget, setResetTarget] = useState<UserDTO | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetDone, setResetDone] = useState(false);

  // delete modal
  const [deleteTarget, setDeleteTarget] = useState<UserDTO | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setOverview(await apiClient.get<TeamOverviewDTO>("/team", token));
      setPageError(null);
    } catch (err) {
      setPageError(errorText(err));
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const limitReached = overview !== null && overview.limit !== null && overview.activeCount >= overview.limit;
  const usagePercent =
    overview && overview.limit ? Math.min(100, Math.round((overview.activeCount / overview.limit) * 100)) : 0;

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, password: generatePassword() });
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(member: UserDTO) {
    setEditing(member);
    setForm({
      firstName: member.firstName,
      lastName: member.lastName,
      email: member.email,
      password: "",
      permissions: member.permissions,
    });
    setFormError(null);
    setFormOpen(true);
  }

  function startReset(member: UserDTO) {
    setResetTarget(member);
    setResetPassword(generatePassword());
    setResetError(null);
    setResetDone(false);
  }

  function startDelete(member: UserDTO) {
    setDeleteTarget(member);
    setDeleteError(null);
  }

  async function submitForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setIsSaving(true);
    setFormError(null);

    try {
      if (editing) {
        await apiClient.patch<UserDTO>(
          `/team/${editing.id}`,
          { firstName: form.firstName, lastName: form.lastName, permissions: form.permissions },
          token
        );
      } else {
        await apiClient.post<UserDTO>("/team", form, token);
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleActive(member: UserDTO) {
    if (!token) return;
    setBusyId(member.id);
    setPageError(null);
    try {
      await apiClient.patch<UserDTO>(`/team/${member.id}`, { isActive: !member.isActive }, token);
      await load();
    } catch (err) {
      setPageError(errorText(err));
    } finally {
      setBusyId(null);
    }
  }

  async function submitReset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !resetTarget) return;
    setBusyId(resetTarget.id);
    setResetError(null);
    try {
      await apiClient.post(`/team/${resetTarget.id}/password`, { password: resetPassword }, token);
      setResetDone(true);
    } catch (err) {
      setResetError(errorText(err));
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!token || !deleteTarget) return;
    setBusyId(deleteTarget.id);
    setDeleteError(null);
    try {
      await apiClient.delete(`/team/${deleteTarget.id}`, token);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setDeleteError(errorText(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ekip Yönetimi"
        subtitle="Acentenizde çalışan kişilere kendi hesaplarını verin; hangi bölümleri görebileceklerini ve değiştirebileceklerini siz belirleyin."
        actions={
          <Button onClick={openCreate} disabled={limitReached || isLoading}>
            <Plus className="h-4 w-4" />
            Kullanıcı Ekle
          </Button>
        }
      />

      {overview ? (
        <Card>
          <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-dark">
                Aktif kullanıcı: {overview.activeCount}
                {overview.limit !== null ? ` / ${overview.limit}` : " (sınırsız)"}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {overview.packageName ? `${overview.packageName} planı. ` : ""}
                {overview.limit !== null
                  ? "Devre dışı bırakılan kullanıcılar bu sınıra dahil değildir."
                  : "Planınızda kullanıcı sayısı sınırlandırılmamış."}
              </p>
              {overview.limit !== null ? (
                <div className="mt-3 h-2 w-full max-w-md overflow-hidden rounded-full bg-surface">
                  <div
                    className={cn("h-full rounded-full transition-all", limitReached ? "bg-amber-500" : "bg-brand")}
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
              ) : null}
            </div>
            {limitReached ? (
              <div className="flex max-w-sm flex-col gap-2.5 sm:items-end sm:text-right">
                <p className="text-xs text-amber-700">
                  Kullanıcı sınırına ulaştınız. Yeni kullanıcı eklemek için paketinizi yükseltin ya da bir kullanıcıyı
                  devre dışı bırakın.
                </p>
                <Link
                  href={PLAN_PATH}
                  className="inline-flex h-9 items-center justify-center rounded-md bg-gradient-to-r from-brand to-[#7B5CFF] px-4 text-sm font-bold text-white shadow-lifted transition-all hover:brightness-110"
                >
                  Planı yükselt
                </Link>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {pageError ? <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{pageError}</p> : null}

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : overview && overview.members.length <= 1 ? (
        <>
          <MemberList
            members={overview.members}
            meId={me?.id}
            busyId={busyId}
            onEdit={openEdit}
            onToggle={toggleActive}
            onReset={startReset}
            onDelete={startDelete}
          />
          <EmptyState
            icon={<ShieldCheck className="h-5 w-5" />}
            title="Henüz ekip arkadaşınız yok"
            description="Rezervasyon sorumlusu, içerik editörü gibi çalışanlarınız için hesap açın. Her biri yalnızca sizin izin verdiğiniz bölümleri görür."
            action={
              <Button onClick={openCreate} disabled={limitReached}>
                <Plus className="h-4 w-4" />
                İlk Kullanıcıyı Ekle
              </Button>
            }
          />
        </>
      ) : overview ? (
        <MemberList
          members={overview.members}
          meId={me?.id}
          busyId={busyId}
          onEdit={openEdit}
          onToggle={toggleActive}
          onReset={startReset}
          onDelete={startDelete}
        />
      ) : null}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Kullanıcıyı Düzenle" : "Yeni Kullanıcı"}
        description={
          editing
            ? "Bilgileri ve erişim yetkilerini güncelleyin. Değişiklikler kullanıcı oturumda olsa bile hemen geçerli olur."
            : "Hesabı siz oluşturur, giriş bilgilerini kullanıcıyla paylaşırsınız."
        }
        className="max-h-[92vh] max-w-2xl overflow-y-auto"
      >
        <form onSubmit={submitForm} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="memberFirstName" className="mb-1.5 block text-sm font-medium text-dark">
                Ad
              </label>
              <Input
                id="memberFirstName"
                value={form.firstName}
                onChange={(event) => setForm({ ...form, firstName: event.target.value })}
                required
              />
            </div>
            <div>
              <label htmlFor="memberLastName" className="mb-1.5 block text-sm font-medium text-dark">
                Soyad
              </label>
              <Input
                id="memberLastName"
                value={form.lastName}
                onChange={(event) => setForm({ ...form, lastName: event.target.value })}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="memberEmail" className="mb-1.5 block text-sm font-medium text-dark">
              E-posta (giriş için kullanılır)
            </label>
            <Input
              id="memberEmail"
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              required
              disabled={editing !== null}
            />
          </div>

          {!editing ? (
            <div>
              <label htmlFor="memberPassword" className="mb-1.5 block text-sm font-medium text-dark">
                Geçici şifre
              </label>
              <div className="flex gap-2">
                <Input
                  id="memberPassword"
                  type="text"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  minLength={8}
                  required
                  className="font-mono"
                />
                <Button type="button" variant="outline" onClick={() => setForm({ ...form, password: generatePassword() })}>
                  <Wand2 className="h-4 w-4" />
                  Üret
                </Button>
              </div>
              <p className="mt-1 text-xs text-muted">
                En az 8 karakter. Kullanıcı girişten sonra Ayarlar sayfasından kendi şifresini değiştirebilir — bu şifreyi
                şimdi not alın, daha sonra gösterilmez.
              </p>
            </div>
          ) : null}

          <div>
            <p className="mb-2 text-sm font-medium text-dark">Erişim yetkileri</p>
            <PermissionEditor
              value={form.permissions}
              onChange={(permissions) => setForm({ ...form, permissions })}
              disabled={isSaving}
            />
            {form.permissions.length === 0 ? (
              <p className="mt-2 text-xs text-amber-700">
                Hiçbir bölüme yetki verilmedi — kullanıcı giriş yapabilir ancak yalnızca genel bakış ve ayarlarını görür.
              </p>
            ) : null}
          </div>

          {formError ? <p className="text-sm text-rose-600">{formError}</p> : null}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)} disabled={isSaving}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Kaydediliyor..." : editing ? "Kaydet" : "Kullanıcıyı Oluştur"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={resetTarget !== null}
        onClose={() => setResetTarget(null)}
        title="Şifre Sıfırla"
        description={resetTarget ? `${resetTarget.firstName} ${resetTarget.lastName} için yeni bir şifre belirleyin.` : undefined}
      >
        {resetDone ? (
          <div className="space-y-4">
            <p className="text-sm text-emerald-700">Şifre güncellendi. Yeni şifreyi kullanıcıyla paylaşın:</p>
            <p className="rounded-md bg-surface px-3 py-2 font-mono text-sm text-dark">{resetPassword}</p>
            <div className="flex justify-end">
              <Button onClick={() => setResetTarget(null)}>Tamam</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submitReset} className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={resetPassword}
                onChange={(event) => setResetPassword(event.target.value)}
                minLength={8}
                required
                className="font-mono"
                aria-label="Yeni şifre"
              />
              <Button type="button" variant="outline" onClick={() => setResetPassword(generatePassword())}>
                <Wand2 className="h-4 w-4" />
                Üret
              </Button>
            </div>
            {resetError ? <p className="text-sm text-rose-600">{resetError}</p> : null}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setResetTarget(null)}>
                Vazgeç
              </Button>
              <Button type="submit" disabled={busyId === resetTarget?.id}>
                Şifreyi Güncelle
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Kullanıcıyı Kaldır"
        description={
          deleteTarget
            ? `${deleteTarget.firstName} ${deleteTarget.lastName} kalıcı olarak silinecek ve bir daha giriş yapamayacak. Geçici olarak engellemek için bunun yerine devre dışı bırakabilirsiniz.`
            : undefined
        }
      >
        {deleteError ? <p className="mb-3 text-sm text-rose-600">{deleteError}</p> : null}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
            Vazgeç
          </Button>
          <Button variant="danger" onClick={confirmDelete} disabled={busyId === deleteTarget?.id}>
            Kalıcı Olarak Sil
          </Button>
        </div>
      </Modal>
    </div>
  );
}

interface MemberListProps {
  members: UserDTO[];
  meId?: string;
  busyId: string | null;
  onEdit: (member: UserDTO) => void;
  onToggle: (member: UserDTO) => void;
  onReset: (member: UserDTO) => void;
  onDelete: (member: UserDTO) => void;
}

function MemberList({ members, meId, busyId, onEdit, onToggle, onReset, onDelete }: MemberListProps) {
  return (
    <div className="space-y-3">
      {members.map((member) => {
        const isOwner = member.role === "admin";
        const summary = summarizePermissions(member.permissions);
        return (
          <Card key={member.id} className={cn(!member.isActive && "opacity-70")}>
            <CardContent className="flex flex-col gap-4 pt-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-semibold text-dark">
                    {member.firstName} {member.lastName}
                  </p>
                  {isOwner ? <Badge>Ana Yönetici</Badge> : <Badge variant="neutral">Ekip Üyesi</Badge>}
                  {member.id === meId ? <Badge variant="outline">Siz</Badge> : null}
                  {!member.isActive ? <Badge variant="danger">Devre dışı</Badge> : null}
                </div>
                <p className="mt-0.5 break-all text-sm text-muted">{member.email}</p>
                <p className="mt-1 text-xs text-muted">
                  {member.lastLoginAt ? `Son giriş: ${formatDate(member.lastLoginAt)}` : "Henüz giriş yapmadı"} · Eklenme:{" "}
                  {formatDate(member.createdAt)}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {isOwner ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand">
                      <ShieldCheck className="h-3 w-3" />
                      Tüm yetkiler (ekip yönetimi dahil)
                    </span>
                  ) : summary.length === 0 ? (
                    <span className="text-xs text-amber-700">Hiçbir bölüme yetkisi yok</span>
                  ) : (
                    summary.map((item) => (
                      <span
                        key={item.label}
                        className={cn(
                          "rounded-full px-2.5 py-1 text-xs font-medium",
                          item.level === "manage" ? "bg-brand/10 text-brand" : "bg-surface text-muted"
                        )}
                      >
                        {item.label} · {item.level === "manage" ? "Yönetir" : "Görüntüler"}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {!isOwner ? (
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => onEdit(member)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Düzenle
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => onReset(member)}>
                    <KeyRound className="h-3.5 w-3.5" />
                    Şifre
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => onToggle(member)} disabled={busyId === member.id}>
                    {member.isActive ? (
                      <>
                        <UserX className="h-3.5 w-3.5" />
                        Devre dışı bırak
                      </>
                    ) : (
                      <>
                        <UserCheck className="h-3.5 w-3.5" />
                        Aktifleştir
                      </>
                    )}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => onDelete(member)} aria-label="Kullanıcıyı sil">
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
