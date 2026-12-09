"use client";

import { useEffect, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  StickyNote,
  Trash2,
} from "lucide-react";
import type { CustomerActivityDTO, CustomerActivityType } from "@turventa/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { formatDate } from "@/lib/utils";

const MANUAL_TYPE_LABELS: Record<string, string> = {
  note: "Not",
  call: "Telefon Görüşmesi",
  customer_replied: "Müşteri Geri Döndü",
};

const ACTIVITY_ICONS: Record<CustomerActivityType, React.ComponentType<{ className?: string }>> = {
  note: StickyNote,
  call: Phone,
  customer_replied: MessageCircle,
  booking_created: CalendarCheck,
  booking_status_changed: CalendarCheck,
  task_created: CheckCircle2,
  task_completed: CheckCircle2,
};

interface FormState {
  id: string | null;
  type: string;
  title: string;
  description: string;
  eventAt: string;
}

function toLocalInputValue(date: Date): string {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

const EMPTY_FORM: FormState = {
  id: null,
  type: "note",
  title: "",
  description: "",
  eventAt: toLocalInputValue(new Date()),
};

export function CustomerActivityTimeline({ customerId }: { customerId: string }) {
  const { token, user, can } = useAuthContext();
  const canManage = can("customers.manage");
  const [activities, setActivities] = useState<CustomerActivityDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [form, setForm] = useState<FormState | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CustomerActivityDTO | null>(null);

  function load() {
    if (!token) return;
    setIsLoading(true);
    apiClient
      .get<CustomerActivityDTO[]>(`/customers/${customerId}/activities`, token)
      .then(setActivities)
      .finally(() => setIsLoading(false));
  }

  useEffect(load, [token, customerId]);

  function canModify(activity: CustomerActivityDTO): boolean {
    return (
      canManage && activity.kind === "manual" && (activity.createdByUserId === user?.id || user?.role === "admin")
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !form) return;
    setFormError(null);
    setIsSaving(true);

    const payload = {
      type: form.type,
      title: form.title,
      description: form.description || undefined,
      eventAt: new Date(form.eventAt).toISOString(),
    };

    try {
      if (form.id) {
        const updated = await apiClient.patch<CustomerActivityDTO>(
          `/customers/${customerId}/activities/${form.id}`,
          payload,
          token
        );
        setActivities((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      } else {
        const created = await apiClient.post<CustomerActivityDTO>(`/customers/${customerId}/activities`, payload, token);
        setActivities((prev) => [created, ...prev]);
      }
      setForm(null);
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : "Kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDelete() {
    if (!token || !pendingDelete) return;
    try {
      await apiClient.delete(`/customers/${customerId}/activities/${pendingDelete.id}`, token);
      setActivities((prev) => prev.filter((a) => a.id !== pendingDelete.id));
      setPendingDelete(null);
    } catch {
      setPendingDelete(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-dark">İletişim ve Etkinlik Geçmişi</h3>
        {canManage ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setForm(EMPTY_FORM);
              setFormError(null);
            }}
          >
            <Plus className="h-4 w-4" />
            Not Ekle
          </Button>
        ) : null}
      </div>

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : activities.length === 0 ? (
        <p className="rounded-md border border-dashed border-border bg-surface p-4 text-sm text-muted">
          Henüz bir kayıt yok. Görüşme notları ve rezervasyon olayları burada listelenecek.
        </p>
      ) : (
        <ul className="space-y-3">
          {activities.map((activity) => {
            const Icon = ACTIVITY_ICONS[activity.type] ?? StickyNote;
            return (
              <li key={activity.id} className="flex gap-3 rounded-lg border border-border bg-white p-3">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    activity.kind === "system" ? "bg-surface text-muted" : "bg-brand/10 text-brand"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-dark">{activity.title}</p>
                    {activity.kind === "system" ? (
                      <Badge variant="neutral">Sistem</Badge>
                    ) : (
                      <Badge variant="default">{MANUAL_TYPE_LABELS[activity.type] ?? activity.type}</Badge>
                    )}
                  </div>
                  {activity.description ? <p className="mt-0.5 text-sm text-muted">{activity.description}</p> : null}
                  <p className="mt-1 text-xs text-muted/70">
                    {formatDate(activity.eventAt)}
                    {activity.kind === "manual" ? ` · ${activity.createdByName ?? "Bilinmeyen kullanıcı"}` : " · Otomatik"}
                  </p>
                </div>
                {canModify(activity) ? (
                  <div className="flex shrink-0 items-start gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setForm({
                          id: activity.id,
                          type: activity.type,
                          title: activity.title,
                          description: activity.description ?? "",
                          eventAt: toLocalInputValue(new Date(activity.eventAt)),
                        });
                        setFormError(null);
                      }}
                      className="rounded-md p-1.5 text-muted hover:bg-surface hover:text-dark"
                      aria-label="Düzenle"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(activity)}
                      className="rounded-md p-1.5 text-muted hover:bg-surface hover:text-rose-600"
                      aria-label="Sil"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.id ? "Kaydı Düzenle" : "Yeni Not / Görüşme Kaydı"}
      >
        {form ? (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="activityType" className="mb-1.5 block text-xs font-medium text-dark">
                  Tür
                </label>
                <Select
                  id="activityType"
                  value={form.type}
                  onChange={(event) => setForm({ ...form, type: event.target.value })}
                >
                  <option value="note">Not</option>
                  <option value="call">Telefonla Görüşüldü</option>
                  <option value="customer_replied">Müşteri Geri Döndü</option>
                </Select>
              </div>
              <div>
                <label htmlFor="activityEventAt" className="mb-1.5 block text-xs font-medium text-dark">
                  Tarih
                </label>
                <Input
                  id="activityEventAt"
                  type="datetime-local"
                  required
                  value={form.eventAt}
                  onChange={(event) => setForm({ ...form, eventAt: event.target.value })}
                />
              </div>
            </div>
            <div>
              <label htmlFor="activityTitle" className="mb-1.5 block text-xs font-medium text-dark">
                Başlık
              </label>
              <Input
                id="activityTitle"
                required
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="Örn. Fiyat sordu"
              />
            </div>
            <div>
              <label htmlFor="activityDescription" className="mb-1.5 block text-xs font-medium text-dark">
                Açıklama <span className="font-normal text-muted">(opsiyonel)</span>
              </label>
              <Textarea
                id="activityDescription"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </div>

            {formError ? <p className="text-sm text-rose-600">{formError}</p> : null}

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" onClick={() => setForm(null)} disabled={isSaving}>
                Vazgeç
              </Button>
              <Button type="submit" size="sm" disabled={isSaving}>
                {isSaving ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Kaydı sil"
        description={pendingDelete ? `"${pendingDelete.title}" kaydını silmek istediğinize emin misiniz?` : undefined}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setPendingDelete(null)}>
            Vazgeç
          </Button>
          <Button onClick={confirmDelete} className="bg-rose-600 hover:bg-rose-600/90">
            Sil
          </Button>
        </div>
      </Modal>
    </div>
  );
}
