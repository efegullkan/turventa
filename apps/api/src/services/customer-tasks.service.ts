import { Op } from "sequelize";
import { Customer, CustomerTask } from "../models";
import type { CustomerTaskPriority, CustomerTaskStatus } from "../models/customer-task.model";
import { AppError } from "../utils/app-error";
import { logSystemActivity } from "./customer-activities.service";
import { turkeyEndOfDay, turkeyStartOfDay } from "../utils/timezone";

const PRIORITIES: CustomerTaskPriority[] = ["low", "normal", "high"];

export type TaskBucket = "overdue" | "today" | "upcoming";

export interface TaskListFilters {
  customerId?: string;
  status?: CustomerTaskStatus;
  bucket?: TaskBucket;
}

/**
 * "Overdue" / "today" / "upcoming" are computed against Turkey-local day
 * boundaries, not UTC — a task due at 23:30 Turkey time shouldn't register
 * as tomorrow's task just because it's already past midnight UTC.
 */
function bucketWhere(bucket: TaskBucket, now: Date) {
  const todayStart = turkeyStartOfDay(now);
  const todayEnd = turkeyEndOfDay(now);

  if (bucket === "overdue") {
    return { dueAt: { [Op.lt]: todayStart }, status: "pending" as const };
  }
  if (bucket === "today") {
    return { dueAt: { [Op.gte]: todayStart, [Op.lte]: todayEnd }, status: "pending" as const };
  }
  return { dueAt: { [Op.gt]: todayEnd }, status: "pending" as const };
}

export async function listTasks(
  acentaId: string,
  filters: TaskListFilters,
  page: number,
  pageSize: number
): Promise<{ items: CustomerTask[]; total: number }> {
  const where: Record<string | symbol, unknown> = { acentaId };
  if (filters.customerId) where.customerId = filters.customerId;

  if (filters.bucket) {
    Object.assign(where, bucketWhere(filters.bucket, new Date()));
  } else if (filters.status) {
    where.status = filters.status;
  }

  const safePage = Math.max(1, Math.floor(page) || 1);
  const safePageSize = Math.min(100, Math.max(1, Math.floor(pageSize) || 20));

  const { rows, count } = await CustomerTask.findAndCountAll({
    where,
    order: [["dueAt", "ASC"]],
    limit: safePageSize,
    offset: (safePage - 1) * safePageSize,
  });

  return { items: rows, total: count };
}

export interface TaskSummary {
  overdue: number;
  today: number;
  upcoming: number;
}

export async function getTaskSummary(acentaId: string): Promise<TaskSummary> {
  const now = new Date();
  const [overdue, today, upcoming] = await Promise.all([
    CustomerTask.count({ where: { acentaId, ...bucketWhere("overdue", now) } }),
    CustomerTask.count({ where: { acentaId, ...bucketWhere("today", now) } }),
    CustomerTask.count({ where: { acentaId, ...bucketWhere("upcoming", now) } }),
  ]);
  return { overdue, today, upcoming };
}

interface TaskInput {
  customerId: string;
  title: string;
  description: string | null;
  dueAt: Date;
  priority: CustomerTaskPriority;
}

function validateTaskInput(input: TaskInput): void {
  if (!input.title.trim()) {
    throw new AppError("Görev başlığı zorunludur.", 422);
  }
  if (Number.isNaN(input.dueAt.getTime())) {
    throw new AppError("Geçerli bir son tarih giriniz.", 422);
  }
  if (!PRIORITIES.includes(input.priority)) {
    throw new AppError("Geçerli bir öncelik seçiniz.", 422);
  }
}

export async function createTask(acentaId: string, userId: string, input: TaskInput): Promise<CustomerTask> {
  const customer = await Customer.findOne({ where: { id: input.customerId, acentaId } });
  if (!customer) {
    throw new AppError("Müşteri bulunamadı.", 404);
  }
  validateTaskInput(input);

  const task = await CustomerTask.create({
    acentaId,
    customerId: input.customerId,
    title: input.title.trim().slice(0, 200),
    description: input.description,
    dueAt: input.dueAt,
    priority: input.priority,
    createdByUserId: userId,
  });

  await logSystemActivity(
    acentaId,
    input.customerId,
    "task_created",
    "Takip görevi oluşturuldu",
    task.title
  );

  return task;
}

interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  dueAt?: Date;
  priority?: CustomerTaskPriority;
}

export async function updateTask(
  acentaId: string,
  taskId: string,
  input: UpdateTaskInput
): Promise<CustomerTask | null> {
  const task = await CustomerTask.findOne({ where: { id: taskId, acentaId } });
  if (!task) return null;

  if (input.title !== undefined) {
    if (!input.title.trim()) throw new AppError("Görev başlığı zorunludur.", 422);
    task.title = input.title.trim().slice(0, 200);
  }
  if (input.description !== undefined) task.description = input.description;
  if (input.dueAt !== undefined) {
    if (Number.isNaN(input.dueAt.getTime())) throw new AppError("Geçerli bir son tarih giriniz.", 422);
    task.dueAt = input.dueAt;
  }
  if (input.priority !== undefined) {
    if (!PRIORITIES.includes(input.priority)) throw new AppError("Geçerli bir öncelik seçiniz.", 422);
    task.priority = input.priority;
  }

  await task.save();
  return task;
}

export async function completeTask(acentaId: string, taskId: string): Promise<CustomerTask | null> {
  const task = await CustomerTask.findOne({ where: { id: taskId, acentaId } });
  if (!task) return null;
  if (task.status === "pending") {
    task.status = "completed";
    task.completedAt = new Date();
    await task.save();
    await logSystemActivity(acentaId, task.customerId, "task_completed", "Takip görevi tamamlandı", task.title);
  }
  return task;
}

export async function cancelTask(acentaId: string, taskId: string): Promise<CustomerTask | null> {
  const task = await CustomerTask.findOne({ where: { id: taskId, acentaId } });
  if (!task) return null;
  if (task.status === "pending") {
    task.status = "cancelled";
    await task.save();
  }
  return task;
}
