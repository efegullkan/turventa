import { reportError } from "./config/monitoring";
import { refreshExpiredStatuses } from "./services/subscriptions.service";

export const SUBSCRIPTION_REFRESH_INTERVAL_MS = 60 * 60 * 1000;

interface ScheduledJobOptions {
  intervalMs?: number;
  /** The sweep to run; injectable so tests can watch it without waiting an hour. */
  sweep?: () => Promise<unknown>;
}

/**
 * Keeps trial/active subscriptions whose end date has passed flipped to
 * 'expired' on an ongoing basis — not only when an admin happens to open a
 * page that reads subscription status. The bulk UPDATE is idempotent, so
 * overlapping ticks (boot + interval) are harmless. Access itself never
 * depends on this running: a passed end date counts as lapsed the moment it
 * passes (see isSubscriptionLapsed), the sweep only keeps the stored status
 * and the admin lists truthful.
 *
 * A failing run is logged and reported but never stops the schedule or the
 * process. Returns a function that stops the schedule.
 */
export function startScheduledJobs(options: ScheduledJobOptions = {}): () => void {
  const sweep = options.sweep ?? refreshExpiredStatuses;
  const run = () => {
    Promise.resolve()
      .then(sweep)
      .catch((error) => {
        console.error("refreshExpiredStatuses failed:", error);
        reportError(error, { kind: "scheduledJob", job: "refreshExpiredStatuses" });
      });
  };

  run();
  const timer = setInterval(run, options.intervalMs ?? SUBSCRIPTION_REFRESH_INTERVAL_MS);
  timer.unref();
  return () => clearInterval(timer);
}
