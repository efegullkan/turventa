import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export interface SuperAdminAttributes {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export type SuperAdminCreationAttributes = Optional<
  SuperAdminAttributes,
  "id" | "isActive" | "createdAt" | "updatedAt"
>;

/** A platform owner account. Deliberately NOT part of the `users` table —
 * see the 20260101000016 migration for why. */
export class SuperAdmin
  extends Model<SuperAdminAttributes, SuperAdminCreationAttributes>
  implements SuperAdminAttributes
{
  declare id: string;
  declare name: string;
  declare email: string;
  declare passwordHash: string;
  declare isActive: boolean;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

SuperAdmin.init(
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
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    sequelize,
    modelName: "SuperAdmin",
    tableName: "super_admins",
  }
);
