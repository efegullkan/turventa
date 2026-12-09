import { cache } from "react";
import type { ApiResponse, PackageDTO } from "@turventa/shared";

/** Server-side data access for TURVENTA's own public pricing page — reads
 * the same packages a platform admin manages at /admin/paketler. Mirrors
 * lib/public-site.ts's fetch-and-cache pattern. */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

async function fetchJson<T>(path: string): Promise<T | null> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { cache: "no-store" });
  } catch {
    return null;
  }
  if (!response.ok) return null;
  const payload = (await response.json()) as ApiResponse<T>;
  return payload.success ? payload.data : null;
}

export const getPublicPackages = cache(async (): Promise<PackageDTO[]> => {
  const packages = await fetchJson<PackageDTO[]>("/public/packages");
  return packages ?? [];
});
