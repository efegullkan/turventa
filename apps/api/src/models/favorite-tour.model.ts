import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export interface FavoriteTourAttributes {
  id: string;
  acentaId: string;
  customerId: string;
  tourId: string;
  createdAt?: Date;
}

export type FavoriteTourCreationAttributes = Optional<FavoriteTourAttributes, "id" | "createdAt">;

export class FavoriteTour
  extends Model<FavoriteTourAttributes, FavoriteTourCreationAttributes>
  implements FavoriteTourAttributes
{
  declare id: string;
  declare acentaId: string;
  declare customerId: string;
  declare tourId: string;
  declare readonly createdAt: Date;
}

FavoriteTour.init(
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
    customerId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    tourId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: "FavoriteTour",
    tableName: "favorite_tours",
    updatedAt: false,
  }
);
