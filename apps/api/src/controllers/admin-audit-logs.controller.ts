import { Request, Response } from "express";
import { AuditLog } from "../models";
import { sendSuccess } from "../utils/api-response";
import { serializeAuditLog } from "../utils/serializers";

const MAX_PAGE_SIZE = 100;

export async function list(req: Request, res: Response): Promise<void> {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(req.query.pageSize) || 25));

  const where: Record<string, unknown> = {};
  if (typeof req.query.targetType === "string" && req.query.targetType) {
    where.targetType = req.query.targetType;
  }

  const { rows, count } = await AuditLog.findAndCountAll({
    where,
    order: [["createdAt", "DESC"]],
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });

  sendSuccess(res, { items: rows.map(serializeAuditLog), total: count, page, pageSize });
}
