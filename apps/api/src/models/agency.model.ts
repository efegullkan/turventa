import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export interface AgencyAttributes {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  description: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  websiteUrl: string | null;
  onboardingStep: number;
  onboardingCompletedAt: Date | null;
  status: AgencyStatus;
  suspendedAt: Date | null;
  suspendedReason: string | null;
  /** Storage allowance in MB set by the platform team for this agency alone; NULL = follow the plan. */
  storageQuotaMb: number | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type AgencyStatus = "active" | "suspended";

export type AgencyCreationAttributes = Optional<
  AgencyAttributes,
  | "id"
  | "logoUrl"
  | "primaryColor"
  | "secondaryColor"
  | "description"
  | "phone"
  | "email"
  | "address"
  | "city"
  | "instagramUrl"
  | "facebookUrl"
  | "websiteUrl"
  | "onboardingStep"
  | "onboardingCompletedAt"
  | "status"
  | "suspendedAt"
  | "suspendedReason"
  | "storageQuotaMb"
  | "createdAt"
  | "updatedAt"
>;

export class Agency extends Model<AgencyAttributes, AgencyCreationAttributes> implements AgencyAttributes {
  declare id: string;
  declare name: string;
  declare slug: string;
  declare logoUrl: string | null;
  declare primaryColor: string | null;
  declare secondaryColor: string | null;
  declare description: string | null;
  declare phone: string | null;
  declare email: string | null;
  declare address: string | null;
  declare city: string | null;
  declare instagramUrl: string | null;
  declare facebookUrl: string | null;
  declare websiteUrl: string | null;
  declare onboardingStep: number;
  declare onboardingCompletedAt: Date | null;
  declare status: AgencyStatus;
  declare suspendedAt: Date | null;
  declare suspendedReason: string | null;
  declare storageQuotaMb: number | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Agency.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true,
    },
    logoUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    primaryColor: {
      type: DataTypes.STRING(7),
      allowNull: true,
      defaultValue: "#4F6BFF",
    },
    secondaryColor: {
      type: DataTypes.STRING(7),
      allowNull: true,
      defaultValue: "#172554",
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    phone: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    address: {
      type: DataTypes.STRING(300),
      allowNull: true,
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    instagramUrl: {
      type: DataTypes.STRING(300),
      allowNull: true,
    },
    facebookUrl: {
      type: DataTypes.STRING(300),
      allowNull: true,
    },
    websiteUrl: {
      type: DataTypes.STRING(300),
      allowNull: true,
    },
    onboardingStep: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    onboardingCompletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "active",
    },
    suspendedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    suspendedReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    storageQuotaMb: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "Agency",
    tableName: "agencies",
  }
);
