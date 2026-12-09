import { DataTypes, Model, Optional } from "sequelize";
import type { WebsiteDesignDirection } from "@turventa/shared";
import { sequelize } from "../config/database";

export interface DemoSiteAttributes {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  tagline: string | null;
  description: string | null;
  /** An https URL or a small data: image (the admin form downsizes uploads). */
  logoUrl: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  websiteUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  designDirection: WebsiteDesignDirection;
  note: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type DemoSiteCreationAttributes = Optional<
  DemoSiteAttributes,
  | "id"
  | "tagline"
  | "description"
  | "logoUrl"
  | "phone"
  | "email"
  | "address"
  | "city"
  | "instagramUrl"
  | "facebookUrl"
  | "websiteUrl"
  | "note"
  | "createdAt"
  | "updatedAt"
>;

export class DemoSite extends Model<DemoSiteAttributes, DemoSiteCreationAttributes> implements DemoSiteAttributes {
  declare id: string;
  declare slug: string;
  declare name: string;
  declare categoryId: string;
  declare tagline: string | null;
  declare description: string | null;
  declare logoUrl: string | null;
  declare phone: string | null;
  declare email: string | null;
  declare address: string | null;
  declare city: string | null;
  declare instagramUrl: string | null;
  declare facebookUrl: string | null;
  declare websiteUrl: string | null;
  declare primaryColor: string;
  declare secondaryColor: string;
  declare accentColor: string;
  declare designDirection: WebsiteDesignDirection;
  declare note: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

DemoSite.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    slug: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    categoryId: { type: DataTypes.STRING(40), allowNull: false },
    tagline: { type: DataTypes.STRING(200), allowNull: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    logoUrl: { type: DataTypes.TEXT, allowNull: true },
    phone: { type: DataTypes.STRING(40), allowNull: true },
    email: { type: DataTypes.STRING(160), allowNull: true },
    address: { type: DataTypes.STRING(255), allowNull: true },
    city: { type: DataTypes.STRING(80), allowNull: true },
    instagramUrl: { type: DataTypes.STRING(255), allowNull: true },
    facebookUrl: { type: DataTypes.STRING(255), allowNull: true },
    websiteUrl: { type: DataTypes.STRING(255), allowNull: true },
    primaryColor: { type: DataTypes.STRING(7), allowNull: false },
    secondaryColor: { type: DataTypes.STRING(7), allowNull: false },
    accentColor: { type: DataTypes.STRING(7), allowNull: false },
    designDirection: { type: DataTypes.STRING(30), allowNull: false },
    note: { type: DataTypes.TEXT, allowNull: true },
  },
  { sequelize, modelName: "DemoSite", tableName: "demo_sites" }
);
