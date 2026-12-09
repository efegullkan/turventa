import { Customer, CustomerActivity } from "../models";
import type { CustomerActivityType } from "../models/customer-activity.model";
import { AppError } from "../utils/app-error";

const MANUAL_TYPES: CustomerActivityType[] = ["note", "call", "customer_replied"];

async function assertCustomerInAgency(acentaId: string, customerId: string): Promise<void> {
  const customer = await Customer.findOne({ where: { id: customerId, acentaId } });
  if (!customer) {
    throw new AppError("Müşteri bulunamadı.", 404);
  }
}

export async function listActivities(acentaId: string, customerId: string): Promise<CustomerActivity[] | null> {
  const customer = await Customer.findOne({ where: { id: customerId, acentaId } });
  if (!customer) return null;

  return CustomerActivity.findAll({
    where: { acentaId, customerId },
    order: [["eventAt", "DESC"]],
  });
}

interface ManualActivityInput {
  type: CustomerActivityType;
  title: string;
  description: string | null;
  eventAt: Date;
}

function validateManualInput(input: ManualActivityInput): void {
  if (!MANUAL_TYPES.includes(input.type)) {
    throw new AppError("Geçerli bir etkinlik türü seçiniz.", 422);
  }
  if (!input.title.trim()) {
    throw new AppError("Başlık zorunludur.", 422);
  }
  if (Number.isNaN(input.eventAt.getTime())) {
    throw new AppError("Geçerli bir tarih giriniz.", 422);
  }
}

export async function createManualActivity(
  acentaId: string,
  customerId: string,
  userId: string,
  input: ManualActivityInput
): Promise<CustomerActivity> {
  await assertCustomerInAgency(acentaId, customerId);
  validateManualInput(input);

  return CustomerActivity.create({
    acentaId,
    customerId,
    kind: "manual",
    type: input.type,
    title: input.title.trim().slice(0, 200),
    description: input.description,
    eventAt: input.eventAt,
    createdByUserId: userId,
  });
}

/** Internal — called from other services (bookings, tasks) to append a
 * system-generated audit entry. Never exposed through a user-writable
 * endpoint, so "kind: system" always means "this really happened". */
export async function logSystemActivity(
  acentaId: string,
  customerId: string,
  type: CustomerActivityType,
  title: string,
  description: string | null
): Promise<void> {
  await CustomerActivity.create({
    acentaId,
    customerId,
    kind: "system",
    type,
    title,
    description,
    eventAt: new Date(),
    createdByUserId: null,
  });
}

function assertCanModify(
  activity: CustomerActivity,
  userId: string,
  userRole: "admin" | "member"
): void {
  if (activity.kind !== "manual") {
    throw new AppError("Sistem tarafından oluşturulan kayıtlar düzenlenemez veya silinemez.", 403);
  }
  if (activity.createdByUserId !== userId && userRole !== "admin") {
    throw new AppError("Bu kaydı yalnızca oluşturan kullanıcı veya bir yönetici düzenleyebilir.", 403);
  }
}

export async function updateManualActivity(
  acentaId: string,
  activityId: string,
  userId: string,
  userRole: "admin" | "member",
  input: ManualActivityInput
): Promise<CustomerActivity | null> {
  const activity = await CustomerActivity.findOne({ where: { id: activityId, acentaId } });
  if (!activity) return null;

  assertCanModify(activity, userId, userRole);
  validateManualInput(input);

  activity.type = input.type;
  activity.title = input.title.trim().slice(0, 200);
  activity.description = input.description;
  activity.eventAt = input.eventAt;
  await activity.save();

  return activity;
}

export async function deleteManualActivity(
  acentaId: string,
  activityId: string,
  userId: string,
  userRole: "admin" | "member"
): Promise<boolean> {
  const activity = await CustomerActivity.findOne({ where: { id: activityId, acentaId } });
  if (!activity) return false;

  assertCanModify(activity, userId, userRole);
  await activity.destroy();
  return true;
}
