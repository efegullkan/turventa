import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import type { BookingStatus } from "./booking.model";

export interface BookingStatusHistoryAttributes {
  id: string;
  acentaId: string;
  bookingId: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  note: string | null;
  changedByUserId: string | null;
  createdAt?: Date;
}

export type BookingStatusHistoryCreationAttributes = Optional<
  BookingStatusHistoryAttributes,
  "id" | "fromStatus" | "note" | "changedByUserId" | "createdAt"
>;

export class BookingStatusHistory
  extends Model<BookingStatusHistoryAttributes, BookingStatusHistoryCreationAttributes>
  implements BookingStatusHistoryAttributes
{
  declare id: string;
  declare acentaId: string;
  declare bookingId: string;
  declare fromStatus: BookingStatus | null;
  declare toStatus: BookingStatus;
  declare note: string | null;
  declare changedByUserId: string | null;
  declare readonly createdAt: Date;
}

BookingStatusHistory.init(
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
    fromStatus: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    toStatus: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    changedByUserId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "BookingStatusHistory",
    tableName: "booking_status_history",
    updatedAt: false,
  }
);
