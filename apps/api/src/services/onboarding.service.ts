import { Agency } from "../models";
import { AppError } from "../utils/app-error";
import { slugify } from "../utils/slugify";
import { generateUniqueAgencySlug, isReservedSlug, isSlugTaken } from "./agencies.service";

export interface OnboardingStatus {
  step: number;
  completed: boolean;
}

function toStatus(agency: Agency): OnboardingStatus {
  return { step: agency.onboardingStep, completed: agency.onboardingCompletedAt !== null };
}

async function loadOwnAgency(acentaId: string): Promise<Agency> {
  const agency = await Agency.findByPk(acentaId);
  if (!agency) {
    throw new AppError("Acente bulunamadı.", 404);
  }
  return agency;
}

/** Only ever moves the step forward — re-submitting an earlier step (e.g.
 * going back to edit business info after reaching step 4) never regresses
 * progress that's already further along. */
function advance(agency: Agency, atLeast: number): void {
  agency.onboardingStep = Math.max(agency.onboardingStep, atLeast);
}

export async function getStatus(acentaId: string): Promise<OnboardingStatus> {
  const agency = await loadOwnAgency(acentaId);
  return toStatus(agency);
}

export interface BusinessInfoInput {
  name: string;
  description: string;
  phone: string;
  email: string;
  city: string;
  address: string | null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function saveBusinessInfo(
  acentaId: string,
  input: BusinessInfoInput
): Promise<OnboardingStatus> {
  if (!input.name.trim() || !input.description.trim() || !input.phone.trim() || !input.city.trim()) {
    throw new AppError("Acente adı, açıklama, telefon ve şehir zorunludur.", 422);
  }
  if (!EMAIL_PATTERN.test(input.email)) {
    throw new AppError("Geçerli bir e-posta adresi giriniz.", 422);
  }

  const agency = await loadOwnAgency(acentaId);
  agency.name = input.name.trim();
  agency.description = input.description.trim();
  agency.phone = input.phone.trim();
  agency.email = input.email.trim();
  agency.city = input.city.trim();
  agency.address = input.address?.trim() || null;
  advance(agency, 2);
  await agency.save();

  return toStatus(agency);
}

export interface BrandingInput {
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
}

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export async function saveBranding(acentaId: string, input: BrandingInput): Promise<OnboardingStatus> {
  if (!HEX_COLOR_PATTERN.test(input.primaryColor) || !HEX_COLOR_PATTERN.test(input.secondaryColor)) {
    throw new AppError("Renkler #RRGGBB formatında olmalıdır.", 422);
  }

  const agency = await loadOwnAgency(acentaId);
  agency.logoUrl = input.logoUrl;
  agency.primaryColor = input.primaryColor;
  agency.secondaryColor = input.secondaryColor;
  advance(agency, 3);
  await agency.save();

  return toStatus(agency);
}

export interface SlugCheckResult {
  normalized: string;
  available: boolean;
  reason: "reserved" | "taken" | null;
  suggestion: string | null;
}

/** Read-only check used for live validation as the user types, before they submit. */
export async function checkSlugAvailability(
  acentaId: string,
  rawSlug: string
): Promise<SlugCheckResult> {
  const normalized = slugify(rawSlug);

  if (!normalized) {
    return { normalized, available: false, reason: null, suggestion: null };
  }
  if (isReservedSlug(normalized)) {
    return { normalized, available: false, reason: "reserved", suggestion: null };
  }
  const taken = await isSlugTaken(normalized, acentaId);
  if (!taken) {
    return { normalized, available: true, reason: null, suggestion: null };
  }

  const suggestion = await generateUniqueAgencySlug(normalized, acentaId);
  return { normalized, available: false, reason: "taken", suggestion };
}

export async function saveSlug(acentaId: string, rawSlug: string): Promise<OnboardingStatus> {
  const check = await checkSlugAvailability(acentaId, rawSlug);
  if (!check.normalized) {
    throw new AppError("Geçerli bir web sitesi adresi giriniz.", 422);
  }
  if (check.reason === "reserved") {
    throw new AppError("Bu adres sistem tarafından ayrılmıştır, lütfen başka bir adres seçin.", 422);
  }
  if (check.reason === "taken") {
    throw new AppError(
      `Bu adres başka bir acente tarafından kullanılıyor. Önerilen: ${check.suggestion}`,
      409
    );
  }

  const agency = await loadOwnAgency(acentaId);
  agency.slug = check.normalized;
  advance(agency, 4);

  try {
    await agency.save();
  } catch (err) {
    // Last-resort guard against a race between the availability check above
    // and this save — the DB's own unique constraint is the real backstop.
    if (err instanceof Error && err.name === "SequelizeUniqueConstraintError") {
      throw new AppError("Bu adres az önce başka bir acente tarafından alındı, lütfen tekrar deneyin.", 409);
    }
    throw err;
  }

  return toStatus(agency);
}

/** Called once after the "first tour" step, whether the agency created a
 * tour (via the existing POST /tours endpoint) or chose to skip it — this
 * endpoint only ever advances the wizard, it never touches tour data. */
export async function completeTourStep(acentaId: string): Promise<OnboardingStatus> {
  const agency = await loadOwnAgency(acentaId);
  advance(agency, 5);
  await agency.save();
  return toStatus(agency);
}

export async function completeOnboarding(acentaId: string): Promise<OnboardingStatus> {
  const agency = await loadOwnAgency(acentaId);

  const missing: string[] = [];
  if (!agency.name.trim()) missing.push("acente adı");
  if (!agency.description?.trim()) missing.push("açıklama");
  if (!agency.phone?.trim()) missing.push("telefon");
  if (!agency.email?.trim()) missing.push("e-posta");
  if (!agency.city?.trim()) missing.push("şehir");
  if (!agency.slug.trim()) missing.push("web sitesi adresi");

  if (missing.length > 0) {
    throw new AppError(`Yayınlamadan önce tamamlanmalı: ${missing.join(", ")}.`, 422);
  }

  agency.onboardingStep = 5;
  agency.onboardingCompletedAt = new Date();
  await agency.save();

  return toStatus(agency);
}
