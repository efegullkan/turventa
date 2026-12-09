import { Request, Response } from "express";
import * as notificationsService from "../services/notifications.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";

function serializeNotification(notification: {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: Date;
}) {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    link: notification.link,
    isRead: notification.isRead,
    createdAt: notification.createdAt.toISOString(),
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const { items, unreadCount } = await notificationsService.listNotifications(req.auth!.acentaId);
  sendSuccess(res, { items: items.map(serializeNotification), unreadCount });
}

export async function markRead(req: Request, res: Response): Promise<void> {
  const notification = await notificationsService.markAsRead(req.auth!.acentaId, req.params.id);
  if (!notification) {
    throw new AppError("Bildirim bulunamadı.", 404);
  }
  sendSuccess(res, serializeNotification(notification));
}

export async function markAllRead(req: Request, res: Response): Promise<void> {
  await notificationsService.markAllAsRead(req.auth!.acentaId);
  sendSuccess(res, { ok: true });
}
