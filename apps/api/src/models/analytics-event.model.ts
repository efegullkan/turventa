import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type AnalyticsEventType =
  | "page_view"
  | "tour_view"
  | "campaign_view"
  | "campaign_click"
  | "booking_form_start"
  | "discount_code_applied"
  | "booking_submit"
  | "booking_success";

export interface AnalyticsEventAttributes {
  id: string;
  acentaId: string;
  type: AnalyticsEventType;
  sessionId: string;
  path: string | null;
  tourId: string | null;
  campaignId: string | null;
  discountCodeId: string | null;
  bookingId: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  eventId: string | null;
  createdAt?: Date;
}

export type AnalyticsEventCreationAttributes = Optional<
  AnalyticsEventAttributes,
  | "id"
  | "path"
  | "tourId"
  | "campaignId"
  | "discountCodeId"
  | "bookingId"
  | "utmSource"
  | "utmMedium"
  | "utmCampaign"
  | "eventId"
  | "createdAt"
>;

export class AnalyticsEvent
  extends Model<AnalyticsEventAttributes, AnalyticsEventCreationAttributes>
  implements AnalyticsEventAttributes
{
  declare id: string;
  declare acentaId: string;
  declare type: AnalyticsEventType;
  declare sessionId: string;
  declare path: string | null;
  declare tourId: string | null;
  declare campaignId: string | null;
  declare discountCodeId: string | null;
  declare bookingId: string | null;
  declare utmSource: string | null;
  declare utmMedium: string | null;
  declare utmCampaign: string | null;
  declare eventId: string | null;
  declare readonly createdAt: Date;
}

AnalyticsEvent.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    acentaId: { type: DataTypes.UUID, allowNull: false },
    type: { type: DataTypes.STRING(30), allowNull: false },
    sessionId: { type: DataTypes.STRING(100), allowNull: false },
    path: { type: DataTypes.STRING(500), allowNull: true },
    tourId: { type: DataTypes.UUID, allowNull: true },
    campaignId: { type: DataTypes.UUID, allowNull: true },
    discountCodeId: { type: DataTypes.UUID, allowNull: true },
    bookingId: { type: DataTypes.UUID, allowNull: true },
    utmSource: { type: DataTypes.STRING(100), allowNull: true },
    utmMedium: { type: DataTypes.STRING(100), allowNull: true },
    utmCampaign: { type: DataTypes.STRING(100), allowNull: true },
    eventId: { type: DataTypes.STRING(60), allowNull: true },
  },
  { sequelize, modelName: "AnalyticsEvent", tableName: "analytics_events", updatedAt: false }
);
