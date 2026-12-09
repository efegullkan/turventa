import type { DiscountPreviewDTO } from "@turventa/shared";

/** Codes the demo booking form understands (shown on the campaigns page).
 * Evaluated entirely in the browser — nothing is sent anywhere. */
export const DEMO_DISCOUNT_CODES: Record<string, { campaignId: string; campaignName: string; type: "percentage" | "fixed"; value: number; minimum: number }> = {
  KAPADOKYA750: { campaignId: "demo-campaign-kapadokya", campaignName: "Kapadokya Hafta Sonu Fırsatı", type: "fixed", value: 750, minimum: 3000 },
  HOSGELDIN500: { campaignId: "demo-campaign-hosgeldin", campaignName: "Hoş Geldin Fırsatı", type: "fixed", value: 500, minimum: 3000 },
  ERKEN15: { campaignId: "demo-campaign-erken", campaignName: "Erken Rezervasyon Fırsatı", type: "percentage", value: 15, minimum: 0 },
};

export function previewDemoDiscount(code: string, subtotal: number): DiscountPreviewDTO {
  const entry = DEMO_DISCOUNT_CODES[code.trim().toUpperCase()];
  if (!entry) {
    throw new Error("Bu kod geçerli değil. Demo için ERKEN15 veya HOSGELDIN500 kodunu deneyin.");
  }
  if (subtotal < entry.minimum) {
    throw new Error(`Bu kod için minimum tutar ₺${entry.minimum.toLocaleString("tr-TR")}.`);
  }
  const raw = entry.type === "percentage" ? (subtotal * entry.value) / 100 : entry.value;
  const discountAmount = Math.min(Math.round(raw * 100) / 100, subtotal);
  return {
    campaignId: entry.campaignId,
    campaignName: entry.campaignName,
    discountAmount,
    amountBeforeDiscount: subtotal,
    amountAfterDiscount: Math.round((subtotal - discountAmount) * 100) / 100,
  };
}
