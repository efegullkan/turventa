import { Request, Response } from "express";
import * as agenciesService from "../services/agencies.service";
import { getSubscriptionForAgency } from "../services/subscriptions.service";
import type { AgencyStatus } from "../models/agency.model";
import type { SubscriptionStatus } from "../models/subscription.model";
import { sendSuccess } from "../utils/api-response";
import {
  serializeAdminAgency,
  serializeAdminAgencyListItem,
  serializeSubscription,
} from "../utils/serializers";
import { AppError } from "../utils/app-error";

const VALID_STATUSES: AgencyStatus[] = ["active", "suspended"];
const VALID_SUBSCRIPTION_STATUSES: SubscriptionStatus[] = ["trial", "active", "expired", "cancelled"];
const MAX_PAGE_SIZE = 100;

function parsePagination(req: Request): { page: number; pageSize: number } {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(req.query.pageSize) || 20));
  return { page, pageSize };
}

export async function list(req: Request, res: Response): Promise<void> {
  const { page, pageSize } = parsePagination(req);
  const statusParam = req.query.status;
  const status =
    typeof statusParam === "string" && VALID_STATUSES.includes(statusParam as AgencyStatus)
      ? (statusParam as AgencyStatus)
      : undefined;

  const { items, total } = await agenciesService.listAgenciesForAdmin({
    search: typeof req.query.search === "string" ? req.query.search : undefined,
    status,
    subscriptionStatus: VALID_SUBSCRIPTION_STATUSES.includes(req.query.subscriptionStatus as SubscriptionStatus)
      ? (req.query.subscriptionStatus as SubscriptionStatus)
      : undefined,
    packageId: typeof req.query.packageId === "string" && req.query.packageId ? req.query.packageId : undefined,
    page,
    pageSize,
  });

  sendSuccess(res, {
    items: items.map(serializeAdminAgencyListItem),
    total,
    page,
    pageSize,
  });
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const detail = await agenciesService.getAgencyAdminDetail(req.params.id);
  if (!detail) {
    throw new AppError("Acente bulunamadı.", 404);
  }

  const subscription = await getSubscriptionForAgency(req.params.id);

  sendSuccess(res, {
    agency: serializeAdminAgency(detail.agency),
    subscription: subscription ? serializeSubscription(subscription) : null,
    usage: detail.usage,
    storage: detail.storage,
    limits: {
      maxTours: detail.limits.maxTours,
      maxUsers: detail.limits.maxUsers,
      maxCampaigns: detail.limits.maxCampaigns,
      maxBlogPosts: detail.limits.maxBlogPosts,
      customDomainEnabled: detail.limits.customDomainEnabled,
      features: detail.limits.features,
    },
  });
}

/** Sets (or, with null, clears) one agency's own storage allowance in MB. */
export async function setStorageQuota(req: Request, res: Response): Promise<void> {
  const raw = req.body?.quotaMb;
  const quotaMb = raw === null || raw === undefined || raw === "" ? null : Number(raw);
  const reason = typeof req.body?.reason === "string" ? req.body.reason : null;
  await agenciesService.setAgencyStorageQuota(req.params.id, quotaMb, req.superAdmin!, reason);
  sendSuccess(res, await agenciesService.getStorageStatusForAdmin(req.params.id));
}

export async function remove(req: Request, res: Response): Promise<void> {
  await agenciesService.deleteAgencyAsAdmin(req.params.id, String(req.body?.confirmName ?? ""), req.superAdmin!);
  sendSuccess(res, { message: "Acente ve tüm verileri silindi." });
}

export async function suspend(req: Request, res: Response): Promise<void> {
  const reason = String(req.body?.reason ?? "");
  const agency = await agenciesService.suspendAgency(req.params.id, reason, req.superAdmin!);
  sendSuccess(res, serializeAdminAgency(agency));
}

export async function activate(req: Request, res: Response): Promise<void> {
  const agency = await agenciesService.activateAgency(req.params.id, req.superAdmin!);
  sendSuccess(res, serializeAdminAgency(agency));
}
