/**
 * Turkey has used a fixed UTC+3 offset with no daylight-saving transitions
 * since 2016, so a hardcoded offset is both correct and avoids pulling in a
 * timezone database just for this. Report periods and task due-date buckets
 * ("bugün", "geçti", "yaklaşan") are computed against this offset so a day
 * boundary lands where a Turkey-based user actually expects midnight, not
 * at UTC midnight.
 */
const TURKEY_OFFSET_MS = 3 * 60 * 60 * 1000;

/** The UTC instant that is 00:00:00 Turkey time on the calendar day
 * containing `date` (interpreted in Turkey time). */
export function turkeyStartOfDay(date: Date): Date {
  const shifted = new Date(date.getTime() + TURKEY_OFFSET_MS);
  const startOfShiftedDayUtc = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
  return new Date(startOfShiftedDayUtc - TURKEY_OFFSET_MS);
}

/** The UTC instant just before 00:00:00 Turkey time on the day *after*
 * `date`'s Turkey-time calendar day — i.e. the inclusive end of that day. */
export function turkeyEndOfDay(date: Date): Date {
  const start = turkeyStartOfDay(date);
  return new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
}

export function turkeyStartOfMonth(date: Date): Date {
  const shifted = new Date(date.getTime() + TURKEY_OFFSET_MS);
  const startOfMonthUtc = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), 1);
  return new Date(startOfMonthUtc - TURKEY_OFFSET_MS);
}

export function turkeyStartOfYear(date: Date): Date {
  const shifted = new Date(date.getTime() + TURKEY_OFFSET_MS);
  const startOfYearUtc = Date.UTC(shifted.getUTCFullYear(), 0, 1);
  return new Date(startOfYearUtc - TURKEY_OFFSET_MS);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/** YYYY-MM-DD for `date`'s Turkey-time calendar day — used as the grouping
 * key for daily report buckets. */
export function turkeyDateKey(date: Date): string {
  const shifted = new Date(date.getTime() + TURKEY_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** YYYY-MM for `date`'s Turkey-time calendar month. */
export function turkeyMonthKey(date: Date): string {
  const shifted = new Date(date.getTime() + TURKEY_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}
