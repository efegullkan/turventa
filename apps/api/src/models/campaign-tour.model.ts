import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export interface CampaignTourAttributes {
  id: string;
  campaignId: string;
  tourId: string;
  createdAt?: Date;
}

export type CampaignTourCreationAttributes = Optional<CampaignTourAttributes, "id" | "createdAt">;

export class CampaignTour
  extends Model<CampaignTourAttributes, CampaignTourCreationAttributes>
  implements CampaignTourAttributes
{
  declare id: string;
  declare campaignId: string;
  declare tourId: string;
  declare readonly createdAt: Date;
}

CampaignTour.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    campaignId: { type: DataTypes.UUID, allowNull: false },
    tourId: { type: DataTypes.UUID, allowNull: false },
  },
  { sequelize, modelName: "CampaignTour", tableName: "campaign_tours", updatedAt: false }
);
