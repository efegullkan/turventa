import { Request, Response } from "express";
import * as bookingsService from "../services/bookings.service";
import { sendSuccess } from "../utils/api-response";
import {
  serializeBooking,
  serializeBookingDetail,
  serializeBookingPayment,
  serializeBookingStatusHistory,
} from "../utils/serializers";
import { toCsv } from "../utils/csv";
import { AppError } from "../utils/app-error";
import type { BookingStatus } from "../models/booking.model";
import { formatDate } from "../utils/format-date";
import { getEffectiveLimits } from "../services/subscriptions.service";

const VALID_STATUSES: BookingStatus[] = ["pending", "confirmed", "rejected", "cancelled", "completed"];
const VALID_PAYMENT_TYPES = ["payment", "refund"] as const;

function parseListFilters(req: Request): bookingsService.BookingListFilters {
  const { search, status, dateFrom, dateTo, departureId } = req.query;
  return {
    search: typeof search === "string" && search.trim() ? search.trim() : undefined,
    status:
      typeof status === "string" && VALID_STATUSES.includes(status as BookingStatus)
        ? (status as BookingStatus)
        : undefined,
    dateFrom: typeof dateFrom === "string" && dateFrom ? dateFrom : undefined,
    dateTo: typeof dateTo === "string" && dateTo ? dateTo : undefined,
    departureId: typeof departureId === "string" && departureId ? departureId : undefined,
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const filters = parseListFilters(req);
  const page = Number(req.query.page) || 1;
  const pageSize = Number(req.query.pageSize) || 20;

  const result = await bookingsService.listBookingsPaginated(req.auth!.acentaId, filters, page, pageSize);
  sendSuccess(res, {
    items: result.items.map(serializeBooking),
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
  });
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const detail = await bookingsService.getBookingDetail(req.auth!.acentaId, req.params.id);
  if (!detail) {
    throw new AppError("Rezervasyon bulunamadı.", 404);
  }
  sendSuccess(res, {
    booking: serializeBookingDetail(detail.booking),
    statusHistory: detail.statusHistory.map(serializeBookingStatusHistory),
    payments: detail.payments.map(serializeBookingPayment),
  });
}

export async function create(req: Request, res: Response): Promise<void> {
  const body = req.body ?? {};

  if (!body.tourId || !body.customerId || !body.departureId) {
    throw new AppError("Tur, kalkış tarihi ve müşteri seçimi zorunludur.", 422);
  }

  const adultCount = Number(body.adultCount);
  const childCount = body.childCount === undefined || body.childCount === null ? 0 : Number(body.childCount);

  const status: BookingStatus = VALID_STATUSES.includes(body.status) ? body.status : "pending";

  const booking = await bookingsService.createBooking(req.auth!.acentaId, {
    tourId: String(body.tourId),
    departureId: String(body.departureId),
    customerId: String(body.customerId),
    adultCount,
    childCount,
    status,
    idempotencyKey:
      typeof body.idempotencyKey === "string" && body.idempotencyKey.trim()
        ? body.idempotencyKey.trim().slice(0, 100)
        : null,
  });

  sendSuccess(res, serializeBooking(booking), 201);
}

export async function updateStatus(req: Request, res: Response): Promise<void> {
  const { status, note } = req.body ?? {};

  if (!VALID_STATUSES.includes(status)) {
    throw new AppError("Geçerli bir durum seçiniz.", 422);
  }

  const booking = await bookingsService.transitionBookingStatus(req.auth!.acentaId, req.params.id, {
    status,
    note: typeof note === "string" && note.trim() ? note.trim().slice(0, 1000) : null,
    userId: req.auth!.sub,
  });
  if (!booking) {
    throw new AppError("Rezervasyon bulunamadı.", 404);
  }

  sendSuccess(res, serializeBooking(booking));
}

export async function addPayment(req: Request, res: Response): Promise<void> {
  const { type, amount, note } = req.body ?? {};

  if (!VALID_PAYMENT_TYPES.includes(type)) {
    throw new AppError("Geçerli bir işlem tipi seçiniz (tahsilat veya iade).", 422);
  }

  const booking = await bookingsService.addBookingPayment(req.auth!.acentaId, req.params.id, {
    type,
    amount: Number(amount),
    note: typeof note === "string" && note.trim() ? note.trim().slice(0, 500) : null,
    userId: req.auth!.sub,
  });
  if (!booking) {
    throw new AppError("Rezervasyon bulunamadı.", 404);
  }

  sendSuccess(res, serializeBooking(booking), 201);
}

const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: "Bekliyor",
  confirmed: "Onaylandı",
  rejected: "Reddedildi",
  cancelled: "İptal Edildi",
  completed: "Tamamlandı",
};

const SOURCE_LABELS: Record<string, string> = {
  dashboard: "Acente Paneli",
  public_website: "Web Sitesi",
};

export async function exportCsv(req: Request, res: Response): Promise<void> {
  const { features } = await getEffectiveLimits(req.auth!.acentaId);
  if (features.reporting === false) {
    throw new AppError("Raporlama/dışa aktarma özelliği mevcut paketinizde yer almıyor.", 403);
  }

  const filters = parseListFilters(req);
  const bookings = await bookingsService.listBookingsForExport(req.auth!.acentaId, filters);

  const headers = [
    "Referans",
    "Müşteri",
    "E-posta",
    "Telefon",
    "Tur",
    "Kalkış Tarihi",
    "Yetişkin",
    "Çocuk",
    "Toplam Tutar",
    "Para Birimi",
    "Tahsil Edilen",
    "Ödeme Durumu",
    "Durum",
    "Kaynak",
    "Oluşturulma Tarihi",
  ];

  const rows = bookings.map((booking) => [
    booking.reference,
    booking.customer ? `${booking.customer.firstName} ${booking.customer.lastName}` : "",
    booking.customer?.email ?? "",
    booking.customer?.phone ?? "",
    booking.tour?.name ?? "",
    booking.departure ? `${formatDate(booking.departure.startDate)} - ${formatDate(booking.departure.endDate)}` : "",
    booking.adultCount ?? "",
    booking.childCount ?? "",
    Number(booking.totalPrice).toFixed(2),
    booking.currency,
    Number(booking.collectedAmount).toFixed(2),
    booking.paymentStatus,
    STATUS_LABELS[booking.status] ?? booking.status,
    SOURCE_LABELS[booking.source] ?? booking.source,
    formatDate(booking.createdAt),
  ]);

  const csv = toCsv(headers, rows);

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="rezervasyonlar-${Date.now()}.csv"`);
  // UTF-8 BOM so Excel on Windows renders Turkish characters correctly.
  res.send("﻿" + csv);
}
