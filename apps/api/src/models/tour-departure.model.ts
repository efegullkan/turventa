import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type TourDepartureStatus = "active" | "inactive" | "cancelled";

export interface TourDepartureAttributes {
  id: string;
  tourId: string;
  startDate: string;
  endDate: string;
  capacity: number;
  adultPrice: number;
  childPrice: number;
  status: TourDepartureStatus;
  meetingPoint: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type TourDepartureCreationAttributes = Optional<
  TourDepartureAttributes,
  "id" | "status" | "meetingPoint" | "createdAt" | "updatedAt"
>;

export class TourDeparture
  extends Model<TourDepartureAttributes, TourDepartureCreationAttributes>
  implements TourDepartureAttributes
{
  declare id: string;
  declare tourId: string;
  declare startDate: string;
  declare endDate: string;
  declare capacity: number;
  declare adultPrice: number;
  declare childPrice: number;
  declare status: TourDepartureStatus;
  declare meetingPoint: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

TourDeparture.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tourId: {
      type: DataTypes.UUID,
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
    capacity: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    adultPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    childPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("active", "inactive", "cancelled"),
      allowNull: false,
      defaultValue: "active",
    },
    meetingPoint: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "TourDeparture",
    tableName: "tour_departures",
  }
);
