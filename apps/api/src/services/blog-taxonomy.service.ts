import { BlogCategory, BlogPost, BlogPostTag, BlogTag } from "../models";
import { AppError } from "../utils/app-error";
import { slugify } from "../utils/slugify";
import { BlogOwner, BlogTaxonomyInput, ownerWhere } from "../utils/blog";

async function resolveUniqueCategorySlug(owner: BlogOwner, desired: string, excludeId?: string): Promise<string> {
  const base = desired || "kategori";
  let candidate = base;
  let suffix = 2;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const existing = await BlogCategory.findOne({ where: { ...ownerWhere(owner), slug: candidate } });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  throw new AppError("Benzersiz bir kategori bağlantısı oluşturulamadı.", 500);
}

async function resolveUniqueTagSlug(owner: BlogOwner, desired: string, excludeId?: string): Promise<string> {
  const base = desired || "etiket";
  let candidate = base;
  let suffix = 2;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const existing = await BlogTag.findOne({ where: { ...ownerWhere(owner), slug: candidate } });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  throw new AppError("Benzersiz bir etiket bağlantısı oluşturulamadı.", 500);
}

export async function listBlogCategories(owner: BlogOwner): Promise<Array<{ category: BlogCategory; postCount: number }>> {
  const categories = await BlogCategory.findAll({ where: ownerWhere(owner), order: [["name", "ASC"]] });
  const counts = await BlogPost.findAll({
    where: ownerWhere(owner),
    attributes: ["categoryId"],
    raw: true,
  });
  const countMap = new Map<string, number>();
  for (const row of counts as unknown as Array<{ categoryId: string | null }>) {
    if (!row.categoryId) continue;
    countMap.set(row.categoryId, (countMap.get(row.categoryId) ?? 0) + 1);
  }
  return categories.map((category) => ({ category, postCount: countMap.get(category.id) ?? 0 }));
}

export async function createBlogCategory(owner: BlogOwner, input: BlogTaxonomyInput): Promise<BlogCategory> {
  const slugBase = slugify(input.slug ?? input.name) || slugify(input.name);
  const slug = await resolveUniqueCategorySlug(owner, slugBase);
  return BlogCategory.create({ ...ownerWhere(owner), name: input.name, slug, description: input.description });
}

async function findOwnedCategory(owner: BlogOwner, id: string): Promise<BlogCategory> {
  const category = await BlogCategory.findOne({ where: { id, ...ownerWhere(owner) } });
  if (!category) throw new AppError("Kategori bulunamadı.", 404);
  return category;
}

export async function updateBlogCategory(owner: BlogOwner, id: string, input: BlogTaxonomyInput): Promise<BlogCategory> {
  const category = await findOwnedCategory(owner, id);
  const desiredSlug = slugify(input.slug ?? input.name) || slugify(input.name);
  category.name = input.name;
  category.description = input.description;
  if (desiredSlug !== category.slug) {
    category.slug = await resolveUniqueCategorySlug(owner, desiredSlug, category.id);
  }
  await category.save();
  return category;
}

export async function deleteBlogCategory(owner: BlogOwner, id: string): Promise<void> {
  const category = await findOwnedCategory(owner, id);
  const postCount = await BlogPost.count({ where: { ...ownerWhere(owner), categoryId: category.id } });
  if (postCount > 0) {
    throw new AppError("Bu kategoriyi kullanan yazılar var — önce o yazıların kategorisini değiştirin.", 409);
  }
  await category.destroy();
}

export async function listBlogTags(owner: BlogOwner): Promise<Array<{ tag: BlogTag; postCount: number }>> {
  const tags = await BlogTag.findAll({ where: ownerWhere(owner), order: [["name", "ASC"]] });
  const links = await BlogPostTag.findAll({
    where: { blogTagId: tags.map((t) => t.id) },
    raw: true,
  });
  const countMap = new Map<string, number>();
  for (const row of links as unknown as Array<{ blogTagId: string }>) {
    countMap.set(row.blogTagId, (countMap.get(row.blogTagId) ?? 0) + 1);
  }
  return tags.map((tag) => ({ tag, postCount: countMap.get(tag.id) ?? 0 }));
}

export async function createBlogTag(owner: BlogOwner, input: { name: string; slug: string | null }): Promise<BlogTag> {
  const slugBase = slugify(input.slug ?? input.name) || slugify(input.name);
  const slug = await resolveUniqueTagSlug(owner, slugBase);
  return BlogTag.create({ ...ownerWhere(owner), name: input.name, slug });
}

async function findOwnedTag(owner: BlogOwner, id: string): Promise<BlogTag> {
  const tag = await BlogTag.findOne({ where: { id, ...ownerWhere(owner) } });
  if (!tag) throw new AppError("Etiket bulunamadı.", 404);
  return tag;
}

export async function updateBlogTag(owner: BlogOwner, id: string, input: { name: string; slug: string | null }): Promise<BlogTag> {
  const tag = await findOwnedTag(owner, id);
  const desiredSlug = slugify(input.slug ?? input.name) || slugify(input.name);
  tag.name = input.name;
  if (desiredSlug !== tag.slug) {
    tag.slug = await resolveUniqueTagSlug(owner, desiredSlug, tag.id);
  }
  await tag.save();
  return tag;
}

export async function deleteBlogTag(owner: BlogOwner, id: string): Promise<void> {
  const tag = await findOwnedTag(owner, id);
  const linkCount = await BlogPostTag.count({ where: { blogTagId: tag.id } });
  if (linkCount > 0) {
    throw new AppError("Bu etiketi kullanan yazılar var — önce o yazılardan etiketi kaldırın.", 409);
  }
  await tag.destroy();
}
