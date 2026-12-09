import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import type { BlogScope } from "@turventa/shared";

export interface BlogTagAttributes {
  id: string;
  scope: BlogScope;
  acentaId: string | null;
  name: string;
  slug: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type BlogTagCreationAttributes = Optional<BlogTagAttributes, "id" | "createdAt" | "updatedAt">;

export class BlogTag extends Model<BlogTagAttributes, BlogTagCreationAttributes> implements BlogTagAttributes {
  declare id: string;
  declare scope: BlogScope;
  declare acentaId: string | null;
  declare name: string;
  declare slug: string;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

BlogTag.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    scope: { type: DataTypes.STRING(10), allowNull: false },
    acentaId: { type: DataTypes.UUID, allowNull: true },
    name: { type: DataTypes.STRING(60), allowNull: false },
    slug: { type: DataTypes.STRING(80), allowNull: false },
  },
  {
    sequelize,
    modelName: "BlogTag",
    tableName: "blog_tags",
  }
);
