import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type DiscountUsageStatus = "applied" | "reversed";

export interface DiscountUsageAttributes {
  id: string;
  acentaId: string;
  campaignId: string;
  discountCodeId: string | null;
  bookingId: string;
  customerId: string | null;
  amountBeforeDiscount: number;
  discountAmount: number;
  amountAfterDiscount: number;
  status: DiscountUsageStatus;
  usedAt: Date;
  reversedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type DiscountUsageCreationAttributes = Optional<
  DiscountUsageAttributes,
  "id" | "discountCodeId" | "customerId" | "status" | "usedAt" | "reversedAt" | "createdAt" | "updatedAt"
>;

export class DiscountUsage
  extends Model<DiscountUsageAttributes, DiscountUsageCreationAttributes>
  implements DiscountUsageAttributes
{
  declare id: string;
  declare acentaId: string;
  declare campaignId: string;
  declare discountCodeId: string | null;
  declare bookingId: string;
  declare customerId: string | null;
  declare amountBeforeDiscount: number;
  declare discountAmount: number;
  declare amountAfterDiscount: number;
  declare status: DiscountUsageStatus;
  declare usedAt: Date;
  declare reversedAt: Date | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

DiscountUsage.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    acentaId: { type: DataTypes.UUID, allowNull: false },
    campaignId: { type: DataTypes.UUID, allowNull: false },
    discountCodeId: { type: DataTypes.UUID, allowNull: true },
    bookingId: { type: DataTypes.UUID, allowNull: false },
    customerId: { type: DataTypes.UUID, allowNull: true },
    amountBeforeDiscount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    discountAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    amountAfterDiscount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "applied" },
    usedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    reversedAt: { type: DataTypes.DATE, allowNull: true },
  },
  { sequelize, modelName: "DiscountUsage", tableName: "discount_usages" }
);
