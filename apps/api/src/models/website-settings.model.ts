import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import type { WebsiteStatus } from "@turventa/shared";

export interface WebsiteSettingsAttributes {
  id: string;
  acentaId: string;
  status: WebsiteStatus;
  draftTheme: Record<string, unknown>;
  publishedSnapshot: Record<string, unknown> | null;
  lastSavedAt: Date | null;
  publishedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type WebsiteSettingsCreationAttributes = Optional<
  WebsiteSettingsAttributes,
  "id" | "status" | "draftTheme" | "publishedSnapshot" | "lastSavedAt" | "publishedAt" | "createdAt" | "updatedAt"
>;

export class WebsiteSettings
  extends Model<WebsiteSettingsAttributes, WebsiteSettingsCreationAttributes>
  implements WebsiteSettingsAttributes
{
  declare id: string;
  declare acentaId: string;
  declare status: WebsiteStatus;
  declare draftTheme: Record<string, unknown>;
  declare publishedSnapshot: Record<string, unknown> | null;
  declare lastSavedAt: Date | null;
  declare publishedAt: Date | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

WebsiteSettings.init(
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
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "draft",
    },
    draftTheme: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    publishedSnapshot: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    lastSavedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    publishedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "WebsiteSettings",
    tableName: "website_settings",
  }
);
