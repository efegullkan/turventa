import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type AuthTokenType = "password_reset" | "email_verify";

export interface AuthTokenAttributes {
  id: string;
  userId: string;
  type: AuthTokenType;
  /** SHA-256 of the emailed token — the token itself is never stored. */
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt?: Date;
}

export type AuthTokenCreationAttributes = Optional<AuthTokenAttributes, "id" | "usedAt" | "createdAt">;

export class AuthToken extends Model<AuthTokenAttributes, AuthTokenCreationAttributes> implements AuthTokenAttributes {
  declare id: string;
  declare userId: string;
  declare type: AuthTokenType;
  declare tokenHash: string;
  declare expiresAt: Date;
  declare usedAt: Date | null;
  declare readonly createdAt: Date;
}

AuthToken.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    type: { type: DataTypes.STRING(20), allowNull: false },
    tokenHash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    usedAt: { type: DataTypes.DATE, allowNull: true },
  },
  { sequelize, modelName: "AuthToken", tableName: "auth_tokens", updatedAt: false }
);
