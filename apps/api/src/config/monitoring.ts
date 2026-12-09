import * as Sentry from "@sentry/node";
import { env } from "./env";

let enabled = false;

/** Turns error reporting on when SENTRY_DSN is set; otherwise errors just go to the log. */
export function initMonitoring(): void {
  if (!env.sentryDsn || enabled) return;
  Sentry.init({ dsn: env.sentryDsn, environment: env.nodeEnv });
  enabled = true;
  console.log("Error reporting enabled.");
}

/** Sends an unexpected failure to the monitoring service (no-op without one). */
export function reportError(error: unknown, context?: Record<string, unknown>): void {
  if (!enabled) return;
  Sentry.captureException(error, context ? { extra: context } : undefined);
}
