import type { DomainSearchResultDTO, DomainStatus } from "@turventa/shared";
import { AppError } from "../utils/app-error";
import { slugify } from "../utils/slugify";

/** The extensions agencies can look up. */
export const SUPPORTED_TLDS = ["com", "org", "net"] as const;

const REQUEST_TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 5 * 60 * 1000;

/** Public RDAP servers of the three registries — real registry data, no API
 * key needed. 404 means nobody has registered the name, 200 means it is taken. */
const RDAP_ENDPOINTS: Record<(typeof SUPPORTED_TLDS)[number], string> = {
  com: "https://rdap.verisign.com/com/v1/domain/",
  net: "https://rdap.verisign.com/net/v1/domain/",
  org: "https://rdap.publicinterestregistry.org/rdap/domain/",
};

const cache = new Map<string, { at: number; result: DomainSearchResultDTO }>();

/** Test hook. */
export function clearDomainSearchCache(): void {
  cache.clear();
}

/**
 * Reduces whatever the user typed to a single valid domain label:
 * "Acenta Bir Turizm" → "acenta-bir-turizm", "acenta1.com" → "acenta1". Turkish
 * letters are transliterated; anything after the first dot is dropped (the
 * extensions are searched for them). Returns null if nothing usable remains.
 */
export function normalizeDomainLabel(input: string): string | null {
  const beforeDot = input.trim().split(".")[0] ?? "";
  const label = slugify(beforeDot).replace(/^-+|-+$/g, "");
  if (label.length < 2 || label.length > 63) return null;
  if (/^..--/.test(label)) return null; // reserved for internationalised names
  return label;
}

async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function checkOne(label: string, tld: (typeof SUPPORTED_TLDS)[number]): Promise<DomainSearchResultDTO> {
  const domain = `${label}.${tld}`;
  const cached = cache.get(domain);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.result;

  try {
    const response = await fetchWithTimeout(`${RDAP_ENDPOINTS[tld]}${encodeURIComponent(domain)}`, {
      headers: { Accept: "application/rdap+json" },
    });
    let status: DomainStatus;
    if (response.status === 404) status = "available";
    else if (response.ok) status = "taken";
    else throw new Error(`RDAP answered ${response.status}`);

    const result: DomainSearchResultDTO = { domain, tld, status };
    cache.set(domain, { at: Date.now(), result });
    return result;
  } catch (err) {
    console.warn(`[domains] lookup failed for ${domain}:`, err instanceof Error ? err.message : err);
    return { domain, tld, status: "unknown" };
  }
}

/** Looks up `<name>.com`, `.org` and `.net` in parallel. One extension failing
 * never fails the rest — it just comes back as "unknown". */
export async function searchDomains(rawName: string): Promise<{ name: string; results: DomainSearchResultDTO[] }> {
  const name = normalizeDomainLabel(rawName);
  if (!name) {
    throw new AppError("Geçerli bir alan adı giriniz (harf, rakam ve tire; en az 2 karakter).", 422);
  }
  const results = await Promise.all(SUPPORTED_TLDS.map((tld) => checkOne(name, tld)));
  return { name, results };
}
