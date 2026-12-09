import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export interface AuditLogAttributes {
  id: string;
  adminId: string | null;
  adminName: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  reason: string | null;
  changes: Record<string, unknown> | null;
  createdAt?: Date;
}

export type AuditLogCreationAttributes = Optional<
  AuditLogAttributes,
  "id" | "adminId" | "adminName" | "targetId" | "reason" | "changes" | "createdAt"
>;

/** Immutable record of a critical platform-admin action. Only ever written
 * through services/audit-log.service.ts — no route lets an agency user read
 * or write this table. */
export class AuditLog
  extends Model<AuditLogAttributes, AuditLogCreationAttributes>
  implements AuditLogAttributes
{
  declare id: string;
  declare adminId: string | null;
  declare adminName: string | null;
  declare action: string;
  declare targetType: string;
  declare targetId: string | null;
  declare reason: string | null;
  declare changes: Record<string, unknown> | null;
  declare readonly createdAt: Date;
}

AuditLog.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    adminId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    adminName: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    action: {
      type: DataTypes.STRING(60),
      allowNull: false,
    },
    targetType: {
      type: DataTypes.STRING(40),
      allowNull: false,
    },
    targetId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    changes: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "AuditLog",
    tableName: "audit_logs",
    updatedAt: false,
  }
);
