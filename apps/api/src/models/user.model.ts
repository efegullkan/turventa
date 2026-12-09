import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import type { PermissionKey } from "@turventa/shared";

export type UserRole = "admin" | "member";

export interface UserAttributes {
  id: string;
  acentaId: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  /** Granted dashboard permissions — only consulted for `member` users. */
  permissions: PermissionKey[];
  isActive: boolean;
  lastLoginAt: Date | null;
  /** When the owner of the address proved it (null until they click the emailed link). */
  emailVerifiedAt: Date | null;
  /** When the user accepted the legal texts, and which version (see LEGAL_VERSION). */
  termsAcceptedAt: Date | null;
  termsVersion: string | null;
  /** Bumped when a password changes; sessions signed with an older value stop working. */
  tokenVersion: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export type UserCreationAttributes = Optional<
  UserAttributes,
  "id" | "role" | "permissions" | "isActive" | "lastLoginAt" | "emailVerifiedAt" | "termsAcceptedAt" | "termsVersion" | "tokenVersion" | "createdAt" | "updatedAt"
>;

export class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  declare id: string;
  declare acentaId: string;
  declare firstName: string;
  declare lastName: string;
  declare email: string;
  declare passwordHash: string;
  declare role: UserRole;
  declare permissions: PermissionKey[];
  declare isActive: boolean;
  declare lastLoginAt: Date | null;
  declare emailVerifiedAt: Date | null;
  declare termsAcceptedAt: Date | null;
  declare termsVersion: string | null;
  declare tokenVersion: number;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

User.init(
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
      unique: true,
      validate: { isEmail: true },
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM("admin", "member"),
      allowNull: false,
      defaultValue: "admin",
    },
    permissions: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    lastLoginAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    emailVerifiedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    termsAcceptedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    termsVersion: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    tokenVersion: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    sequelize,
    modelName: "User",
    tableName: "users",
  }
);
