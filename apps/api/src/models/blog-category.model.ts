import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import type { BlogScope } from "@turventa/shared";

export interface BlogCategoryAttributes {
  id: string;
  scope: BlogScope;
  acentaId: string | null;
  name: string;
  slug: string;
  description: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type BlogCategoryCreationAttributes = Optional<
  BlogCategoryAttributes,
  "id" | "description" | "createdAt" | "updatedAt"
>;

export class BlogCategory
  extends Model<BlogCategoryAttributes, BlogCategoryCreationAttributes>
  implements BlogCategoryAttributes
{
  declare id: string;
  declare scope: BlogScope;
  declare acentaId: string | null;
  declare name: string;
  declare slug: string;
  declare description: string | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

BlogCategory.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    scope: { type: DataTypes.STRING(10), allowNull: false },
    acentaId: { type: DataTypes.UUID, allowNull: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    slug: { type: DataTypes.STRING(120), allowNull: false },
    description: { type: DataTypes.STRING(300), allowNull: true },
  },
  {
    sequelize,
    modelName: "BlogCategory",
    tableName: "blog_categories",
  }
);
