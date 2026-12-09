import type { BlogCategoryDTO, BlogPostDTO, BlogPostSummaryDTO, BlogTagDTO } from "@turventa/shared";
import { BlogCategory } from "../models/blog-category.model";
import { BlogTag } from "../models/blog-tag.model";
import { BlogPost } from "../models/blog-post.model";
import { computeReadMinutes } from "./blog";

export function serializeBlogCategory(category: BlogCategory, postCount = 0): BlogCategoryDTO {
  return {
    id: category.id,
    scope: category.scope,
    name: category.name,
    slug: category.slug,
    description: category.description,
    postCount,
  };
}

export function serializeBlogTag(tag: BlogTag, postCount = 0): BlogTagDTO {
  return {
    id: tag.id,
    scope: tag.scope,
    name: tag.name,
    slug: tag.slug,
    postCount,
  };
}

type PostWithAssociations = BlogPost & { category?: BlogCategory | null; tags?: BlogTag[] };

export function serializeBlogPostSummary(post: PostWithAssociations): BlogPostSummaryDTO {
  return {
    id: post.id,
    scope: post.scope,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    coverImageUrl: post.coverImageUrl,
    coverImageAlt: post.coverImageAlt,
    status: post.status,
    publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
    updatedAt: post.updatedAt.toISOString(),
    readMinutes: computeReadMinutes(post.body),
    category: post.category ? { id: post.category.id, name: post.category.name, slug: post.category.slug } : null,
    tags: (post.tags ?? []).map((tag) => ({ id: tag.id, name: tag.name, slug: tag.slug })),
  };
}

export function serializeBlogPost(post: PostWithAssociations): BlogPostDTO {
  return {
    ...serializeBlogPostSummary(post),
    body: post.body,
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
    createdAt: post.createdAt.toISOString(),
  };
}
