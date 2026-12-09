"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarRange, ChevronLeft, ChevronRight, List } from "lucide-react";
import type { AgencyDepartureDTO, DepartureBucket } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { LockedFeature } from "@/components/billing/upgrade-nudges";
import { usePlanFeatures } from "@/lib/plan-access";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { cn, formatDate } from "@/lib/utils";

type TabValue = DepartureBucket | "all";

const TABS: { value: TabValue; label: string }[] = [
  { value: "all", label: "Tümü" },
  { value: "upcoming", label: "Yaklaşan" },
  { value: "near_full", label: "Dolmak Üzere" },
  { value: "full", label: "Dolu" },
  { value: "cancelled", label: "İptal Edildi" },
  { value: "past", label: "Geçmiş" },
];

const BUCKET_BADGE: Record<DepartureBucket, { label: string; variant: "success" | "warning" | "danger" | "neutral" }> = {
  upcoming: { label: "Yaklaşan", variant: "success" },
  near_full: { label: "Dolmak Üzere", variant: "warning" },
  full: { label: "Dolu", variant: "warning" },
  cancelled: { label: "İptal Edildi", variant: "danger" },
  past: { label: "Geçmiş", variant: "neutral" },
};

const WEEKDAY_LABELS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

function monthMatrix(year: number, month: number): Date[][] {
  const first = new Date(year, month, 1);
  // Monday-first grid: shift JS's Sunday-first getDay() back by one.
  const leadingBlanks = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - leadingBlanks);

  const weeks: Date[][] = [];
  let cursor = start;
  for (let w = 0; w < 6; w += 1) {
    const week: Date[] = [];
    for (let d = 0; d < 7; d += 1) {
      week.push(cursor);
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
    }
    weeks.push(week);
    if (week[6].getMonth() !== month && week[6] > first) break;
  }
  return weeks;
}

function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function TourCalendarPage() {
  const { isLocked } = usePlanFeatures();
  if (isLocked("calendar")) {
    return (
      <div className="space-y-6">
        <PageHeader title="Tur Takvimi" subtitle="Tüm kalkışlarınızı tek takvimde görün." />
        <LockedFeature
          feature="calendar"
          title="Tur takvimi mevcut planınızda yok"
          description="Tüm turlarınızın kalkışlarını tek bakışta görün; hangi tarihin dolmak üzere olduğunu kaçırmayın."
          bullets={[
            "Liste ve aylık takvim görünümü",
            "Dolmak üzere olan, dolan ve iptal edilen kalkışlar ayrı sekmelerde",
            "Doluluk oranı ve kalan yer bir bakışta",
          ]}
        />
      </div>
    );
  }
  return <TourCalendarContent />;
}

