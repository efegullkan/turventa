"use client";

import { useState } from "react";
import Link from "next/link";
import type { BookingStatus } from "@turventa/shared";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { ALLOWED_TRANSITIONS, STATUS_LABELS_TR } from "@/lib/booking-transitions";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { BookingListItem } from "@/lib/types";

interface BookingsTableProps {
  bookings: BookingListItem[];
  onStatusChange: (bookingId: string, status: BookingStatus) => void;
}

export function BookingsTable({ bookings, onStatusChange }: BookingsTableProps) {
  const { token } = useAuthContext();
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<{ id: string; message: string } | null>(null);

  function handleStatusChange(bookingId: string, status: BookingStatus) {
    if (!token) return;
    setRowError(null);
    setUpdatingId(bookingId);

    apiClient
      .patch(`/bookings/${bookingId}`, { status }, token)
      .then(() => onStatusChange(bookingId, status))
      .catch((err) => {
        setRowError({
          id: bookingId,
          message: err instanceof ApiClientError ? err.message : "Durum güncellenemedi.",
        });
      })
      .finally(() => setUpdatingId(null));
  }

  return (
    <div className="space-y-2">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Referans</TableHead>
            <TableHead>Müşteri</TableHead>
            <TableHead>Tur</TableHead>
            <TableHead>Kalkış Tarihi</TableHead>
            <TableHead>Kişi</TableHead>
            <TableHead>Tutar</TableHead>
            <TableHead>Kaynak</TableHead>
            <TableHead>Durum</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {bookings.map((booking) => {
            const nextOptions = ALLOWED_TRANSITIONS[booking.status];
            return (
              <TableRow key={booking.id}>
                <TableCell className="whitespace-nowrap font-mono text-xs">
                  <Link
                    href={`/dashboard/bookings/${booking.id}`}
                    className="text-brand hover:underline"
                  >
                    {booking.reference}
                  </Link>
                </TableCell>
                <TableCell className="font-medium">{booking.customerName}</TableCell>
                <TableCell className="text-muted">{booking.tourName}</TableCell>
                <TableCell className="whitespace-nowrap text-muted">
                  {booking.departureStartDate && booking.departureEndDate
                    ? `${formatDate(booking.departureStartDate)} – ${formatDate(booking.departureEndDate)}`
                    : "—"}
                </TableCell>
                <TableCell className="text-muted">
                  {booking.adultCount !== null ? (
                    <>
                      {booking.adultCount} yetişkin
                      {booking.childCount ? `, ${booking.childCount} çocuk` : ""}
                    </>
                  ) : (
                    booking.participantCount
                  )}
                </TableCell>
                <TableCell>{formatCurrency(booking.totalPrice, booking.currency)}</TableCell>
                <TableCell>
                  {booking.source === "public_website" ? (
                    <Badge variant="default">Web Sitesi</Badge>
                  ) : (
                    <Badge variant="neutral">Panel</Badge>
                  )}
                </TableCell>
                <TableCell>
                  {nextOptions.length === 0 ? (
                    <Badge variant="neutral">{STATUS_LABELS_TR[booking.status]}</Badge>
                  ) : (
                    <Select
                      value={booking.status}
                      disabled={updatingId === booking.id}
                      onChange={(event) =>
                        handleStatusChange(booking.id, event.target.value as BookingStatus)
                      }
                      className="h-9 min-w-[120px] text-xs"
                    >
                      <option value={booking.status}>{STATUS_LABELS_TR[booking.status]}</option>
                      {nextOptions.map((status) => (
                        <option key={status} value={status}>
                          {STATUS_LABELS_TR[status]}
                        </option>
                      ))}
                    </Select>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {rowError ? <p className="text-sm text-rose-600">{rowError.message}</p> : null}
    </div>
  );
}
