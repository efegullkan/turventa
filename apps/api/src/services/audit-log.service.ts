import { AuditLog } from "../models";
import type { SuperAdmin } from "../models/super-admin.model";

export type AuditAction =
  | "agency.suspend"
  | "agency.activate"
  | "agency.delete"
  | "agency.set_storage_quota"
  | "package.create"
  | "package.update"
  | "subscription.change_plan"
  | "subscription.change_status"
  | "subscription.extend_period"
  | "subscription.change_trial"
  | "subscription.renew"
  | "subscription.set_end_date"
  | "demo.create"
  | "demo.update"
  | "demo.delete"
  | "offer.create"
  | "offer.update"
  | "subscription.set_offer"
  | "subscription.clear_offer";

interface RecordAuditLogInput {
  admin: SuperAdmin;
  action: AuditAction;
  targetType: "agency" | "package" | "subscription" | "offer" | "demo";
  targetId: string | null;
  reason?: string | null;
  changes?: Record<string, unknown> | null;
}

/**
 * The single place that writes to audit_logs. `changes` must only ever hold
 * a plain before/after summary of business fields (status, dates, package
 * name, limits) — never a password, JWT, or other secret. Callers pass
 * already-serialized primitives, never whole model instances, so there's no
 * risk of a password_hash column slipping in through a future field add.
 */
export async function recordAuditLog(input: RecordAuditLogInput): Promise<void> {
  await AuditLog.create({
    adminId: input.admin.id,
    adminName: input.admin.name,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason?.trim() || null,
    changes: input.changes ?? null,
  });
}
