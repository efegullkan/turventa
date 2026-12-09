import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

export interface BlogPostTagAttributes {
  blogPostId: string;
  blogTagId: string;
  createdAt?: Date;
}

export class BlogPostTag extends Model<BlogPostTagAttributes> implements BlogPostTagAttributes {
  declare blogPostId: string;
  declare blogTagId: string;
  declare readonly createdAt: Date;
}

BlogPostTag.init(
  {
    blogPostId: { type: DataTypes.UUID, primaryKey: true },
    blogTagId: { type: DataTypes.UUID, primaryKey: true },
  },
  {
    sequelize,
    modelName: "BlogPostTag",
    tableName: "blog_post_tags",
    updatedAt: false,
  }
);
