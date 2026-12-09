import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type BookingStatus = "pending" | "confirmed" | "rejected" | "cancelled" | "completed";
export type BookingSource = "dashboard" | "public_website";
export type PaymentStatus = "unpaid" | "partial" | "paid" | "refunded";

export interface BookingAttributes {
  id: string;
  acentaId: string;
  tourId: string;
  departureId: string | null;
  customerId: string;
  status: BookingStatus;
  participantCount: number;
  adultCount: number | null;
  childCount: number | null;
  adultPriceSnapshot: number | null;
  childPriceSnapshot: number | null;
  totalPrice: number;
  currency: string;
  reference: string;
  source: BookingSource;
  notes: string | null;
  paymentStatus: PaymentStatus;
  collectedAmount: number;
  idempotencyKey: string | null;
  campaignId: string | null;
  discountCodeId: string | null;
  /** 0 when no discount was applied. totalPrice is always the final,
   * post-discount amount — the pre-discount subtotal is totalPrice +
   * discountAmount, never stored separately (see migration 41's comment). */
  discountAmount: number;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  analyticsSessionId: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type BookingCreationAttributes = Optional<
  BookingAttributes,
  | "id"
  | "status"
  | "departureId"
  | "adultCount"
  | "childCount"
  | "adultPriceSnapshot"
  | "childPriceSnapshot"
  | "source"
  | "notes"
  | "paymentStatus"
  | "collectedAmount"
  | "idempotencyKey"
  | "campaignId"
  | "discountCodeId"
  | "discountAmount"
  | "utmSource"
  | "utmMedium"
  | "utmCampaign"
  | "analyticsSessionId"
  | "createdAt"
  | "updatedAt"
>;

export class Booking
  extends Model<BookingAttributes, BookingCreationAttributes>
  implements BookingAttributes
{
  declare id: string;
  declare acentaId: string;
  declare tourId: string;
  declare departureId: string | null;
  declare customerId: string;
  declare status: BookingStatus;
  declare participantCount: number;
  declare adultCount: number | null;
  declare childCount: number | null;
  declare adultPriceSnapshot: number | null;
  declare childPriceSnapshot: number | null;
  declare totalPrice: number;
  declare currency: string;
  declare reference: string;
  declare source: BookingSource;
  declare notes: string | null;
  declare paymentStatus: PaymentStatus;
  declare collectedAmount: number;
  declare idempotencyKey: string | null;
  declare campaignId: string | null;
  declare discountCodeId: string | null;
  declare discountAmount: number;
  declare utmSource: string | null;
  declare utmMedium: string | null;
  declare utmCampaign: string | null;
  declare analyticsSessionId: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Booking.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    acentaId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    tourId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    departureId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    customerId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("pending", "confirmed", "rejected", "cancelled", "completed"),
      allowNull: false,
      defaultValue: "pending",
    },
    participantCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    adultCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    childCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    adultPriceSnapshot: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    childPriceSnapshot: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    totalPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: "TRY",
    },
    reference: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true,
    },
    source: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "dashboard",
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    paymentStatus: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "unpaid",
    },
    collectedAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    idempotencyKey: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    campaignId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    discountCodeId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    discountAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    utmSource: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    utmMedium: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    utmCampaign: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    analyticsSessionId: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "Booking",
    tableName: "bookings",
  }
);
