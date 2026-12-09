import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type OfferDiscountType = "percent" | "fixed_price";

export interface PlanOfferAttributes {
  id: string;
  /** Typed in by customers; NULL for a private offer set directly on one agency. */
  code: string | null;
  name: string;
  /** NULL = valid on any plan. */
  packageId: string | null;
  /** Set for a private offer: only this agency can use it. */
  acentaId: string | null;
  discountType: OfferDiscountType;
  /** percent: 1–100. fixed_price: the monthly price in TL the agency pays instead. */
  discountValue: number;
  /** How many months the price lasts once taken; NULL = for as long as they stay. */
  durationMonths: number | null;
  maxRedemptions: number | null;
  redeemedCount: number;
  expiresAt: Date | null;
  isActive: boolean;
  note: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type PlanOfferCreationAttributes = Optional<
  PlanOfferAttributes,
  | "id"
  | "code"
  | "packageId"
  | "acentaId"
  | "durationMonths"
  | "maxRedemptions"
  | "redeemedCount"
  | "expiresAt"
  | "isActive"
  | "note"
  | "createdAt"
  | "updatedAt"
>;

export class PlanOffer extends Model<PlanOfferAttributes, PlanOfferCreationAttributes> implements PlanOfferAttributes {
  declare id: string;
  declare code: string | null;
  declare name: string;
  declare packageId: string | null;
  declare acentaId: string | null;
  declare discountType: OfferDiscountType;
  declare discountValue: number;
  declare durationMonths: number | null;
  declare maxRedemptions: number | null;
  declare redeemedCount: number;
  declare expiresAt: Date | null;
  declare isActive: boolean;
  declare note: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

PlanOffer.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    code: { type: DataTypes.STRING(40), allowNull: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    packageId: { type: DataTypes.UUID, allowNull: true },
    acentaId: { type: DataTypes.UUID, allowNull: true },
    discountType: { type: DataTypes.STRING(12), allowNull: false },
    discountValue: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      get() {
        return Number(this.getDataValue("discountValue"));
      },
    },
    durationMonths: { type: DataTypes.INTEGER, allowNull: true },
    maxRedemptions: { type: DataTypes.INTEGER, allowNull: true },
    redeemedCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    expiresAt: { type: DataTypes.DATE, allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    note: { type: DataTypes.TEXT, allowNull: true },
  },
  { sequelize, modelName: "PlanOffer", tableName: "plan_offers" }
);
