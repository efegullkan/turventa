import rateLimit, { type Options } from "express-rate-limit";
import { env } from "../config/env";
import { sendError } from "../utils/api-response";

const PUBLIC_BOOKING_WINDOW_MS = 15 * 60 * 1000;
// The real production quota. The automated test suite exercises many
// functional scenarios against this same route in one run, so it would trip
// this immediately — the limiter's actual throttling behavior is instead
// verified in isolation (src/__tests__/rate-limit.test.ts) against a
// deliberately low limit via `createPublicBookingRateLimiter`.
const PUBLIC_BOOKING_LIMIT = env.nodeEnv === "test" ? 1000 : 8;

/** Throttles the public booking endpoint per IP — a handful of genuine retries
 * are fine, scripted abuse is not. Counts only failed/successful requests the
 * same way (no skip rules) to keep the limiter simple and predictable.
 * Exported as a factory so tests can exercise the same logic against a low
 * limit instead of burning through the real production quota. */
export function createPublicBookingRateLimiter(options?: Partial<Options>) {
  return rateLimit({
    windowMs: PUBLIC_BOOKING_WINDOW_MS,
    limit: PUBLIC_BOOKING_LIMIT,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      sendError(res, "Çok fazla rezervasyon talebi gönderildi. Lütfen daha sonra tekrar deneyin.", 429);
    },
    ...options,
  });
}

export const publicBookingRateLimiter = createPublicBookingRateLimiter();

const ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1000;
const ADMIN_LOGIN_LIMIT = env.nodeEnv === "test" ? 1000 : 10;

/** Throttles the platform-admin login endpoint per IP — this account has the
 * highest privilege in the system, so brute-force attempts get a tighter
 * window than the public booking form. */
export function createAdminLoginRateLimiter(options?: Partial<Options>) {
  return rateLimit({
    windowMs: ADMIN_LOGIN_WINDOW_MS,
    limit: ADMIN_LOGIN_LIMIT,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      sendError(res, "Çok fazla giriş denemesi yapıldı. Lütfen daha sonra tekrar deneyin.", 429);
    },
    ...options,
  });
}

export const adminLoginRateLimiter = createAdminLoginRateLimiter();

const CUSTOMER_AUTH_WINDOW_MS = 15 * 60 * 1000;
const CUSTOMER_AUTH_LIMIT = env.nodeEnv === "test" ? 1000 : 15;

/** Throttles a storefront visitor's login/register attempts per IP — same
 * shape as the admin limiter, just a looser quota since this is a much
 * lower-privilege account shared across many genuine households on one IP. */
export function createCustomerAuthRateLimiter(options?: Partial<Options>) {
  return rateLimit({
    windowMs: CUSTOMER_AUTH_WINDOW_MS,
    limit: CUSTOMER_AUTH_LIMIT,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      sendError(res, "Çok fazla deneme yapıldı. Lütfen daha sonra tekrar deneyin.", 429);
    },
    ...options,
  });
}

export const customerAuthRateLimiter = createCustomerAuthRateLimiter();

const ANALYTICS_EVENT_WINDOW_MS = 15 * 60 * 1000;
// A real visit fires several events (page_view, tour_view, booking_form_start...)
// across several pages — this quota is sized for genuine browsing, not for a
// script hammering the endpoint to inflate funnel numbers.
const ANALYTICS_EVENT_LIMIT = env.nodeEnv === "test" ? 1000 : 120;

export function createAnalyticsEventRateLimiter(options?: Partial<Options>) {
  return rateLimit({
    windowMs: ANALYTICS_EVENT_WINDOW_MS,
    limit: ANALYTICS_EVENT_LIMIT,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      sendError(res, "Çok fazla istek gönderildi.", 429);
    },
    ...options,
  });
}

export const analyticsEventRateLimiter = createAnalyticsEventRateLimiter();

/** One limiter per account-related endpoint, keyed by IP. The production
 * numbers stop password guessing and mass sign-ups without bothering anyone
 * who mistypes a few times; tests run against a very high ceiling. */
function createAccountRateLimiter(windowMs: number, productionLimit: number, message: string) {
  return rateLimit({
    windowMs,
    limit: env.nodeEnv === "test" ? 1000 : productionLimit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      sendError(res, message, 429);
    },
  });
}

export const loginRateLimiter = createAccountRateLimiter(15 * 60 * 1000, 20, "Çok fazla giriş denemesi yapıldı. Lütfen 15 dakika sonra tekrar deneyin.");
export const registerRateLimiter = createAccountRateLimiter(60 * 60 * 1000, 10, "Bu bağlantıdan çok fazla kayıt denemesi yapıldı. Lütfen daha sonra tekrar deneyin.");
export const passwordResetRateLimiter = createAccountRateLimiter(15 * 60 * 1000, 8, "Çok fazla şifre sıfırlama denemesi yapıldı. Lütfen 15 dakika sonra tekrar deneyin.");
export const emailVerifyRateLimiter = createAccountRateLimiter(15 * 60 * 1000, 15, "Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin.");
export const supportMessageRateLimiter = createAccountRateLimiter(60 * 60 * 1000, 5, "Çok fazla mesaj gönderildi. Lütfen daha sonra tekrar deneyin.");

export const reviewSubmitRateLimiter = createAccountRateLimiter(60 * 60 * 1000, 20, "Çok fazla değerlendirme gönderildi. Lütfen daha sonra tekrar deneyin.");
export const offerCodeRateLimiter = createAccountRateLimiter(15 * 60 * 1000, 20, "Çok fazla teklif kodu denendi. Lütfen biraz sonra tekrar deneyin.");
export const uploadRateLimiter = createAccountRateLimiter(15 * 60 * 1000, 120, "Çok fazla dosya yüklendi. Lütfen birkaç dakika sonra tekrar deneyin.");
