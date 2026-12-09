import { Request, Response } from "express";
import { getAdminOverview } from "../services/admin-overview.service";
import { sendSuccess } from "../utils/api-response";
import { serializeAdminAgencyListItem, serializeAuditLog } from "../utils/serializers";

export async function overview(_req: Request, res: Response): Promise<void> {
  const data = await getAdminOverview();

  sendSuccess(res, {
    totalAgencies: data.totalAgencies,
    activeAgencies: data.activeAgencies,
    suspendedAgencies: data.suspendedAgencies,
    trialAgencies: data.trialAgencies,
    activeSubscriptions: data.activeSubscriptions,
    expiredSubscriptions: data.expiredSubscriptions,
    totalBookings: data.totalBookings,
    recentAgencies: data.recentAgencies.map(serializeAdminAgencyListItem),
    recentAuditLogs: data.recentAuditLogs.map(serializeAuditLog),
  });
}
