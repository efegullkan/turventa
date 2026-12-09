import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type CustomerActivityKind = "manual" | "system";

/** Manual: user-authored, freely chosen when logging an interaction.
 * System: auto-generated audit entries — never user-created. */
export type CustomerActivityType =
  | "note"
  | "call"
  | "customer_replied"
  | "booking_created"
  | "booking_status_changed"
  | "task_created"
  | "task_completed";

export interface CustomerActivityAttributes {
  id: string;
  acentaId: string;
  customerId: string;
  kind: CustomerActivityKind;
  type: CustomerActivityType;
  title: string;
  description: string | null;
  eventAt: Date;
  createdByUserId: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type CustomerActivityCreationAttributes = Optional<
  CustomerActivityAttributes,
  "id" | "description" | "createdByUserId" | "createdAt" | "updatedAt"
>;

export class CustomerActivity
  extends Model<CustomerActivityAttributes, CustomerActivityCreationAttributes>
  implements CustomerActivityAttributes
{
  declare id: string;
  declare acentaId: string;
  declare customerId: string;
  declare kind: CustomerActivityKind;
  declare type: CustomerActivityType;
  declare title: string;
  declare description: string | null;
  declare eventAt: Date;
  declare createdByUserId: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

CustomerActivity.init(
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
    kind: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING(40),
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
    eventAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    createdByUserId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "CustomerActivity",
    tableName: "customer_activities",
  }
);
