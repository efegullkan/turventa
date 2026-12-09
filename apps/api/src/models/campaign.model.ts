import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type DiscountType = "percentage" | "fixed";
export type CampaignStatus = "draft" | "active" | "paused" | "archived";

export interface CampaignAttributes {
  id: string;
  acentaId: string;
  name: string;
  description: string | null;
  shortPromoText: string | null;
  bannerImageUrl: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  minimumAmount: number | null;
  startAt: Date;
  endAt: Date;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  appliesToAllTours: boolean;
  requiresCode: boolean;
  showOnPublicSite: boolean;
  showOnHomepageBanner: boolean;
  showDiscountTagOnCards: boolean;
  priority: number;
  terms: string | null;
  status: CampaignStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

export type CampaignCreationAttributes = Optional<
  CampaignAttributes,
  | "id"
  | "description"
  | "shortPromoText"
  | "bannerImageUrl"
  | "maxDiscountAmount"
  | "minimumAmount"
  | "usageLimit"
  | "perCustomerLimit"
  | "appliesToAllTours"
  | "requiresCode"
  | "showOnPublicSite"
  | "showOnHomepageBanner"
  | "showDiscountTagOnCards"
  | "priority"
  | "terms"
  | "status"
  | "createdAt"
  | "updatedAt"
>;

export class Campaign extends Model<CampaignAttributes, CampaignCreationAttributes> implements CampaignAttributes {
  declare id: string;
  declare acentaId: string;
  declare name: string;
  declare description: string | null;
  declare shortPromoText: string | null;
  declare bannerImageUrl: string | null;
  declare discountType: DiscountType;
  declare discountValue: number;
  declare maxDiscountAmount: number | null;
  declare minimumAmount: number | null;
  declare startAt: Date;
  declare endAt: Date;
  declare usageLimit: number | null;
  declare perCustomerLimit: number | null;
  declare appliesToAllTours: boolean;
  declare requiresCode: boolean;
  declare showOnPublicSite: boolean;
  declare showOnHomepageBanner: boolean;
  declare showDiscountTagOnCards: boolean;
  declare priority: number;
  declare terms: string | null;
  declare status: CampaignStatus;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Campaign.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    acentaId: { type: DataTypes.UUID, allowNull: false },
    name: { type: DataTypes.STRING(150), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    shortPromoText: { type: DataTypes.STRING(200), allowNull: true },
    bannerImageUrl: { type: DataTypes.STRING(500), allowNull: true },
    discountType: { type: DataTypes.STRING(10), allowNull: false },
    discountValue: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    maxDiscountAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    minimumAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    startAt: { type: DataTypes.DATE, allowNull: false },
    endAt: { type: DataTypes.DATE, allowNull: false },
    usageLimit: { type: DataTypes.INTEGER, allowNull: true },
    perCustomerLimit: { type: DataTypes.INTEGER, allowNull: true },
    appliesToAllTours: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    requiresCode: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    showOnPublicSite: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    showOnHomepageBanner: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    showDiscountTagOnCards: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    priority: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    terms: { type: DataTypes.TEXT, allowNull: true },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "draft" },
  },
  { sequelize, modelName: "Campaign", tableName: "campaigns" }
);
