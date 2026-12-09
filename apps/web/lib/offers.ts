import type { OfferDiscountType } from "@turventa/shared";
import { formatCurrency } from "./utils";

/** "%25 indirim" / "Aylık 999 ₺" — what the offer gives, in a few words. */
export function offerHeadline(offer: { discountType: OfferDiscountType; discountValue: number }): string {
  if (offer.discountType === "percent") return `%${offer.discountValue.toLocaleString("tr-TR")} indirim`;
  return offer.discountValue <= 0 ? "Ücretsiz" : `Aylık ${formatCurrency(offer.discountValue, "TRY")}`;
}

/** How long the price lasts after it is taken. */
export function offerDuration(months: number | null): string {
  return months ? `${months} ay boyunca` : "Süresiz";
}
