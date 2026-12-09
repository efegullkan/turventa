import { Request, Response } from "express";
import * as subscriptionsService from "../services/subscriptions.service";
import type { Subscription, SubscriptionStatus } from "../models/subscription.model";
import type { Agency } from "../models/agency.model";
import { sendSuccess } from "../utils/api-response";
import { serializeSubscription } from "../utils/serializers";
import { AppError } from "../utils/app-error";

type SubscriptionWithAgency = Subscription & { agency?: Pick<Agency, "id" | "name" | "slug"> | null };

const VALID_STATUSES: SubscriptionStatus[] = ["trial", "active", "expired", "cancelled"];
const MAX_PAGE_SIZE = 100;

export async function list(req: Request, res: Response): Promise<void> {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(req.query.pageSize) || 20));
  const statusParam = req.query.status;
  const status =
    typeof statusParam === "string" && VALID_STATUSES.includes(statusParam as SubscriptionStatus)
      ? (statusParam as SubscriptionStatus)
      : undefined;

  const { items, total } = await subscriptionsService.listSubscriptions({ status, page, pageSize });
  sendSuccess(res, {
    items: (items as SubscriptionWithAgency[]).map((item) => ({
      ...serializeSubscription(item),
      agency: item.agency ?? null,
    })),
    total,
    page,
    pageSize,
  });
}

export async function changePlan(req: Request, res: Response): Promise<void> {
  const { packageId, reason } = req.body ?? {};
  if (!packageId) {
    throw new AppError("packageId zorunludur.", 422);
  }
  const subscription = await subscriptionsService.changePlan(
    req.params.acentaId,
    String(packageId),
    req.superAdmin!,
    reason ? String(reason) : null
  );
  sendSuccess(res, serializeSubscription(subscription));
}

export async function changeStatus(req: Request, res: Response): Promise<void> {
  const { status, reason } = req.body ?? {};
  if (!status || !VALID_STATUSES.includes(status as SubscriptionStatus)) {
    throw new AppError("Geçerli bir durum belirtiniz.", 422);
  }
  const subscription = await subscriptionsService.changeStatus(
    req.params.acentaId,
    status as SubscriptionStatus,
    req.superAdmin!,
    reason ? String(reason) : null
  );
  sendSuccess(res, serializeSubscription(subscription));
}

export async function extendPeriod(req: Request, res: Response): Promise<void> {
  const { currentPeriodEnd, reason } = req.body ?? {};
  const date = new Date(String(currentPeriodEnd));
  if (!currentPeriodEnd || Number.isNaN(date.getTime())) {
    throw new AppError("Geçerli bir bitiş tarihi belirtiniz.", 422);
  }
  const subscription = await subscriptionsService.extendPeriod(
    req.params.acentaId,
    date,
    req.superAdmin!,
    reason ? String(reason) : null
  );
  sendSuccess(res, serializeSubscription(subscription));
}

export async function setEndDate(req: Request, res: Response): Promise<void> {
  const { endsAt, reason } = req.body ?? {};
  const date = new Date(String(endsAt));
  if (!endsAt || Number.isNaN(date.getTime())) {
    throw new AppError("Geçerli bir bitiş tarihi belirtiniz.", 422);
  }
  const subscription = await subscriptionsService.setEndDate(
    req.params.acentaId,
    date,
    req.superAdmin!,
    reason ? String(reason) : null
  );
  sendSuccess(res, serializeSubscription(subscription));
}

export async function renew(req: Request, res: Response): Promise<void> {
  const { days, reason } = req.body ?? {};
  const subscription = await subscriptionsService.renewSubscription(
    req.params.acentaId,
    Number(days),
    req.superAdmin!,
    reason ? String(reason) : null
  );
  sendSuccess(res, serializeSubscription(subscription));
}

export async function extendTrial(req: Request, res: Response): Promise<void> {
  const { days, reason } = req.body ?? {};
  const subscription = await subscriptionsService.extendTrialBy(
    req.params.acentaId,
    Number(days),
    req.superAdmin!,
    reason ? String(reason) : null
  );
  sendSuccess(res, serializeSubscription(subscription));
}

export async function changeTrial(req: Request, res: Response): Promise<void> {
  const { trialEndsAt, reason } = req.body ?? {};
  const date = new Date(String(trialEndsAt));
  if (!trialEndsAt || Number.isNaN(date.getTime())) {
    throw new AppError("Geçerli bir deneme bitiş tarihi belirtiniz.", 422);
  }
  const subscription = await subscriptionsService.changeTrialEnd(
    req.params.acentaId,
    date,
    req.superAdmin!,
    reason ? String(reason) : null
  );
  sendSuccess(res, serializeSubscription(subscription));
}