function TourCalendarContent() {
  const { token } = useAuthContext();
  const router = useRouter();
  const [departures, setDepartures] = useState<AgencyDepartureDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabValue>("upcoming");
  const [view, setView] = useState<"list" | "month">("list");
  const [cursor, setCursor] = useState(() => new Date());

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    setLoadError(null);
    apiClient
      .get<AgencyDepartureDTO[]>("/tours/departures", token)
      .then(setDepartures)
      .catch((err) => setLoadError(err instanceof ApiClientError ? err.message : "Kalkışlar yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [token]);

  const counts = useMemo(() => {
    const result: Record<TabValue, number> = {
      all: departures.length,
      upcoming: 0,
      near_full: 0,
      full: 0,
      cancelled: 0,
      past: 0,
    };
    for (const d of departures) result[d.bucket] += 1;
    return result;
  }, [departures]);

  const filtered = useMemo(
    () => (tab === "all" ? departures : departures.filter((d) => d.bucket === tab)),
    [departures, tab]
  );

  function goToBookings(departureId: string) {
    router.push(`/dashboard/bookings?departureId=${departureId}`);
  }

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const weeks = useMemo(() => monthMatrix(year, month), [year, month]);
  const departuresByDay = useMemo(() => {
    const map = new Map<string, AgencyDepartureDTO[]>();
    for (const d of departures) {
      const list = map.get(d.startDate) ?? [];
      list.push(d);
      map.set(d.startDate, list);
    }
    return map;
  }, [departures]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tur Takvimi"
        subtitle="Tüm turlarınızın kalkış tarihlerini, kontenjan durumunu ve doluluk oranını tek yerden takip edin."
        actions={
          <div className="flex overflow-hidden rounded-md border border-border">
            <button
              type="button"
              onClick={() => setView("list")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 text-sm font-medium",
                view === "list" ? "bg-brand/10 text-brand" : "text-muted hover:bg-surface"
              )}
            >
              <List className="h-4 w-4" />
              Liste
            </button>
            <button
              type="button"
              onClick={() => setView("month")}
              className={cn(
                "flex items-center gap-1.5 border-l border-border px-3 py-2 text-sm font-medium",
                view === "month" ? "bg-brand/10 text-brand" : "text-muted hover:bg-surface"
              )}
            >
              <CalendarRange className="h-4 w-4" />
              Takvim
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
              tab === t.value
                ? "border-transparent bg-brand text-white"
                : "border-border bg-white text-muted hover:bg-surface"
            )}
          >
            {t.label} <span className="ml-1 text-xs opacity-75">{counts[t.value]}</span>
          </button>
        ))}
      </div>

      {loadError ? <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{loadError}</div> : null}

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : view === "list" ? (
        filtered.length === 0 ? (
          <EmptyState
            icon={<CalendarRange className="h-5 w-5" />}
            title="Bu filtrede kalkış bulunamadı"
            description="Turlarınıza kalkış tarihi ekledikçe burada listelenecek."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tur</TableHead>
                <TableHead>Tarih</TableHead>
                <TableHead>Kontenjan</TableHead>
                <TableHead>Doluluk</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((d) => {
                const occupancy = d.capacity > 0 ? Math.round((d.bookedCount / d.capacity) * 100) : 0;
                const badge = BUCKET_BADGE[d.bucket];
                return (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium text-dark">
                      <Link href={`/dashboard/tours/${d.tourId}`} className="hover:underline">
                        {d.tourName}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted">
                      {formatDate(d.startDate)} – {formatDate(d.endDate)}
                    </TableCell>
                    <TableCell className="text-muted">
                      {d.bookedCount} / {d.capacity} dolu
                    </TableCell>
                    <TableCell className="text-muted">{occupancy}%</TableCell>
                    <TableCell>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" onClick={() => goToBookings(d.id)}>
                        Rezervasyonlar
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )
      ) : (
        <div className="rounded-lg border border-border bg-white p-4">
          <div className="mb-4 flex items-center justify-between">
            <Button variant="outline" size="sm" onClick={() => setCursor(new Date(year, month - 1, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <p className="text-sm font-semibold text-dark">
              {cursor.toLocaleDateString("tr-TR", { month: "long", year: "numeric" })}
            </p>
            <Button variant="outline" size="sm" onClick={() => setCursor(new Date(year, month + 1, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-md border border-border bg-border text-xs">
            {WEEKDAY_LABELS.map((label) => (
              <div key={label} className="bg-surface px-2 py-1.5 text-center font-semibold text-muted">
                {label}
              </div>
            ))}
            {weeks.flat().map((day) => {
              const iso = toIsoDate(day);
              const dayDepartures = departuresByDay.get(iso) ?? [];
              const inMonth = day.getMonth() === month;
              return (
                <div
                  key={iso}
                  className={cn("min-h-[92px] bg-white p-1.5", !inMonth && "bg-surface/60 text-muted")}
                >
                  <p className={cn("text-[11px]", inMonth ? "text-dark" : "text-muted")}>{day.getDate()}</p>
                  <div className="mt-1 space-y-1">
                    {dayDepartures.slice(0, 3).map((d) => {
                      const badge = BUCKET_BADGE[d.bucket];
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => goToBookings(d.id)}
                          title={`${d.tourName} — ${d.bookedCount}/${d.capacity}`}
                          className={cn(
                            "block w-full truncate rounded px-1 py-0.5 text-left text-[10px] font-medium",
                            badge.variant === "success" && "bg-emerald-50 text-emerald-700",
                            badge.variant === "warning" && "bg-amber-50 text-amber-700",
                            badge.variant === "danger" && "bg-rose-50 text-rose-700",
                            badge.variant === "neutral" && "bg-surface text-muted"
                          )}
                        >
                          {d.tourName}
                        </button>
                      );
                    })}
                    {dayDepartures.length > 3 ? (
                      <p className="px-1 text-[10px] text-muted">+{dayDepartures.length - 3} daha</p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
