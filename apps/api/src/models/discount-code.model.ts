import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export interface DiscountCodeAttributes {
  id: string;
  acentaId: string;
  campaignId: string;
  code: string;
  isActive: boolean;
  startAt: Date | null;
  endAt: Date | null;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type DiscountCodeCreationAttributes = Optional<
  DiscountCodeAttributes,
  "id" | "isActive" | "startAt" | "endAt" | "usageLimit" | "perCustomerLimit" | "createdAt" | "updatedAt"
>;

export class DiscountCode
  extends Model<DiscountCodeAttributes, DiscountCodeCreationAttributes>
  implements DiscountCodeAttributes
{
  declare id: string;
  declare acentaId: string;
  declare campaignId: string;
  declare code: string;
  declare isActive: boolean;
  declare startAt: Date | null;
  declare endAt: Date | null;
  declare usageLimit: number | null;
  declare perCustomerLimit: number | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

DiscountCode.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    acentaId: { type: DataTypes.UUID, allowNull: false },
    campaignId: { type: DataTypes.UUID, allowNull: false },
    code: { type: DataTypes.STRING(40), allowNull: false },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    startAt: { type: DataTypes.DATE, allowNull: true },
    endAt: { type: DataTypes.DATE, allowNull: true },
    usageLimit: { type: DataTypes.INTEGER, allowNull: true },
    perCustomerLimit: { type: DataTypes.INTEGER, allowNull: true },
  },
  { sequelize, modelName: "DiscountCode", tableName: "discount_codes" }
);
