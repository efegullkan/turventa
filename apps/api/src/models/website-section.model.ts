import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import type { WebsitePageType, WebsiteSectionType } from "@turventa/shared";

export interface WebsiteSectionAttributes {
  id: string;
  acentaId: string;
  pageType: WebsitePageType;
  type: WebsiteSectionType;
  position: number;
  isVisible: boolean;
  config: Record<string, unknown>;
  createdAt?: Date;
  updatedAt?: Date;
}

export type WebsiteSectionCreationAttributes = Optional<
  WebsiteSectionAttributes,
  "id" | "pageType" | "position" | "isVisible" | "config" | "createdAt" | "updatedAt"
>;

export class WebsiteSection
  extends Model<WebsiteSectionAttributes, WebsiteSectionCreationAttributes>
  implements WebsiteSectionAttributes
{
  declare id: string;
  declare acentaId: string;
  declare pageType: WebsitePageType;
  declare type: WebsiteSectionType;
  declare position: number;
  declare isVisible: boolean;
  declare config: Record<string, unknown>;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

WebsiteSection.init(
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
    pageType: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "home",
    },
    type: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    position: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    isVisible: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    config: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
  },
  {
    sequelize,
    modelName: "WebsiteSection",
    tableName: "website_sections",
  }
);
