import { Request, Response } from "express";
import * as activitiesService from "../services/customer-activities.service";
import { User } from "../models";
import { sendSuccess } from "../utils/api-response";
import { serializeCustomerActivity } from "../utils/serializers";
import { AppError } from "../utils/app-error";
import type { CustomerActivityType } from "../models/customer-activity.model";

const MANUAL_TYPES: CustomerActivityType[] = ["note", "call", "customer_replied"];

function parseManualInput(body: Record<string, unknown>) {
  if (!MANUAL_TYPES.includes(body.type as CustomerActivityType)) {
    throw new AppError("Geçerli bir etkinlik türü seçiniz.", 422);
  }
  if (!body.title || !String(body.title).trim()) {
    throw new AppError("Başlık zorunludur.", 422);
  }
  const eventAt = body.eventAt ? new Date(String(body.eventAt)) : new Date();
  return {
    type: body.type as CustomerActivityType,
    title: String(body.title),
    description: body.description ? String(body.description).slice(0, 2000) : null,
    eventAt,
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const activities = await activitiesService.listActivities(req.auth!.acentaId, req.params.customerId);
  if (activities === null) {
    throw new AppError("Müşteri bulunamadı.", 404);
  }

  const userIds = Array.from(
    new Set(activities.map((a) => a.createdByUserId).filter((id): id is string => Boolean(id)))
  );
  const users = userIds.length ? await User.findAll({ where: { id: userIds } }) : [];
  const userMap = new Map(users.map((u) => [u.id, u]));

  sendSuccess(
    res,
    activities.map((activity) =>
      serializeCustomerActivity(
        Object.assign(activity, { createdBy: activity.createdByUserId ? userMap.get(activity.createdByUserId) : null })
      )
    )
  );
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = parseManualInput(req.body ?? {});
  const activity = await activitiesService.createManualActivity(
    req.auth!.acentaId,
    req.params.customerId,
    req.auth!.sub,
    input
  );
  const createdBy = await User.findByPk(req.auth!.sub);
  sendSuccess(res, serializeCustomerActivity(Object.assign(activity, { createdBy })), 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  const input = parseManualInput(req.body ?? {});
  const activity = await activitiesService.updateManualActivity(
    req.auth!.acentaId,
    req.params.id,
    req.auth!.sub,
    req.auth!.role,
    input
  );
  if (!activity) {
    throw new AppError("Kayıt bulunamadı.", 404);
  }
  const createdBy = activity.createdByUserId ? await User.findByPk(activity.createdByUserId) : null;
  sendSuccess(res, serializeCustomerActivity(Object.assign(activity, { createdBy })));
}

export async function remove(req: Request, res: Response): Promise<void> {
  const deleted = await activitiesService.deleteManualActivity(
    req.auth!.acentaId,
    req.params.id,
    req.auth!.sub,
    req.auth!.role
  );
  if (!deleted) {
    throw new AppError("Kayıt bulunamadı.", 404);
  }
  sendSuccess(res, { deleted: true });
}
