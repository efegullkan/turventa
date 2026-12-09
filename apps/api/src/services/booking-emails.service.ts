import { Agency, Customer, Tour, TourDeparture, User } from "../models";
import type { BookingStatus } from "../models/booking.model";
import { env } from "../config/env";
import { formatDate } from "../utils/format-date";
import {
  bookingReceivedForCustomer,
  bookingRequestForAgency,
  bookingStatusForCustomer,
  type BookingMailData,
} from "../utils/email-templates";
import { sendMailSafely } from "./mailer.service";

interface BookingLike {
  id: string;
  reference: string;
  participantCount: number;
  totalPrice: number | string;
  currency: string;
  status: BookingStatus;
  source: string;
  tour?: Pick<Tour, "name"> | null;
  customer?: Pick<Customer, "firstName" | "lastName" | "email"> | null;
  departure?: Pick<TourDeparture, "startDate" | "endDate"> | null;
}

function formatMoney(amount: number | string, currency: string): string {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(amount));
}

function departureLabel(departure: BookingLike["departure"]): string | null {
  if (!departure) return null;
  return departure.endDate && departure.endDate !== departure.startDate
    ? `${formatDate(departure.startDate)} – ${formatDate(departure.endDate)}`
    : formatDate(departure.startDate);
}

function buildMailData(agency: Agency, booking: BookingLike): BookingMailData {
  const customer = booking.customer;
  return {
    agencyName: agency.name,
    agencyPhone: agency.phone,
    agencyEmail: agency.email,
    tourName: booking.tour?.name ?? "Tur",
    reference: booking.reference,
    departureLabel: departureLabel(booking.departure),
    participantCount: booking.participantCount,
    totalPrice: formatMoney(booking.totalPrice, booking.currency),
    customerName: customer ? `${customer.firstName} ${customer.lastName}`.trim() : "Müşteri",
    customerEmail: customer?.email ?? null,
    lookupUrl: `${env.webUrl}/agency/${agency.slug}/rezervasyon/${booking.reference}`,
    dashboardUrl: `${env.webUrl}/dashboard/bookings/${booking.id}`,
  };
}

/** The people who should hear about a new request: the agency's main
 * manager(s), plus the agency's public contact address when it differs. */
async function agencyRecipients(agency: Agency): Promise<string[]> {
  const owners = await User.findAll({ where: { acentaId: agency.id, role: "admin", isActive: true }, attributes: ["email"] });
  const addresses = new Set(owners.map((owner) => owner.email.toLowerCase()));
  if (agency.email) addresses.add(agency.email.toLowerCase());
  return [...addresses];
}

/** A new request from the public site: acknowledge it to the customer and
 * tell the agency. Every failure is swallowed — the booking already exists. */
export async function sendBookingRequestEmails(agency: Agency, booking: BookingLike): Promise<void> {
  try {
    const data = buildMailData(agency, booking);
    const recipients = await agencyRecipients(agency);
    if (recipients.length > 0) await sendMailSafely(bookingRequestForAgency(recipients, data));
    if (data.customerEmail) await sendMailSafely(bookingReceivedForCustomer(data.customerEmail, data));
  } catch (err) {
    console.error("[mail] booking request emails failed:", err instanceof Error ? err.message : err);
  }
}

/** Tells a customer who booked through the public site when the agency
 * confirms, cancels or rejects. Bookings the agency entered itself (by phone,
 * at the desk) stay silent — the agency already spoke to that customer. */
export async function sendBookingStatusEmail(acentaId: string, booking: BookingLike): Promise<void> {
  try {
    if (booking.source !== "public_website") return;
    if (booking.status !== "confirmed" && booking.status !== "cancelled" && booking.status !== "rejected") return;
    const to = booking.customer?.email;
    if (!to) return;
    const agency = await Agency.findByPk(acentaId);
    if (!agency) return;
    await sendMailSafely(bookingStatusForCustomer(to, buildMailData(agency, booking), booking.status));
  } catch (err) {
    console.error("[mail] booking status email failed:", err instanceof Error ? err.message : err);
  }
}
