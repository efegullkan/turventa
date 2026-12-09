import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type BookingPaymentType = "payment" | "refund";

export interface BookingPaymentAttributes {
  id: string;
  acentaId: string;
  bookingId: string;
  type: BookingPaymentType;
  amount: number;
  note: string | null;
  createdByUserId: string | null;
  createdAt?: Date;
}

export type BookingPaymentCreationAttributes = Optional<
  BookingPaymentAttributes,
  "id" | "note" | "createdByUserId" | "createdAt"
>;

export class BookingPayment
  extends Model<BookingPaymentAttributes, BookingPaymentCreationAttributes>
  implements BookingPaymentAttributes
{
  declare id: string;
  declare acentaId: string;
  declare bookingId: string;
  declare type: BookingPaymentType;
  declare amount: number;
  declare note: string | null;
  declare createdByUserId: string | null;
  declare readonly createdAt: Date;
}

BookingPayment.init(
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
    bookingId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    createdByUserId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "BookingPayment",
    tableName: "booking_payments",
    updatedAt: false,
  }
);
