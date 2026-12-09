import { Request, Response } from "express";
import * as tasksService from "../services/customer-tasks.service";
import type { TaskBucket } from "../services/customer-tasks.service";
import { sendSuccess } from "../utils/api-response";
import { serializeCustomerTask } from "../utils/serializers";
import { AppError } from "../utils/app-error";
import type { CustomerTaskPriority, CustomerTaskStatus } from "../models/customer-task.model";

const BUCKETS: TaskBucket[] = ["overdue", "today", "upcoming"];
const STATUSES: CustomerTaskStatus[] = ["pending", "completed", "cancelled"];
const PRIORITIES: CustomerTaskPriority[] = ["low", "normal", "high"];

export async function list(req: Request, res: Response): Promise<void> {
  const { customerId, status, bucket } = req.query;
  const page = Number(req.query.page) || 1;
  const pageSize = Number(req.query.pageSize) || 20;

  const result = await tasksService.listTasks(
    req.auth!.acentaId,
    {
      customerId: typeof customerId === "string" && customerId ? customerId : undefined,
      status: typeof status === "string" && STATUSES.includes(status as CustomerTaskStatus) ? (status as CustomerTaskStatus) : undefined,
      bucket: typeof bucket === "string" && BUCKETS.includes(bucket as TaskBucket) ? (bucket as TaskBucket) : undefined,
    },
    page,
    pageSize
  );

  sendSuccess(res, { items: result.items.map((t) => serializeCustomerTask(t)), total: result.total });
}

export async function summary(req: Request, res: Response): Promise<void> {
  const result = await tasksService.getTaskSummary(req.auth!.acentaId);
  sendSuccess(res, result);
}

export async function create(req: Request, res: Response): Promise<void> {
  const body = req.body ?? {};
  if (!body.customerId) {
    throw new AppError("Müşteri seçimi zorunludur.", 422);
  }

  const priority: CustomerTaskPriority = PRIORITIES.includes(body.priority) ? body.priority : "normal";

  const task = await tasksService.createTask(req.auth!.acentaId, req.auth!.sub, {
    customerId: String(body.customerId),
    title: String(body.title ?? ""),
    description: body.description ? String(body.description).slice(0, 2000) : null,
    dueAt: new Date(String(body.dueAt ?? "invalid")),
    priority,
  });

  sendSuccess(res, serializeCustomerTask(task), 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  const body = req.body ?? {};
  const task = await tasksService.updateTask(req.auth!.acentaId, req.params.id, {
    title: body.title !== undefined ? String(body.title) : undefined,
    description: body.description !== undefined ? (body.description ? String(body.description).slice(0, 2000) : null) : undefined,
    dueAt: body.dueAt !== undefined ? new Date(String(body.dueAt)) : undefined,
    priority: body.priority !== undefined && PRIORITIES.includes(body.priority) ? body.priority : undefined,
  });
  if (!task) {
    throw new AppError("Görev bulunamadı.", 404);
  }
  sendSuccess(res, serializeCustomerTask(task));
}

export async function complete(req: Request, res: Response): Promise<void> {
  const task = await tasksService.completeTask(req.auth!.acentaId, req.params.id);
  if (!task) {
    throw new AppError("Görev bulunamadı.", 404);
  }
  sendSuccess(res, serializeCustomerTask(task));
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const task = await tasksService.cancelTask(req.auth!.acentaId, req.params.id);
  if (!task) {
    throw new AppError("Görev bulunamadı.", 404);
  }
  sendSuccess(res, serializeCustomerTask(task));
}
