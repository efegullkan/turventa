"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Ticket } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AuthShell } from "@/components/public/auth-shell";
import { isDemoSlug } from "@/lib/demo/constants";

export default function BookingLookupPage() {
  const router = useRouter();
  const params = useParams<{ agencySlug: string }>();
  const [reference, setReference] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = reference.trim();
    if (!trimmed) return;
    router.push(`/agency/${params.agencySlug}/rezervasyon/${encodeURIComponent(trimmed)}`);
  }

  return (
    <AuthShell
      icon={<Ticket className="h-6 w-6" />}
      title="Rezervasyon sorgula"
      subtitle="Rezervasyon numaranızı girerek talebinizin güncel durumunu görüntüleyin."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="reference" className="mb-1.5 block text-sm font-medium text-dark">
            Rezervasyon Numarası
          </label>
          <Input
            id="reference"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder="Örn. TRV-AB12CD34"
            className="h-12 text-center font-mono text-base tracking-wide"
            required
          />
          <p className="mt-2 text-xs text-muted">Numara, rezervasyon talebiniz oluşturulduğunda ekranda gösterilir.</p>
          {isDemoSlug(params.agencySlug) ? (
            <button
              type="button"
              onClick={() => setReference("DEMO-2026")}
              className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-left text-xs text-amber-800 transition-colors hover:bg-amber-100"
            >
              <strong>Demo:</strong> örnek bir rezervasyonu görmek için <span className="font-mono font-semibold">DEMO-2026</span> yazın
              (buraya tıklayarak doldurun).
            </button>
          ) : null}
        </div>
        <Button
          type="submit"
          size="lg"
          className="h-12 w-full text-base text-white hover:brightness-90"
          style={{ backgroundColor: "var(--agency-primary)" }}
        >
          Görüntüle
        </Button>
      </form>
    </AuthShell>
  );
}
