import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import type { WebsitePageType } from "@turventa/shared";

export interface WebsitePageMetaAttributes {
  id: string;
  acentaId: string;
  pageType: WebsitePageType;
  seoTitle: string | null;
  seoDescription: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type WebsitePageMetaCreationAttributes = Optional<
  WebsitePageMetaAttributes,
  "id" | "seoTitle" | "seoDescription" | "createdAt" | "updatedAt"
>;

export class WebsitePageMeta
  extends Model<WebsitePageMetaAttributes, WebsitePageMetaCreationAttributes>
  implements WebsitePageMetaAttributes
{
  declare id: string;
  declare acentaId: string;
  declare pageType: WebsitePageType;
  declare seoTitle: string | null;
  declare seoDescription: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

WebsitePageMeta.init(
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
    },
    seoTitle: {
      type: DataTypes.STRING(70),
      allowNull: true,
    },
    seoDescription: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "WebsitePageMeta",
    tableName: "website_page_meta",
  }
);
