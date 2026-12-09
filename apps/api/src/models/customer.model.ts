import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type CustomerSource = "manual" | "website";

export interface CustomerAttributes {
  id: string;
  acentaId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  city: string | null;
  /** Set once, at row creation, never rewritten afterward — 'manual' for a
   * dashboard-added customer, 'website' for a self-service portal
   * registration, null ("Bilinmiyor") for rows that predate this field. */
  source: CustomerSource | null;
  tags: string[];
  /** Null for a customer the agency added manually (phone/in-person) or who
   * booked before accounts existed — they have no portal login yet. Set the
   * first time this row is "claimed" via registration under the same email. */
  passwordHash: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type CustomerCreationAttributes = Optional<
  CustomerAttributes,
  "id" | "phone" | "city" | "source" | "tags" | "passwordHash" | "createdAt" | "updatedAt"
>;

export class Customer
  extends Model<CustomerAttributes, CustomerCreationAttributes>
  implements CustomerAttributes
{
  declare id: string;
  declare acentaId: string;
  declare firstName: string;
  declare lastName: string;
  declare email: string;
  declare phone: string | null;
  declare city: string | null;
  declare source: CustomerSource | null;
  declare tags: string[];
  declare passwordHash: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Customer.init(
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
    firstName: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    lastName: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: { isEmail: true },
    },
    phone: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    source: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    tags: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      allowNull: false,
      defaultValue: [],
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "Customer",
    tableName: "customers",
  }
);
