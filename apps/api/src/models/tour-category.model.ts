import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export interface TourCategoryAttributes {
  id: string;
  acentaId: string;
  name: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type TourCategoryCreationAttributes = Optional<TourCategoryAttributes, "id" | "createdAt" | "updatedAt">;

/** A tour category, scoped to one agency. Standard categories are lazily
 * seeded per agency (see tour-categories.service.ts) rather than shared
 * globally — every agency owns and can freely rename/add/remove its own
 * list. Names only need to be unique within one agency (DB-enforced, see
 * the 20260101000044 migration). */
export class TourCategory
  extends Model<TourCategoryAttributes, TourCategoryCreationAttributes>
  implements TourCategoryAttributes
{
  declare id: string;
  declare acentaId: string;
  declare name: string;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

TourCategory.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    acentaId: { type: DataTypes.UUID, allowNull: false },
    name: { type: DataTypes.STRING(100), allowNull: false },
  },
  { sequelize, modelName: "TourCategory", tableName: "tour_categories" }
);
