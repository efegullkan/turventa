import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import type { WebsiteNavItemKind } from "@turventa/shared";

export interface WebsiteNavItemAttributes {
  id: string;
  acentaId: string;
  label: string;
  kind: WebsiteNavItemKind;
  target: string;
  position: number;
  isVisible: boolean;
  isSystem: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export type WebsiteNavItemCreationAttributes = Optional<
  WebsiteNavItemAttributes,
  "id" | "position" | "isVisible" | "isSystem" | "createdAt" | "updatedAt"
>;

export class WebsiteNavItem
  extends Model<WebsiteNavItemAttributes, WebsiteNavItemCreationAttributes>
  implements WebsiteNavItemAttributes
{
  declare id: string;
  declare acentaId: string;
  declare label: string;
  declare kind: WebsiteNavItemKind;
  declare target: string;
  declare position: number;
  declare isVisible: boolean;
  declare isSystem: boolean;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

WebsiteNavItem.init(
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
    label: {
      type: DataTypes.STRING(60),
      allowNull: false,
    },
    kind: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    target: {
      type: DataTypes.STRING(500),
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
    isSystem: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    sequelize,
    modelName: "WebsiteNavItem",
    tableName: "website_nav_items",
  }
);
