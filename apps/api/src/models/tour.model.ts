import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type TourStatus = "published" | "draft" | "inactive";

export interface TourAttributes {
  id: string;
  acentaId: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  location: string;
  categoryId: string;
  pricePerPerson: number;
  currency: string;
  durationDays: number;
  durationNights: number;
  capacity: number;
  startDate: string;
  endDate: string;
  coverImageUrl: string | null;
  galleryImages: string[] | null;
  included: string | null;
  excluded: string | null;
  itinerary: string | null;
  importantInfo: string | null;
  status: TourStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

export type TourCreationAttributes = Optional<
  TourAttributes,
  | "id"
  | "status"
  | "coverImageUrl"
  | "galleryImages"
  | "included"
  | "excluded"
  | "itinerary"
  | "importantInfo"
  | "createdAt"
  | "updatedAt"
>;

export class Tour extends Model<TourAttributes, TourCreationAttributes> implements TourAttributes {
  declare id: string;
  declare acentaId: string;
  declare name: string;
  declare slug: string;
  declare shortDescription: string;
  declare description: string;
  declare location: string;
  declare categoryId: string;
  declare pricePerPerson: number;
  declare currency: string;
  declare durationDays: number;
  declare durationNights: number;
  declare capacity: number;
  declare startDate: string;
  declare endDate: string;
  declare coverImageUrl: string | null;
  declare galleryImages: string[] | null;
  declare included: string | null;
  declare excluded: string | null;
  declare itinerary: string | null;
  declare importantInfo: string | null;
  declare status: TourStatus;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Tour.init(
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
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(220),
      allowNull: false,
      unique: true,
    },
    shortDescription: {
      type: DataTypes.STRING(300),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    location: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    pricePerPerson: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: "TRY",
    },
    durationDays: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    durationNights: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    capacity: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    startDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    endDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    coverImageUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    galleryImages: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: null,
    },
    included: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    excluded: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    itinerary: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    importantInfo: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("published", "draft", "inactive"),
      allowNull: false,
      defaultValue: "draft",
    },
  },
  {
    sequelize,
    modelName: "Tour",
    tableName: "tours",
  }
);
