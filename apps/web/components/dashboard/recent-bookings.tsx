import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { RecentBooking } from "@/lib/types";

const statusMap: Record<RecentBooking["status"], { label: string; variant: "success" | "warning" | "neutral" }> = {
  confirmed: { label: "Onaylandı", variant: "success" },
  pending: { label: "Bekliyor", variant: "warning" },
  rejected: { label: "Reddedildi", variant: "neutral" },
  cancelled: { label: "İptal", variant: "neutral" },
  completed: { label: "Tamamlandı", variant: "neutral" },
};

export function RecentBookingsTable({ bookings }: { bookings: RecentBooking[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Referans</TableHead>
          <TableHead>Müşteri</TableHead>
          <TableHead>Tur</TableHead>
          <TableHead>Tarih</TableHead>
          <TableHead>Tutar</TableHead>
          <TableHead>Durum</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {bookings.map((booking) => {
          const status = statusMap[booking.status];
          return (
            <TableRow key={booking.id} className="cursor-pointer">
              <TableCell className="p-0">
                <Link
                  href={`/dashboard/bookings/${booking.id}`}
                  className="block px-4 py-3 font-mono text-xs font-medium text-brand hover:underline"
                >
                  {booking.reference}
                </Link>
              </TableCell>
              <TableCell className="font-medium">{booking.customerName}</TableCell>
              <TableCell className="text-muted">{booking.tourName}</TableCell>
              <TableCell className="text-muted">{formatDate(booking.date)}</TableCell>
              <TableCell>{formatCurrency(booking.amount)}</TableCell>
              <TableCell>
                <Badge variant={status.variant}>{status.label}</Badge>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
