"use client";

import { useState } from "react";
import { HardDrive } from "lucide-react";
import type { StorageStatusDTO } from "@turventa/shared";
import { UsageMeter } from "@/components/billing/usage-meter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/api-client";
import { formatBytes, formatStorageMb } from "@/lib/utils";

interface AgencyStorageSectionProps {
  agencyId: string;
  token: string;
  storage: StorageStatusDTO;
  busy: boolean;
  /** The page's shared "run, refresh, show a notice" wrapper. */
  act: (run: () => Promise<unknown>, success: string, failure: string) => Promise<void>;
}

/** The agency's file allowance: how much it uses, where the limit comes from, and the override. */
export function AgencyStorageSection({ agencyId, token, storage, busy, act }: AgencyStorageSectionProps) {
  const [mb, setMb] = useState(storage.overrideMb === null ? "" : String(storage.overrideMb));
  const amount = Number(mb);
  const valid = mb.trim() !== "" && Number.isInteger(amount) && amount >= 0;

  const source =
    storage.source === "agency"
      ? `Bu acenteye özel: ${formatStorageMb(storage.overrideMb)} (plan: ${formatStorageMb(storage.planLimitMb)})`
      : storage.source === "plan"
        ? `Planın limiti: ${formatStorageMb(storage.planLimitMb)}`
        : `Plan bulunamadı, varsayılan limit: ${formatStorageMb(storage.planLimitMb)}`;

  return (
    <div className="border-t border-border pt-5">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-dark">
        <HardDrive className="h-4 w-4 text-brand" />
        Depolama kotası
      </p>
      <p className="text-xs text-muted">
        Acentenin yüklediği tüm görsellerin toplam boyutu. Limit dolunca yeni yükleme reddedilir ve acenteye Turventa ile iletişime geçmesi söylenir. Kötüye kullanımı sınırlamak için bu acente için ayrı bir değer verebilirsiniz.
      </p>

      <UsageMeter className="mt-3 max-w-md" label="Kullanılan alan" used={storage.usedBytes} limit={storage.limitBytes} formatValue={formatBytes} />
      <p className="mt-1.5 text-xs text-muted">{source}</p>

      <div className="mt-3 flex max-w-md gap-2">
        <Input type="number" min={0} step={1} value={mb} disabled={busy} onChange={(event) => setMb(event.target.value)} placeholder="MB (örn. 1000)" className="flex-1" aria-label="Özel depolama kotası (MB)" />
        <Button
          variant="outline"
          disabled={busy || !valid}
          onClick={() => act(() => apiClient.patch(`/admin/agencies/${agencyId}/storage-quota`, { quotaMb: amount }, token), "Depolama kotası güncellendi.", "Kota kaydedilemedi.")}
        >
          Kaydet
        </Button>
        {storage.source === "agency" ? (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() =>
              act(
                async () => {
                  await apiClient.patch(`/admin/agencies/${agencyId}/storage-quota`, { quotaMb: null }, token);
                  setMb("");
                },
                "Acente yeniden planın limitini kullanıyor.",
                "Kota kaldırılamadı."
              )
            }
          >
            Plana dön
          </Button>
        ) : null}
      </div>
    </div>
  );
}
