import {
  AdminAgencyListItemDTO,
  AgencyDTO,
  AssetDTO,
  AuditLogDTO,
  BookingDTO,
  BookingPaymentDTO,
  BookingStatusHistoryDTO,
  CustomerActivityDTO,
  CustomerDTO,
  CustomerTaskDTO,
  PackageDTO,
  SubscriptionDTO,
  SubscriptionOfferDTO,
  SuperAdminDTO,
  TourDepartureDTO,
  TourDTO,
  UserDTO,
  WebsiteNavItemDTO,
  WebsitePageMetaDTO,
  WebsiteSectionDTO,
} from "@turventa/shared";
import { effectivePermissions } from "./permissions";
import { Agency } from "../models/agency.model";
import { User } from "../models/user.model";
import { Tour } from "../models/tour.model";
import { TourCategory } from "../models/tour-category.model";
import { TourDeparture } from "../models/tour-departure.model";
import { Customer } from "../models/customer.model";
import { Campaign } from "../models/campaign.model";
import { DiscountCode } from "../models/discount-code.model";
import { CustomerActivity } from "../models/customer-activity.model";
import { CustomerTask } from "../models/customer-task.model";
import { Booking } from "../models/booking.model";
import { BookingStatusHistory } from "../models/booking-status-history.model";
import { BookingPayment } from "../models/booking-payment.model";
import { Package } from "../models/package.model";
import { Subscription } from "../models/subscription.model";
import { GrantedOffer, priceFor } from "./offer-pricing";
import { SuperAdmin } from "../models/super-admin.model";
import { AuditLog } from "../models/audit-log.model";
import { WebsiteSection } from "../models/website-section.model";
import { WebsiteNavItem } from "../models/website-nav-item.model";
import { WebsitePageMeta } from "../models/website-page-meta.model";
import { Asset } from "../models/asset.model";
import type { TourDepartureWithAvailability } from "../services/tour-departures.service";

export function serializeAgency(agency: Agency): AgencyDTO {
  return {
    id: agency.id,
    name: agency.name,
    slug: agency.slug,
    logoUrl: agency.logoUrl,
    primaryColor: agency.primaryColor,
    secondaryColor: agency.secondaryColor,
    description: agency.description,
    phone: agency.phone,
    email: agency.email,
    address: agency.address,
    city: agency.city,
    instagramUrl: agency.instagramUrl,
    facebookUrl: agency.facebookUrl,
    websiteUrl: agency.websiteUrl,
    createdAt: agency.createdAt.toISOString(),
    updatedAt: agency.updatedAt.toISOString(),
  };
}

export function serializeOnboardingStatus(agency: Agency): { step: number; completed: boolean } {
  return { step: agency.onboardingStep, completed: agency.onboardingCompletedAt !== null };
}

/** Admin-only view of an agency — adds the platform-controlled status fields
 * that the regular serializeAgency() (used by the public site and the
 * agency's own settings page) deliberately leaves out. */
export function serializeAdminAgency(
  agency: Agency
): AgencyDTO & { status: Agency["status"]; suspendedAt: string | null; suspendedReason: string | null } {
  return {
    ...serializeAgency(agency),
    status: agency.status,
    suspendedAt: agency.suspendedAt ? agency.suspendedAt.toISOString() : null,
    suspendedReason: agency.suspendedReason,
  };
}

