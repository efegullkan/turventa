/**
 * Minor-unit (cents/kuruş) helpers for money math. Sequelize returns
 * DECIMAL columns as strings specifically to avoid floating-point drift;
 * doing `Number(a) * b + Number(c) * d` directly in JS throws that
 * precision away. Converting to integer minor units first, summing there,
 * then converting back once at the end keeps the result exact.
 */

export function toMinorUnits(amount: number | string): number {
  return Math.round(Number(amount) * 100);
}

export function fromMinorUnits(minorUnits: number): number {
  return Math.round(minorUnits) / 100;
}

/** adultCount × adultPrice + childCount × childPrice, computed in integer cents. */
export function computeTotalPrice(
  adultPrice: number | string,
  childPrice: number | string,
  adultCount: number,
  childCount: number
): number {
  const totalMinorUnits = toMinorUnits(adultPrice) * adultCount + toMinorUnits(childPrice) * childCount;
  return fromMinorUnits(totalMinorUnits);
}
