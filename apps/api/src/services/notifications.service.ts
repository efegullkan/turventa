import { Notification } from "../models";
import type { NotificationType } from "../models/notification.model";

// What counts as "a notification worth surfacing" is decided here, in one
// place, rather than scattered across whichever service happens to trigger
// it — callers just pass the acentaId and the pre-decided copy.
export interface CreateNotificationInput {
  type: NotificationType;
  title: string;
  message: string;
  link?: string | null;
}

/**
 * Fire-and-forget by design: a notification is a side effect of a booking or
 * capacity event, never something that event should fail over. Callers
 * should await this (so ordering/log output is predictable) but wrap it so a
 * notification failure never surfaces as a booking failure.
 */
export async function createNotification(
  acentaId: string,
  input: CreateNotificationInput
): Promise<Notification> {
  return Notification.create({
    acentaId,
    type: input.type,
    title: input.title,
    message: input.message,
    link: input.link ?? null,
  });
}

const LIST_LIMIT = 20;

export async function listNotifications(
  acentaId: string
): Promise<{ items: Notification[]; unreadCount: number }> {
  const [items, unreadCount] = await Promise.all([
    Notification.findAll({
      where: { acentaId },
      order: [["createdAt", "DESC"]],
      limit: LIST_LIMIT,
    }),
    Notification.count({ where: { acentaId, isRead: false } }),
  ]);
  return { items, unreadCount };
}

export async function markAsRead(acentaId: string, notificationId: string): Promise<Notification | null> {
  const notification = await Notification.findOne({ where: { id: notificationId, acentaId } });
  if (!notification) return null;
  if (!notification.isRead) {
    notification.isRead = true;
    await notification.save();
  }
  return notification;
}

export async function markAllAsRead(acentaId: string): Promise<void> {
  await Notification.update({ isRead: true }, { where: { acentaId, isRead: false } });
}
