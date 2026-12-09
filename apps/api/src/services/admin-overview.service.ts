import { Agency, AuditLog, Booking, Subscription } from "../models";
import { refreshExpiredStatuses } from "./subscriptions.service";

export interface AdminOverview {
  totalAgencies: number;
  activeAgencies: number;
  suspendedAgencies: number;
  trialAgencies: number;
  activeSubscriptions: number;
  expiredSubscriptions: number;
  totalBookings: number;
  recentAgencies: Agency[];
  recentAuditLogs: AuditLog[];
}

/** Every number here is a live COUNT/lookup against the real tables — no
 * cached, estimated or hardcoded figures. `refreshExpiredStatuses` runs
 * first so the trial/active/expired split is never stale by more than the
 * time since the last request or interval tick (see server.ts). */
export async function getAdminOverview(): Promise<AdminOverview> {
  await refreshExpiredStatuses();

  const [
    totalAgencies,
    activeAgencies,
    suspendedAgencies,
    trialAgencies,
    activeSubscriptions,
    expiredSubscriptions,
    totalBookings,
    recentAgencies,
    recentAuditLogs,
  ] = await Promise.all([
    Agency.count(),
    Agency.count({ where: { status: "active" } }),
    Agency.count({ where: { status: "suspended" } }),
    Subscription.count({ where: { status: "trial" } }),
    Subscription.count({ where: { status: "active" } }),
    Subscription.count({ where: { status: "expired" } }),
    Booking.count(),
    Agency.findAll({
      order: [["createdAt", "DESC"]],
      limit: 5,
      include: [{ association: "subscription", include: [{ association: "package" }] }],
    }),
    AuditLog.findAll({ order: [["createdAt", "DESC"]], limit: 10 }),
  ]);

  return {
    totalAgencies,
    activeAgencies,
    suspendedAgencies,
    trialAgencies,
    activeSubscriptions,
    expiredSubscriptions,
    totalBookings,
    recentAgencies,
    recentAuditLogs,
  };
}
