"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, Info, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BookingCountChart, SalesTimeSeriesChart, StatusDistributionChart } from "@/components/dashboard/report-charts";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { LockedFeature } from "@/components/billing/upgrade-nudges";
import { useAuthContext } from "@/lib/auth-context";
import { useBilling } from "@/lib/billing-context";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import type {
  BookingStatus,
  CampaignPerformanceDTO,
  ConversionFunnelDTO,
  TourConversionRowDTO,
  UtmSourceRowDTO,
} from "@turventa/shared";

/** Marker for a report this plan doesn't include. */
const LOCKED = Symbol("locked");

type Period = "today" | "last7" | "last30" | "this_month" | "last_month" | "this_year" | "custom";

const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: "today", label: "Bugün" },
  { value: "last7", label: "Son 7 Gün" },
  { value: "last30", label: "Son 30 Gün" },
  { value: "this_month", label: "Bu Ay" },
  { value: "last_month", label: "Geçen Ay" },
  { value: "this_year", label: "Bu Yıl" },
  { value: "custom", label: "Özel Aralık" },
];

interface SalesByCurrency {
  currency: string;
  createdCount: number;
  confirmedCount: number;
  cancelledCount: number;
  rejectedCount: number;
  totalRequestedAmount: number;
  realizedSalesAmount: number;
  collectedAmount: number;
  avgBookingValue: number;
}

interface SummaryResponse {
  byCurrency: SalesByCurrency[];
  totalPassengers: number;
  newCustomerCount: number;
  repeatCustomerCount: number;
  definitions: Record<string, string>;
}

interface TimeSeriesResponse {
  granularity: "day" | "month";
  currency: string;
  points: { bucket: string; bookingCount: number; salesAmount: number; passengerCount: number }[];
  statusDistribution: Record<BookingStatus, number>;
}

interface TourRow {
  tourId: string;
  tourName: string;
  currency: string;
  bookingCount: number;
  passengerCount: number;
  salesAmount: number;
  cancelledCount: number;
  avgBookingValue: number;
  occupancyRate: number | null;
}

interface CustomerSpendRow {
  customerId: string;
  firstName: string;
  lastName: string;
  email: string;
  bookingCount: number;
  spentInRange: number;
}

interface NewCustomerRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  createdAt: string;
}

interface SourceRow {
  source: string;
  bookingCount: number;
  passengerCount: number;
  salesAmount: number;
}

const SOURCE_LABELS: Record<string, string> = {
  dashboard: "Acente Paneli (Manuel)",
  public_website: "Acente Web Sitesi",
  unknown: "Bilinmiyor",
};

const CUSTOMER_METRICS: { value: string; label: string }[] = [
  { value: "top_spenders", label: "En Çok Harcayan" },
  { value: "most_bookings", label: "En Çok Rezervasyon" },
  { value: "new", label: "Yeni Müşteriler" },
  { value: "repeat", label: "Tekrar Rezervasyon Yapan" },
];

