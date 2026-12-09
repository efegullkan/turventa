"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Plus, XCircle } from "lucide-react";
import type { CustomerTaskDTO, CustomerTaskPriority } from "@turventa/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { formatDate } from "@/lib/utils";

const PRIORITY_LABELS: Record<CustomerTaskPriority, string> = { low: "Düşük", normal: "Normal", high: "Yüksek" };
const PRIORITY_VARIANT: Record<CustomerTaskPriority, "neutral" | "default" | "danger"> = {
  low: "neutral",
  normal: "default",
  high: "danger",
};

function toLocalInputValue(date: Date): string {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export function CustomerTasksPanel({ customerId }: { customerId: string }) {
  const { token, can } = useAuthContext();
  const canManage = can("customers.manage");
  const [tasks, setTasks] = useState<CustomerTaskDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function load() {
    if (!token) return;
    setIsLoading(true);
    apiClient
      .get<{ items: CustomerTaskDTO[] }>(`/customer-tasks?customerId=${customerId}&pageSize=50`, token)
      .then((result) => setTasks(result.items))
      .finally(() => setIsLoading(false));
  }

  useEffect(load, [token, customerId]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const formData = new FormData(event.currentTarget);
    const dueAtLocal = String(formData.get("dueAt"));
    setFormError(null);
    setIsSaving(true);

    try {
      const created = await apiClient.post<CustomerTaskDTO>(
        "/customer-tasks",
        {
          customerId,
          title: formData.get("title"),
          description: formData.get("description") || undefined,
          dueAt: new Date(dueAtLocal).toISOString(),
          priority: formData.get("priority"),
        },
        token
      );
      setTasks((prev) => [...prev, created].sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()));
      setIsFormOpen(false);
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : "Görev oluşturulamadı.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleComplete(taskId: string) {
    if (!token) return;
    const updated = await apiClient.post<CustomerTaskDTO>(`/customer-tasks/${taskId}/complete`, undefined, token);
    setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
  }

  async function handleCancel(taskId: string) {
    if (!token) return;
    const updated = await apiClient.post<CustomerTaskDTO>(`/customer-tasks/${taskId}/cancel`, undefined, token);
    setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
  }

  const pending = tasks.filter((t) => t.status === "pending");
  const resolved = tasks.filter((t) => t.status !== "pending");
  const now = Date.now();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-dark">Takip Görevleri</h3>
        {canManage ? (
          <Button type="button" size="sm" variant="outline" onClick={() => { setFormError(null); setIsFormOpen(true); }}>
            <Plus className="h-4 w-4" />
            Görev Ekle
          </Button>
        ) : null}
      </div>

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : tasks.length === 0 ? (
        <p className="rounded-md border border-dashed border-border bg-surface p-4 text-sm text-muted">
          Bu müşteri için henüz bir takip görevi yok.
        </p>
      ) : (
        <ul className="space-y-2">
          {pending.map((task) => {
            const isOverdue = new Date(task.dueAt).getTime() < now;
            return (
              <li key={task.id} className="flex items-start justify-between gap-3 rounded-lg border border-border bg-white p-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-dark">{task.title}</p>
                    <Badge variant={PRIORITY_VARIANT[task.priority]}>{PRIORITY_LABELS[task.priority]}</Badge>
                    {isOverdue ? <Badge variant="danger">Gecikti</Badge> : null}
                  </div>
                  {task.description ? <p className="mt-0.5 text-sm text-muted">{task.description}</p> : null}
                  <p className="mt-1 text-xs text-muted/70">Son tarih: {formatDate(task.dueAt)}</p>
                </div>
                {canManage ? (
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => handleComplete(task.id)}
                    className="rounded-md p-1.5 text-muted hover:bg-surface hover:text-emerald-600"
                    aria-label="Tamamlandı"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCancel(task.id)}
                    className="rounded-md p-1.5 text-muted hover:bg-surface hover:text-rose-600"
                    aria-label="İptal Et"
                  >
                    <XCircle className="h-4 w-4" />
                  </button>
                </div>
                ) : null}
              </li>
            );
          })}
          {resolved.length > 0 ? (
            <details className="text-sm text-muted">
              <summary className="cursor-pointer select-none">{resolved.length} tamamlanmış/iptal görev</summary>
              <ul className="mt-2 space-y-1.5">
                {resolved.map((task) => (
                  <li key={task.id} className="flex items-center justify-between rounded-md bg-surface px-3 py-2">
                    <span className="truncate">{task.title}</span>
                    <Badge variant={task.status === "completed" ? "success" : "neutral"}>
                      {task.status === "completed" ? "Tamamlandı" : "İptal Edildi"}
                    </Badge>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </ul>
      )}

      <Modal open={isFormOpen} onClose={() => setIsFormOpen(false)} title="Yeni Takip Görevi">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="taskTitle" className="mb-1.5 block text-xs font-medium text-dark">
              Başlık
            </label>
            <Input id="taskTitle" name="title" required placeholder="Örn. Teklif gönder" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="taskDueAt" className="mb-1.5 block text-xs font-medium text-dark">
                Son Tarih
              </label>
              <Input
                id="taskDueAt"
                name="dueAt"
                type="datetime-local"
                required
                defaultValue={toLocalInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000))}
              />
            </div>
            <div>
              <label htmlFor="taskPriority" className="mb-1.5 block text-xs font-medium text-dark">
                Öncelik
              </label>
              <Select id="taskPriority" name="priority" defaultValue="normal">
                <option value="low">Düşük</option>
                <option value="normal">Normal</option>
                <option value="high">Yüksek</option>
              </Select>
            </div>
          </div>
          <div>
            <label htmlFor="taskDescription" className="mb-1.5 block text-xs font-medium text-dark">
              Açıklama <span className="font-normal text-muted">(opsiyonel)</span>
            </label>
            <Textarea id="taskDescription" name="description" />
          </div>

          {formError ? <p className="text-sm text-rose-600">{formError}</p> : null}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsFormOpen(false)} disabled={isSaving}>
              Vazgeç
            </Button>
            <Button type="submit" size="sm" disabled={isSaving}>
              {isSaving ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
