import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

/** A missing key — or `true` — means the feature is included; only an
 * explicit `false` locks it. That keeps packages created before a feature
 * existed unrestricted. */
export interface PackageFeatures {
  /** CSV export of reports. */
  reporting?: boolean;
  /** Premium Travel and Adventure Discovery design directions. */
  premiumDesigns?: boolean;
  /** Funnel, traffic-source, campaign and tour-conversion reports. */
  advancedReports?: boolean;
  /** Blog management in the dashboard (existing posts stay online). */
  blog?: boolean;
  /** The departure calendar page. */
  calendar?: boolean;
  /** Answering customer reviews in public. */
  reviewReplies?: boolean;
  /** Unlike the flags above, this one is OFF unless explicitly true: hides the
   * "made with Turventa" line from the agency's public site. */
  removeBranding?: boolean;
  [key: string]: boolean | undefined;
}

export interface PackageAttributes {
  id: string;
  name: string;
  description: string | null;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  maxTours: number | null;
  maxUsers: number | null;
  maxCampaigns: number | null;
  maxBlogPosts: number | null;
  /** Storage included, in MB; NULL = unlimited. */
  maxStorageMb: number | null;
  customDomainEnabled: boolean;
  features: PackageFeatures;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export type PackageCreationAttributes = Optional<
  PackageAttributes,
  | "id"
  | "description"
  | "currency"
  | "maxTours"
  | "maxUsers"
  | "maxCampaigns"
  | "maxBlogPosts"
  | "maxStorageMb"
  | "customDomainEnabled"
  | "features"
  | "isActive"
  | "createdAt"
  | "updatedAt"
>;

/** A subscription tier — editable platform configuration, not hardcoded
 * pricing/limits. `maxTours`/`maxUsers` of NULL means unlimited. */
export class Package
  extends Model<PackageAttributes, PackageCreationAttributes>
  implements PackageAttributes
{
  declare id: string;
  declare name: string;
  declare description: string | null;
  declare monthlyPrice: number;
  declare yearlyPrice: number;
  declare currency: string;
  declare maxTours: number | null;
  declare maxUsers: number | null;
  declare maxCampaigns: number | null;
  declare maxBlogPosts: number | null;
  declare maxStorageMb: number | null;
  declare customDomainEnabled: boolean;
  declare features: PackageFeatures;
  declare isActive: boolean;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Package.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    monthlyPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    yearlyPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: "TRY",
    },
    maxTours: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    maxUsers: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    maxCampaigns: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    maxBlogPosts: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    maxStorageMb: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 500,
    },
    customDomainEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    features: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    sequelize,
    modelName: "Package",
    tableName: "packages",
  }
);