export default function ReportsPage() {
  const { token } = useAuthContext();
  const { billing } = useBilling();
  const reportingLocked = billing?.currentPackage?.features.reporting === false;
  // The advanced requests answer 403 on plans without them; remember that
  // instead of failing the whole page (billing may not have loaded yet).
  const [advancedBlocked, setAdvancedBlocked] = useState(false);

  const [period, setPeriod] = useState<Period>("last30");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [timeseries, setTimeseries] = useState<TimeSeriesResponse | null>(null);
  const [tours, setTours] = useState<{ items: TourRow[]; total: number }>({ items: [], total: 0 });
  const [tourSort, setTourSort] = useState<"bookings" | "sales" | "passengers">("sales");
  const [tourSearchInput, setTourSearchInput] = useState("");
  const [tourSearch, setTourSearch] = useState("");

  const [customerMetric, setCustomerMetric] = useState("top_spenders");
  const [customerRows, setCustomerRows] = useState<(CustomerSpendRow | NewCustomerRow)[]>([]);
  const [sources, setSources] = useState<SourceRow[]>([]);

  const [funnel, setFunnel] = useState<ConversionFunnelDTO | null>(null);
  const [campaignPerformance, setCampaignPerformance] = useState<CampaignPerformanceDTO[]>([]);
  const [tourConversion, setTourConversion] = useState<TourConversionRowDTO[]>([]);
  const [utmSources, setUtmSources] = useState<UtmSourceRowDTO[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const loadIdRef = useRef(0);

  useEffect(() => {
    const handle = setTimeout(() => setTourSearch(tourSearchInput.trim()), 400);
    return () => clearTimeout(handle);
  }, [tourSearchInput]);

  function buildPeriodQuery() {
    const params = new URLSearchParams();
    params.set("period", period);
    if (period === "custom") {
      if (customFrom) params.set("from", customFrom);
      if (customTo) params.set("to", customTo);
    }
    return params;
  }

  useEffect(() => {
    if (!token) return;
    if (period === "custom" && (!customFrom || !customTo)) return;

    const loadId = ++loadIdRef.current;
    setIsLoading(true);
    setLoadError(null);

    const periodParams = buildPeriodQuery();
    const advanced = <T,>(request: Promise<T>): Promise<T | typeof LOCKED> =>
      request.catch((err) => {
        if (err instanceof ApiClientError && err.status === 403) return LOCKED;
        throw err;
      });
    const tourParams = new URLSearchParams(periodParams);
    if (tourSort) tourParams.set("sort", tourSort);
    if (tourSearch) tourParams.set("search", tourSearch);
    const customerParams = new URLSearchParams(periodParams);
    customerParams.set("metric", customerMetric);

    Promise.all([
      apiClient.get<SummaryResponse>(`/reports/summary?${periodParams.toString()}`, token),
      apiClient.get<TimeSeriesResponse>(`/reports/timeseries?${periodParams.toString()}`, token),
      apiClient.get<{ items: TourRow[]; total: number }>(`/reports/tours?${tourParams.toString()}`, token),
      apiClient.get<(CustomerSpendRow | NewCustomerRow)[]>(`/reports/customers?${customerParams.toString()}`, token),
      apiClient.get<SourceRow[]>(`/reports/sources?${periodParams.toString()}`, token),
      advanced(apiClient.get<ConversionFunnelDTO>(`/reports/funnel?${periodParams.toString()}`, token)),
      advanced(apiClient.get<CampaignPerformanceDTO[]>(`/reports/campaign-performance?${periodParams.toString()}`, token)),
      advanced(apiClient.get<TourConversionRowDTO[]>(`/reports/tour-conversion?${periodParams.toString()}`, token)),
      advanced(apiClient.get<UtmSourceRowDTO[]>(`/reports/utm-sources?${periodParams.toString()}`, token)),
    ])
      .then(([summaryData, timeseriesData, toursData, customersData, sourcesData, funnelData, campaignData, tourConvData, utmData]) => {
        if (loadIdRef.current !== loadId) return;
        setSummary(summaryData);
        setTimeseries(timeseriesData);
        setTours(toursData);
        setCustomerRows(customersData);
        setSources(sourcesData);
        const blocked = funnelData === LOCKED;
        setAdvancedBlocked(blocked);
        if (!blocked) {
          setFunnel(funnelData as ConversionFunnelDTO);
          setCampaignPerformance(campaignData as CampaignPerformanceDTO[]);
          setTourConversion(tourConvData as TourConversionRowDTO[]);
          setUtmSources(utmData as UtmSourceRowDTO[]);
        }
      })
      .catch((err) => {
        if (loadIdRef.current !== loadId) return;
        setLoadError(err instanceof ApiClientError ? err.message : "Raporlar yüklenemedi.");
      })
      .finally(() => {
        if (loadIdRef.current === loadId) setIsLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, period, customFrom, customTo, tourSort, tourSearch, customerMetric]);

  function handleExport(type: "sales" | "tours" | "customers" | "sources") {
    if (!token) return;
    const params = buildPeriodQuery();
    params.set("type", type);
    if (type === "customers") params.set("metric", customerMetric);
    apiClient.download(`/reports/export?${params.toString()}`, token, `${type}-raporu.csv`).catch(() => undefined);
  }

  const primaryCurrencyRow = summary?.byCurrency[0] ?? null;
  const currency = primaryCurrencyRow?.currency ?? "TRY";

  return (
    <div className="space-y-6">
      <PageHeader title="Raporlar" subtitle="Gerçek rezervasyon, müşteri ve ciro verilerinden oluşturulan performans raporları." />

      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-white p-4">
        <div className="min-w-[180px]">
          <label htmlFor="report-period" className="mb-1.5 block text-xs font-medium text-dark">
            Dönem
          </label>
          <Select id="report-period" value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
            {PERIOD_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>
        {period === "custom" ? (
          <>
            <div>
              <label htmlFor="report-from" className="mb-1.5 block text-xs font-medium text-dark">
                Başlangıç
              </label>
              <Input id="report-from" type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
            </div>
            <div>
              <label htmlFor="report-to" className="mb-1.5 block text-xs font-medium text-dark">
                Bitiş
              </label>
              <Input id="report-to" type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
            </div>
          </>
        ) : null}
      </div>

      {loadError ? <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{loadError}</div> : null}

      {isLoading && !summary ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : summary ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Oluşturulan Rezervasyon" value={String(primaryCurrencyRow?.createdCount ?? 0)} hint="Dönemde oluşturulan tüm rezervasyonlar, durumdan bağımsız." />
            <StatCard label="Onaylanan Rezervasyon" value={String(primaryCurrencyRow?.confirmedCount ?? 0)} hint="Onaylanmış veya tamamlanmış rezervasyonlar." />
            <StatCard label="İptal Edilen" value={String(primaryCurrencyRow?.cancelledCount ?? 0)} hint="Yalnızca iptal edilenler (red edilenler ayrıca sayılır)." />
            <StatCard label="Toplam Yolcu" value={String(summary.totalPassengers)} hint={summary.definitions.totalPassengers} />
            <StatCard
              label="Gerçekleşen Satış Tutarı"
              value={formatCurrency(primaryCurrencyRow?.realizedSalesAmount ?? 0, currency)}
              hint={summary.definitions.realizedSalesAmount}
            />
            <StatCard
              label="Tahsil Edilen Tutar"
              value={formatCurrency(primaryCurrencyRow?.collectedAmount ?? 0, currency)}
              hint={summary.definitions.collectedAmount}
            />
            <StatCard
              label="Ortalama Rezervasyon Tutarı"
              value={formatCurrency(primaryCurrencyRow?.avgBookingValue ?? 0, currency)}
              hint={summary.definitions.avgBookingValue}
            />
            <StatCard label="Yeni / Tekrar Müşteri" value={`${summary.newCustomerCount} / ${summary.repeatCustomerCount}`} hint={summary.definitions.repeatCustomerCount} />
          </div>

          {summary.byCurrency.length > 1 ? (
            <p className="text-xs text-muted">
              Not: Birden fazla para biriminde rezervasyon tespit edildi — yukarıdaki kartlar {currency} para birimine ait. Diğer para
              birimleri: {summary.byCurrency.slice(1).map((r) => `${r.currency} (${formatCurrency(r.realizedSalesAmount, r.currency)})`).join(", ")}
            </p>
          ) : null}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Satış Trendi</CardTitle>
                <Button variant="outline" size="sm" onClick={() => handleExport("sales")} disabled={reportingLocked} title={reportingLocked ? "CSV dışa aktarma mevcut planınızda yok" : undefined}>
                  <Download className="h-4 w-4" />
                  CSV
                </Button>
              </CardHeader>
              <CardContent>
                {timeseries ? <SalesTimeSeriesChart points={timeseries.points} currency={timeseries.currency} /> : null}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Durum Dağılımı</CardTitle>
              </CardHeader>
              <CardContent>
                {timeseries ? <StatusDistributionChart distribution={timeseries.statusDistribution} /> : null}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Rezervasyon Sayısı</CardTitle>
            </CardHeader>
            <CardContent>{timeseries ? <BookingCountChart points={timeseries.points} /> : null}</CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Tur Performansı</CardTitle>
              <Button variant="outline" size="sm" onClick={() => handleExport("tours")} disabled={reportingLocked} title={reportingLocked ? "CSV dışa aktarma mevcut planınızda yok" : undefined}>
                <Download className="h-4 w-4" />
                CSV
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-[200px] max-w-xs flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input value={tourSearchInput} onChange={(e) => setTourSearchInput(e.target.value)} placeholder="Tur ara" className="pl-9" />
                </div>
                <div className="flex gap-1.5">
                  {(["sales", "bookings", "passengers"] as const).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTourSort(key)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium",
                        tourSort === key ? "border-transparent bg-brand text-white" : "border-border text-muted hover:bg-surface"
                      )}
                    >
                      {key === "sales" ? "Satışa Göre" : key === "bookings" ? "Rezervasyona Göre" : "Yolcuya Göre"}
                    </button>
                  ))}
                </div>
              </div>

              {tours.items.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">Bu dönemde veri yok.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tur</TableHead>
                      <TableHead>Rezervasyon</TableHead>
                      <TableHead>Yolcu</TableHead>
                      <TableHead>Satış Tutarı</TableHead>
                      <TableHead>İptal</TableHead>
                      <TableHead>Ort. Tutar</TableHead>
                      <TableHead>Doluluk</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tours.items.map((row) => (
                      <TableRow key={row.tourId}>
                        <TableCell className="font-medium text-dark">{row.tourName}</TableCell>
                        <TableCell className="text-muted">{row.bookingCount}</TableCell>
                        <TableCell className="text-muted">{row.passengerCount}</TableCell>
                        <TableCell className="text-muted">{formatCurrency(row.salesAmount, row.currency)}</TableCell>
                        <TableCell className="text-muted">{row.cancelledCount}</TableCell>
                        <TableCell className="text-muted">{formatCurrency(row.avgBookingValue, row.currency)}</TableCell>
                        <TableCell className="text-muted">
                          {row.occupancyRate === null ? (
                            <span className="inline-flex items-center gap-1 text-xs">
                              <Info className="h-3 w-3" />
                              Hesaplanamıyor
                            </span>
                          ) : (
                            `${row.occupancyRate}%`
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Müşteri Performansı</CardTitle>
              <Button variant="outline" size="sm" onClick={() => handleExport("customers")} disabled={reportingLocked} title={reportingLocked ? "CSV dışa aktarma mevcut planınızda yok" : undefined}>
                <Download className="h-4 w-4" />
                CSV
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {CUSTOMER_METRICS.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setCustomerMetric(m.value)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium",
                      customerMetric === m.value ? "border-transparent bg-brand text-white" : "border-border text-muted hover:bg-surface"
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {customerRows.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">Bu dönemde veri yok.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Müşteri</TableHead>
                      <TableHead>E-posta</TableHead>
                      {customerMetric === "new" ? (
                        <TableHead>Kayıt Tarihi</TableHead>
                      ) : (
                        <>
                          <TableHead>Rezervasyon</TableHead>
                          <TableHead>Dönem İçi Harcama</TableHead>
                        </>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customerRows.map((row) =>
                      customerMetric === "new" ? (
                        <TableRow key={(row as NewCustomerRow).id}>
                          <TableCell className="font-medium text-dark">
                            {(row as NewCustomerRow).firstName} {(row as NewCustomerRow).lastName}
                          </TableCell>
                          <TableCell className="text-muted">{row.email}</TableCell>
                          <TableCell className="text-muted">{formatDate((row as NewCustomerRow).createdAt)}</TableCell>
                        </TableRow>
                      ) : (
                        <TableRow key={(row as CustomerSpendRow).customerId}>
                          <TableCell className="font-medium text-dark">
                            {(row as CustomerSpendRow).firstName} {(row as CustomerSpendRow).lastName}
                          </TableCell>
                          <TableCell className="text-muted">{row.email}</TableCell>
                          <TableCell className="text-muted">{(row as CustomerSpendRow).bookingCount}</TableCell>
                          <TableCell className="text-muted">{formatCurrency((row as CustomerSpendRow).spentInRange)}</TableCell>
                        </TableRow>
                      )
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Rezervasyon Kaynakları</CardTitle>
              <Button variant="outline" size="sm" onClick={() => handleExport("sources")} disabled={reportingLocked} title={reportingLocked ? "CSV dışa aktarma mevcut planınızda yok" : undefined}>
                <Download className="h-4 w-4" />
                CSV
              </Button>
            </CardHeader>
            <CardContent>
              {sources.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">Bu dönemde veri yok.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kaynak</TableHead>
                      <TableHead>Rezervasyon</TableHead>
                      <TableHead>Yolcu</TableHead>
                      <TableHead>Satış Tutarı</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sources.map((row) => (
                      <TableRow key={row.source}>
                        <TableCell className="font-medium text-dark">{SOURCE_LABELS[row.source] ?? row.source}</TableCell>
                        <TableCell className="text-muted">{row.bookingCount}</TableCell>
                        <TableCell className="text-muted">{row.passengerCount}</TableCell>
                        <TableCell className="text-muted">{formatCurrency(row.salesAmount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <div className="pt-2">
            <h2 className="text-lg font-semibold text-dark">Dönüşüm Analitiği</h2>
            <p className="text-sm text-muted">Site ziyaretinden rezervasyona kadar olan huniyi, kampanya ve kaynak bazlı dönüşümü gösterir.</p>
          </div>

          {advancedBlocked ? (
            <LockedFeature
              title="Gelişmiş raporlar mevcut planınızda yok"
              description="Rezervasyon hunisi, kampanya performansı, tur bazlı dönüşüm ve trafik kaynakları raporları için planınızı yükseltin."
            />
          ) : (
          <>
          <Card>
            <CardHeader>
              <CardTitle>Rezervasyon Hunisi</CardTitle>
            </CardHeader>
            <CardContent>
              {funnel ? (
                <>
                  <div className="space-y-3">
                    {funnel.stages.map((stage, index) => (
                      <div key={stage.type} className="flex items-center gap-4">
                        <div className="w-56 shrink-0 text-sm text-dark">{stage.label}</div>
                        <div className="h-8 flex-1 overflow-hidden rounded-md bg-surface">
                          <div
                            className="flex h-full items-center rounded-md bg-brand px-2 text-xs font-medium text-white"
                            style={{
                              width: `${
                                funnel.stages[0].sessionCount > 0
                                  ? Math.max(4, Math.round((stage.sessionCount / funnel.stages[0].sessionCount) * 100))
                                  : 0
                              }%`,
                            }}
                          >
                            {stage.sessionCount}
                          </div>
                        </div>
                        <div className="w-28 shrink-0 text-right text-xs text-muted">
                          {index > 0
                            ? stage.conversionFromPrevious !== null
                              ? `%${stage.conversionFromPrevious} devam`
                              : "—"
                            : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 flex items-start gap-1.5 text-xs text-muted">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {funnel.windowDescription}
                  </p>
                </>
              ) : (
                <p className="py-6 text-center text-sm text-muted">Bu dönemde veri yok.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Kampanya Performansı</CardTitle>
            </CardHeader>
            <CardContent>
              {campaignPerformance.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">Bu dönemde kampanya etkinliği yok.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kampanya</TableHead>
                      <TableHead>Görüntülenme</TableHead>
                      <TableHead>Tıklama</TableHead>
                      <TableHead>Kampanya Kaynaklı Rezervasyon</TableHead>
                      <TableHead>Kampanya Kaynaklı Satış</TableHead>
                      <TableHead>Verilen İndirim</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {campaignPerformance.map((row) => (
                      <TableRow key={row.campaignId}>
                        <TableCell className="font-medium text-dark">
                          <Link href={`/dashboard/campaigns/${row.campaignId}`} className="text-brand hover:underline">
                            {row.campaignName ?? row.campaignId}
                          </Link>
                        </TableCell>
                        <TableCell className="text-muted">{row.views}</TableCell>
                        <TableCell className="text-muted">{row.clicks}</TableCell>
                        <TableCell className="text-muted">{row.attributedBookings}</TableCell>
                        <TableCell className="text-muted">{formatCurrency(row.attributedSalesAmount)}</TableCell>
                        <TableCell className="text-muted">{formatCurrency(row.totalDiscountGiven)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tur Bazlı Dönüşüm</CardTitle>
            </CardHeader>
            <CardContent>
              {tourConversion.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">Bu dönemde veri yok.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tur</TableHead>
                      <TableHead>Görüntülenme</TableHead>
                      <TableHead>Form Başlangıcı</TableHead>
                      <TableHead>Gönderim</TableHead>
                      <TableHead>Başarılı Rezervasyon</TableHead>
                      <TableHead>Dönüşüm Oranı</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tourConversion.map((row) => (
                      <TableRow key={row.tourId}>
                        <TableCell className="font-medium text-dark">{row.tourName}</TableCell>
                        <TableCell className="text-muted">{row.views}</TableCell>
                        <TableCell className="text-muted">{row.formStarts}</TableCell>
                        <TableCell className="text-muted">{row.submits}</TableCell>
                        <TableCell className="text-muted">{row.successes}</TableCell>
                        <TableCell className="text-muted">{row.conversionRate !== null ? `%${row.conversionRate}` : "Hesaplanamıyor"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Trafik Kaynakları (UTM)</CardTitle>
            </CardHeader>
            <CardContent>
              {utmSources.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">Bu dönemde veri yok.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kaynak</TableHead>
                      <TableHead>Ziyaret</TableHead>
                      <TableHead>Tur Görüntüleme</TableHead>
                      <TableHead>Rezervasyon Başlangıcı</TableHead>
                      <TableHead>Başarılı Rezervasyon</TableHead>
                      <TableHead>Dönüşüm Oranı</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {utmSources.map((row) => (
                      <TableRow key={row.source}>
                        <TableCell className="font-medium text-dark">{row.source}</TableCell>
                        <TableCell className="text-muted">{row.visits}</TableCell>
                        <TableCell className="text-muted">{row.tourViews}</TableCell>
                        <TableCell className="text-muted">{row.bookingStarts}</TableCell>
                        <TableCell className="text-muted">{row.successfulBookings}</TableCell>
                        <TableCell className="text-muted">{row.conversionRate !== null ? `%${row.conversionRate}` : "Hesaplanamıyor"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
          </>
          )}
        </>
      ) : null}
    </div>
  );
}

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <CardContent className="pt-5">
        <p className="flex items-center gap-1 text-xs text-muted" title={hint}>
          {label}
          {hint ? <Info className="h-3 w-3 shrink-0" /> : null}
        </p>
        <p className="mt-1 text-xl font-semibold text-dark">{value}</p>
      </CardContent>
    </Card>
  );
}
