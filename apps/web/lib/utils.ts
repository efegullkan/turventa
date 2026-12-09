import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number, currency = "TRY"): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** "3 Gün 2 Gece" — the standard way agencies advertise a trip's length.
 * Falls back to just the day count for a 0-night day trip. */
export function formatTourDuration(days: number, nights: number): string {
  if (nights <= 0) return `${days} Gün`;
  return `${days} Gün ${nights} Gece`;
}

/** Best-effort normalization of a Turkish phone number into the digits-only,
 * country-code-prefixed format wa.me requires. Returns null when the result
 * doesn't look like a real 10-digit Turkish number, so callers can fall back
 * to a plain `tel:` link instead of a broken wa.me one. */
export function toWhatsAppDigits(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("90") ? digits.slice(2) : digits.startsWith("0") ? digits.slice(1) : digits;
  if (local.length !== 10) return null;
  return `90${local}`;
}

/** "512 KB", "3,4 MB": a file or storage size for people. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toLocaleString("tr-TR", { maximumFractionDigits: value >= 100 ? 0 : 1 })} ${units[unit]}`;
}

/** A plan's storage allowance (stored in MB): "500 MB", "2 GB", "Sınırsız". */
export function formatStorageMb(mb: number | null): string {
  if (mb === null) return "Sınırsız";
  if (mb >= 1024 && mb % 1024 === 0) return `${mb / 1024} GB`;
  return `${mb.toLocaleString("tr-TR")} MB`;
}
