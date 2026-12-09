import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import type { OfferDiscountType } from "./plan-offer.model";

export type SubscriptionStatus = "trial" | "active" | "expired" | "cancelled";

export interface SubscriptionAttributes {
  id: string;
  acentaId: string;
  packageId: string;
  status: SubscriptionStatus;
  trialStartsAt: Date | null;
  trialEndsAt: Date | null;
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  cancelledAt: Date | null;
  cancelReason: string | null;
  /** A special price this agency was given — copied from the offer so later edits never change it. */
  offerId: string | null;
  offerName: string | null;
  offerDiscountType: OfferDiscountType | null;
  offerDiscountValue: number | null;
  /** NULL = the price applies on any plan. */
  offerPackageId: string | null;
  /** NULL = no end. */
  offerEndsAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type SubscriptionCreationAttributes = Optional<
  SubscriptionAttributes,
  | "id"
  | "status"
  | "trialStartsAt"
  | "trialEndsAt"
  | "currentPeriodStart"
  | "currentPeriodEnd"
  | "cancelledAt"
  | "cancelReason"
  | "offerId"
  | "offerName"
  | "offerDiscountType"
  | "offerDiscountValue"
  | "offerPackageId"
  | "offerEndsAt"
  | "createdAt"
  | "updatedAt"
>;

/** One current subscription row per agency (acentaId is unique). Plan
 * changes and status transitions update this row in place — see
 * services/subscriptions.service.ts and services/subscription-transitions.ts
 * for the single place that's allowed to mutate it. */
export class Subscription
  extends Model<SubscriptionAttributes, SubscriptionCreationAttributes>
  implements SubscriptionAttributes
{
  declare id: string;
  declare acentaId: string;
  declare packageId: string;
  declare status: SubscriptionStatus;
  declare trialStartsAt: Date | null;
  declare trialEndsAt: Date | null;
  declare currentPeriodStart: Date | null;
  declare currentPeriodEnd: Date | null;
  declare cancelledAt: Date | null;
  declare cancelReason: string | null;
  declare offerId: string | null;
  declare offerName: string | null;
  declare offerDiscountType: OfferDiscountType | null;
  declare offerDiscountValue: number | null;
  declare offerPackageId: string | null;
  declare offerEndsAt: Date | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Subscription.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    acentaId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
    },
    packageId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "trial",
    },
    trialStartsAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    trialEndsAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    currentPeriodStart: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    currentPeriodEnd: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    cancelledAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    cancelReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    offerId: { type: DataTypes.UUID, allowNull: true },
    offerName: { type: DataTypes.STRING(120), allowNull: true },
    offerDiscountType: { type: DataTypes.STRING(12), allowNull: true },
    offerDiscountValue: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      get() {
        const value = this.getDataValue("offerDiscountValue");
        return value === null || value === undefined ? null : Number(value);
      },
    },
    offerPackageId: { type: DataTypes.UUID, allowNull: true },
    offerEndsAt: { type: DataTypes.DATE, allowNull: true },
  },
  {
    sequelize,
    modelName: "Subscription",
    tableName: "subscriptions",
  }
);
