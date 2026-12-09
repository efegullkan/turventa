import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type CustomerTaskPriority = "low" | "normal" | "high";
export type CustomerTaskStatus = "pending" | "completed" | "cancelled";

export interface CustomerTaskAttributes {
  id: string;
  acentaId: string;
  customerId: string;
  title: string;
  description: string | null;
  dueAt: Date;
  priority: CustomerTaskPriority;
  status: CustomerTaskStatus;
  createdByUserId: string;
  completedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type CustomerTaskCreationAttributes = Optional<
  CustomerTaskAttributes,
  "id" | "description" | "priority" | "status" | "completedAt" | "createdAt" | "updatedAt"
>;

export class CustomerTask
  extends Model<CustomerTaskAttributes, CustomerTaskCreationAttributes>
  implements CustomerTaskAttributes
{
  declare id: string;
  declare acentaId: string;
  declare customerId: string;
  declare title: string;
  declare description: string | null;
  declare dueAt: Date;
  declare priority: CustomerTaskPriority;
  declare status: CustomerTaskStatus;
  declare createdByUserId: string;
  declare completedAt: Date | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

CustomerTask.init(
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
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    dueAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    priority: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "normal",
    },
    status: {
      type: DataTypes.STRING(15),
      allowNull: false,
      defaultValue: "pending",
    },
    createdByUserId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "CustomerTask",
    tableName: "customer_tasks",
  }
);