export function serializeUser(user: User): UserDTO {
  return {
    id: user.id,
    acentaId: user.acentaId,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    permissions: effectivePermissions(user),
    isActive: user.isActive,
    emailVerified: user.emailVerifiedAt !== null,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export function serializeTour(tour: Tour): TourDTO {
  const category = (tour as Tour & { category?: TourCategory | null }).category;
  return {
    id: tour.id,
    acentaId: tour.acentaId,
    name: tour.name,
    slug: tour.slug,
    shortDescription: tour.shortDescription,
    description: tour.description,
    location: tour.location,
    categoryId: tour.categoryId,
    category: category?.name ?? "",
    pricePerPerson: Number(tour.pricePerPerson),
    currency: tour.currency,
    durationDays: tour.durationDays,
    durationNights: tour.durationNights,
    capacity: tour.capacity,
    startDate: tour.startDate,
    endDate: tour.endDate,
    coverImageUrl: tour.coverImageUrl,
    galleryImages: tour.galleryImages,
    included: tour.included,
    excluded: tour.excluded,
    itinerary: tour.itinerary,
    importantInfo: tour.importantInfo,
    status: tour.status,
    createdAt: tour.createdAt.toISOString(),
    updatedAt: tour.updatedAt.toISOString(),
  };
}

export function serializeCustomer(customer: Customer): CustomerDTO {
  return {
    id: customer.id,
    acentaId: customer.acentaId,
    firstName: customer.firstName,
    lastName: customer.lastName,
    email: customer.email,
    phone: customer.phone,
    city: customer.city,
    source: customer.source,
    tags: customer.tags,
    createdAt: customer.createdAt.toISOString(),
    updatedAt: customer.updatedAt.toISOString(),
  };
}

export function serializeCustomerActivity(
  activity: CustomerActivity & { createdBy?: User | null }
): CustomerActivityDTO {
  return {
    id: activity.id,
    customerId: activity.customerId,
    kind: activity.kind,
    type: activity.type,
    title: activity.title,
    description: activity.description,
    eventAt: activity.eventAt.toISOString(),
    createdByUserId: activity.createdByUserId,
    createdByName: activity.createdBy ? `${activity.createdBy.firstName} ${activity.createdBy.lastName}` : null,
    createdAt: activity.createdAt.toISOString(),
  };
}

export function serializeCustomerTask(
  task: CustomerTask & { customer?: Customer | null }
): CustomerTaskDTO {
  return {
    id: task.id,
    customerId: task.customerId,
    customerName: task.customer ? `${task.customer.firstName} ${task.customer.lastName}` : undefined,
    title: task.title,
    description: task.description,
    dueAt: task.dueAt.toISOString(),
    priority: task.priority,
    status: task.status,
    createdByUserId: task.createdByUserId,
    completedAt: task.completedAt ? task.completedAt.toISOString() : null,
    createdAt: task.createdAt.toISOString(),
  };
}

/** Dashboard view — full departure record plus live availability. */
export function serializeTourDeparture(departure: TourDepartureWithAvailability): TourDepartureDTO {
  return {
    id: departure.id,
    tourId: departure.tourId,
    startDate: departure.startDate,
    endDate: departure.endDate,
    capacity: departure.capacity,
    adultPrice: Number(departure.adultPrice),
    childPrice: Number(departure.childPrice),
    status: departure.status,
    meetingPoint: departure.meetingPoint,
    bookedCount: departure.bookedCount,
    remainingCapacity: departure.remainingCapacity,
    createdAt: departure.createdAt.toISOString(),
    updatedAt: departure.updatedAt.toISOString(),
  };
}

export interface BookingListItemDTO extends BookingDTO {
  tourName: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  departureStartDate: string | null;
  departureEndDate: string | null;
  remainingAmount: number;
}

export function serializeBooking(
  booking: Booking & { tour?: Tour | null; customer?: Customer | null; departure?: TourDeparture | null }
): BookingListItemDTO {
  const totalPrice = Number(booking.totalPrice);
  const collectedAmount = Number(booking.collectedAmount);

  return {
    id: booking.id,
    acentaId: booking.acentaId,
    tourId: booking.tourId,
    departureId: booking.departureId,
    customerId: booking.customerId,
    status: booking.status,
    participantCount: booking.participantCount,
    adultCount: booking.adultCount,
    childCount: booking.childCount,
    adultPriceSnapshot: booking.adultPriceSnapshot === null ? null : Number(booking.adultPriceSnapshot),
    childPriceSnapshot: booking.childPriceSnapshot === null ? null : Number(booking.childPriceSnapshot),
    totalPrice,
    currency: booking.currency,
    reference: booking.reference,
    source: booking.source,
    notes: booking.notes,
    paymentStatus: booking.paymentStatus,
    collectedAmount,
    discountAmount: Number(booking.discountAmount ?? 0),
    campaignId: booking.campaignId,
    discountCodeId: booking.discountCodeId,
    remainingAmount: Math.max(0, Math.round((totalPrice - collectedAmount) * 100) / 100),
    tourName: booking.tour?.name ?? "—",
    customerName: booking.customer ? `${booking.customer.firstName} ${booking.customer.lastName}` : "—",
    customerEmail: booking.customer?.email ?? null,
    customerPhone: booking.customer?.phone ?? null,
    departureStartDate: booking.departure?.startDate ?? null,
    departureEndDate: booking.departure?.endDate ?? null,
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
  };
}

export interface BookingDepartureSummaryDTO {
  id: string;
  startDate: string;
  endDate: string;
  adultPrice: number;
  childPrice: number;
  status: TourDepartureDTO["status"];
}

export interface BookingDetailDTO extends BookingListItemDTO {
  tour: TourDTO | null;
  customer: CustomerDTO | null;
  departure: BookingDepartureSummaryDTO | null;
  campaignName: string | null;
  discountCodeLabel: string | null;
}

/** Unlike serializeTourDeparture (dashboard departure-management view), this
 * doesn't compute live booked/remaining capacity — a booking detail page
 * only needs to show which dates this booking itself was made against. */
function serializeBookingDeparture(departure: TourDeparture): BookingDepartureSummaryDTO {
  return {
    id: departure.id,
    startDate: departure.startDate,
    endDate: departure.endDate,
    adultPrice: Number(departure.adultPrice),
    childPrice: Number(departure.childPrice),
    status: departure.status,
  };
}

export function serializeBookingDetail(
  booking: Booking & {
    tour?: Tour | null;
    customer?: Customer | null;
    departure?: TourDeparture | null;
    campaign?: Campaign | null;
    discountCode?: DiscountCode | null;
  }
): BookingDetailDTO {
  return {
    ...serializeBooking(booking),
    tour: booking.tour ? serializeTour(booking.tour) : null,
    customer: booking.customer ? serializeCustomer(booking.customer) : null,
    departure: booking.departure ? serializeBookingDeparture(booking.departure) : null,
    campaignName: booking.campaign?.name ?? null,
    discountCodeLabel: booking.discountCode?.code ?? null,
  };
}

export function serializeBookingStatusHistory(entry: BookingStatusHistory): BookingStatusHistoryDTO {
  return {
    id: entry.id,
    bookingId: entry.bookingId,
    fromStatus: entry.fromStatus,
    toStatus: entry.toStatus,
    note: entry.note,
    createdAt: entry.createdAt.toISOString(),
  };
}

export function serializeBookingPayment(payment: BookingPayment): BookingPaymentDTO {
  return {
    id: payment.id,
    bookingId: payment.bookingId,
    type: payment.type,
    amount: Number(payment.amount),
    note: payment.note,
    createdAt: payment.createdAt.toISOString(),
  };
}

export interface PublicBookingConfirmationDTO {
  reference: string;
  tourName: string;
  participantCount: number;
  adultCount: number | null;
  childCount: number | null;
  /** The pre-discount subtotal — always totalPrice + discountAmount, never
   * stored separately (see migration 41's comment on bookings.discount_amount). */
  amountBeforeDiscount: number;
  discountAmount: number;
  totalPrice: number;
  currency: string;
  status: BookingDTO["status"];
  departureStartDate: string | null;
  departureEndDate: string | null;
}

/** Minimal confirmation payload for the public booking endpoint — intentionally omits
 * internal ids (acentaId, customerId), agency-internal notes, status history and
 * payment records, since this response goes to an unauthenticated caller. */
export function serializePublicBookingConfirmation(
  booking: Booking & { tour?: Tour | null; departure?: TourDeparture | null }
): PublicBookingConfirmationDTO {
  const discountAmount = Number(booking.discountAmount ?? 0);
  const totalPrice = Number(booking.totalPrice);
  return {
    reference: booking.reference,
    tourName: booking.tour?.name ?? "—",
    participantCount: booking.participantCount,
    adultCount: booking.adultCount,
    childCount: booking.childCount,
    amountBeforeDiscount: Math.round((totalPrice + discountAmount) * 100) / 100,
    discountAmount,
    totalPrice,
    currency: booking.currency,
    status: booking.status,
    departureStartDate: booking.departure?.startDate ?? null,
    departureEndDate: booking.departure?.endDate ?? null,
  };
}

export interface PublicBookingLookupDTO extends PublicBookingConfirmationDTO {
  tourLocation: string;
  tourCoverImageUrl: string | null;
  createdAt: string;
}

/** "Rezervasyonlarım" lookup response — tour details for context, but still
 * no customer PII, no internal ids, and no agency-internal notes/history/
 * payment records, since the reference alone authorizes this. */
export function serializePublicBookingLookup(
  booking: Booking & { tour?: Tour | null; departure?: TourDeparture | null }
): PublicBookingLookupDTO {
  return {
    ...serializePublicBookingConfirmation(booking),
    tourLocation: booking.tour?.location ?? "—",
    tourCoverImageUrl: booking.tour?.coverImageUrl ?? null,
    createdAt: booking.createdAt.toISOString(),
  };
}

export function serializePackage(pkg: Package): PackageDTO {
  return {
    id: pkg.id,
    name: pkg.name,
    description: pkg.description,
    monthlyPrice: Number(pkg.monthlyPrice),
    yearlyPrice: Number(pkg.yearlyPrice),
    currency: pkg.currency,
    maxTours: pkg.maxTours,
    maxUsers: pkg.maxUsers,
    maxCampaigns: pkg.maxCampaigns,
    maxBlogPosts: pkg.maxBlogPosts,
    maxStorageMb: pkg.maxStorageMb,
    customDomainEnabled: pkg.customDomainEnabled,
    features: pkg.features ?? {},
    isActive: pkg.isActive,
    createdAt: pkg.createdAt.toISOString(),
    updatedAt: pkg.updatedAt.toISOString(),
  };
}

/** The special price the subscription holds, if it still counts. */
export function serializeSubscriptionOffer(subscription: Subscription): SubscriptionOfferDTO | null {
  const offer = grantedOfferOf(subscription);
  // An offer past its end date no longer changes any price, so it isn't shown.
  if (!offer || (offer.endsAt && offer.endsAt.getTime() <= Date.now())) return null;
  return {
    name: offer.name,
    discountType: offer.discountType,
    discountValue: offer.discountValue,
    packageId: offer.packageId,
    endsAt: offer.endsAt ? offer.endsAt.toISOString() : null,
  };
}

/** What the agency pays per month on its own plan, offer included. */
export function effectiveMonthlyPriceOf(subscription: Subscription, pkg: Package | null | undefined): number | null {
  if (!pkg) return null;
  return priceFor(Number(pkg.monthlyPrice), pkg.id, grantedOfferOf(subscription));
}

export function grantedOfferOf(subscription: Subscription): GrantedOffer | null {
  if (!subscription.offerName || !subscription.offerDiscountType || subscription.offerDiscountValue === null) return null;
  return {
    name: subscription.offerName,
    discountType: subscription.offerDiscountType,
    discountValue: subscription.offerDiscountValue,
    packageId: subscription.offerPackageId,
    endsAt: subscription.offerEndsAt,
  };
}

export function serializeSubscription(
  subscription: Subscription & { package?: Package | null }
): SubscriptionDTO {
  return {
    id: subscription.id,
    acentaId: subscription.acentaId,
    status: subscription.status,
    trialStartsAt: subscription.trialStartsAt ? subscription.trialStartsAt.toISOString() : null,
    trialEndsAt: subscription.trialEndsAt ? subscription.trialEndsAt.toISOString() : null,
    currentPeriodStart: subscription.currentPeriodStart
      ? subscription.currentPeriodStart.toISOString()
      : null,
    currentPeriodEnd: subscription.currentPeriodEnd ? subscription.currentPeriodEnd.toISOString() : null,
    cancelledAt: subscription.cancelledAt ? subscription.cancelledAt.toISOString() : null,
    cancelReason: subscription.cancelReason,
    package: subscription.package ? serializePackage(subscription.package) : null,
    offer: serializeSubscriptionOffer(subscription),
    effectiveMonthlyPrice: effectiveMonthlyPriceOf(subscription, subscription.package),
    createdAt: subscription.createdAt.toISOString(),
    updatedAt: subscription.updatedAt.toISOString(),
  };
}

export function serializeSuperAdmin(admin: SuperAdmin): SuperAdminDTO {
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    createdAt: admin.createdAt.toISOString(),
  };
}

export function serializeAuditLog(entry: AuditLog): AuditLogDTO {
  return {
    id: entry.id,
    adminName: entry.adminName,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    reason: entry.reason,
    changes: entry.changes,
    createdAt: entry.createdAt.toISOString(),
  };
}

export function serializeAdminAgencyListItem(
  agency: Agency & { subscription?: (Subscription & { package?: Package | null }) | null }
): AdminAgencyListItemDTO {
  return {
    id: agency.id,
    name: agency.name,
    slug: agency.slug,
    email: agency.email,
    status: agency.status,
    onboardingCompleted: agency.onboardingCompletedAt !== null,
    createdAt: agency.createdAt.toISOString(),
    subscriptionStatus: agency.subscription?.status ?? null,
    packageId: agency.subscription?.packageId ?? null,
    packageName: agency.subscription?.package?.name ?? null,
    subscriptionEndsAt: subscriptionEnd(agency.subscription)?.toISOString() ?? null,
  };
}

function subscriptionEnd(subscription: Subscription | null | undefined): Date | null {
  if (!subscription) return null;
  return (subscription.status === "trial" ? subscription.trialEndsAt : subscription.currentPeriodEnd) ?? null;
}

export function serializeWebsiteSection(section: WebsiteSection): WebsiteSectionDTO {
  return {
    id: section.id,
    type: section.type,
    position: section.position,
    isVisible: section.isVisible,
    config: section.config as never,
    createdAt: section.createdAt.toISOString(),
    updatedAt: section.updatedAt.toISOString(),
  };
}

export function serializeWebsiteNavItem(item: WebsiteNavItem): WebsiteNavItemDTO {
  return {
    id: item.id,
    label: item.label,
    kind: item.kind,
    target: item.target,
    position: item.position,
    isVisible: item.isVisible,
    isSystem: item.isSystem,
  };
}

export function serializeWebsitePageMeta(meta: WebsitePageMeta): WebsitePageMetaDTO {
  return {
    pageType: meta.pageType,
    seoTitle: meta.seoTitle,
    seoDescription: meta.seoDescription,
  };
}

export function serializeAsset(asset: Asset & { usageCount?: number }): AssetDTO {
  return {
    id: asset.id,
    url: asset.url,
    altText: asset.altText,
    fileName: asset.fileName,
    sizeBytes: asset.sizeBytes,
    usageCount: asset.usageCount ?? 0,
    createdAt: asset.createdAt.toISOString(),
  };
}
