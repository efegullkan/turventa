import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export interface AssetAttributes {
  id: string;
  acentaId: string;
  url: string;
  fileName: string;
  /** Bytes on disk; what an agency's storage usage adds up. */
  sizeBytes: number;
  altText: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type AssetCreationAttributes = Optional<
  AssetAttributes,
  "id" | "altText" | "sizeBytes" | "createdAt" | "updatedAt"
>;

export class Asset extends Model<AssetAttributes, AssetCreationAttributes> implements AssetAttributes {
  declare id: string;
  declare acentaId: string;
  declare url: string;
  declare fileName: string;
  declare sizeBytes: number;
  declare altText: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Asset.init(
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
    url: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    fileName: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    sizeBytes: {
      type: DataTypes.BIGINT,
      allowNull: false,
      defaultValue: 0,
      get() {
        return Number(this.getDataValue("sizeBytes"));
      },
    },
    altText: {
      type: DataTypes.STRING(300),
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "Asset",
    tableName: "assets",
  }
);
