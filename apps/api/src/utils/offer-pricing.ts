import type { OfferDiscountType } from "../models/plan-offer.model";

/** The offer as copied onto a subscription when it was taken. */
export interface GrantedOffer {
  name: string;
  discountType: OfferDiscountType;
  discountValue: number;
  /** NULL = on any plan. */
  packageId: string | null;
  /** NULL = no end. */
  endsAt: Date | null;
}

/** What `listPrice` becomes under a discount, rounded to whole liras and never below zero. */
export function applyDiscount(listPrice: number, discountType: OfferDiscountType, discountValue: number): number {
  const discounted = discountType === "percent" ? listPrice * (1 - discountValue / 100) : discountValue;
  return Math.max(0, Math.round(discounted));
}

/** Does the offer still count, and does it apply to this plan? */
export function offerAppliesTo(offer: GrantedOffer | null, packageId: string, now = new Date()): boolean {
  if (!offer) return false;
  if (offer.endsAt && offer.endsAt.getTime() <= now.getTime()) return false;
  return offer.packageId === null || offer.packageId === packageId;
}

/** The monthly price a plan costs this agency, honouring the offer if it applies. */
export function priceFor(listPrice: number, packageId: string, offer: GrantedOffer | null, now = new Date()): number {
  return offerAppliesTo(offer, packageId, now) && offer ? applyDiscount(listPrice, offer.discountType, offer.discountValue) : listPrice;
}

/** The month arithmetic the offer duration uses (calendar months, like a subscription period). */
export function addMonths(from: Date, months: number): Date {
  const result = new Date(from);
  result.setMonth(result.getMonth() + months);
  return result;
}
