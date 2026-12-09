import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type TourReviewStatus = "published" | "hidden";

export interface TourReviewAttributes {
  id: string;
  acentaId: string;
  tourId: string;
  customerId: string;
  rating: number;
  title: string | null;
  comment: string | null;
  status: TourReviewStatus;
  /** The customer had a confirmed/completed booking for this tour when writing. */
  verifiedBooking: boolean;
  agencyReply: string | null;
  agencyRepliedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type TourReviewCreationAttributes = Optional<
  TourReviewAttributes,
  "id" | "title" | "comment" | "status" | "verifiedBooking" | "agencyReply" | "agencyRepliedAt" | "createdAt" | "updatedAt"
>;

export class TourReview extends Model<TourReviewAttributes, TourReviewCreationAttributes> implements TourReviewAttributes {
  declare id: string;
  declare acentaId: string;
  declare tourId: string;
  declare customerId: string;
  declare rating: number;
  declare title: string | null;
  declare comment: string | null;
  declare status: TourReviewStatus;
  declare verifiedBooking: boolean;
  declare agencyReply: string | null;
  declare agencyRepliedAt: Date | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

TourReview.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    acentaId: { type: DataTypes.UUID, allowNull: false },
    tourId: { type: DataTypes.UUID, allowNull: false },
    customerId: { type: DataTypes.UUID, allowNull: false },
    rating: { type: DataTypes.SMALLINT, allowNull: false },
    title: { type: DataTypes.STRING(120), allowNull: true },
    comment: { type: DataTypes.TEXT, allowNull: true },
    status: { type: DataTypes.STRING(12), allowNull: false, defaultValue: "published" },
    verifiedBooking: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    agencyReply: { type: DataTypes.TEXT, allowNull: true },
    agencyRepliedAt: { type: DataTypes.DATE, allowNull: true },
  },
  { sequelize, modelName: "TourReview", tableName: "tour_reviews" }
);
