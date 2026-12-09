import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { putOnFullPlan, removeFullPlan } from "./helpers/full-plan";
import { app } from "../app";
import {
  sequelize,
  Agency,
  Booking,
  BlogCategory,
  BlogPost,
  BlogPostTag,
  BlogTag,
  Subscription,
  Tour,
  User,
} from "../models";

const TEST_RUN_ID = Date.now();
const createdAgencyIds: string[] = [];

async function registerAgency(suffix: string) {
  const email = `blog-${suffix}-${TEST_RUN_ID}@turventa.local`;
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Blog Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email,
      password: "testpass123",
    });
  const id = res.body.data.agency.id as string;
  const slug = res.body.data.agency.slug as string;
  createdAgencyIds.push(id);
  await putOnFullPlan(id);
  return { id, slug, token: res.body.data.token as string, email };
}

async function createDraftPost(token: string, overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post("/api/blog/posts")
    .set("Authorization", `Bearer ${token}`)
    .send({ title: "Kapadokya'da Bahar Turu", body: "Bu bir test yazısıdır.", ...overrides });
  return res;
}

afterAll(async () => {
  for (const acentaId of createdAgencyIds) {
    await BlogPostTag.destroy({ where: {}, force: true }).catch(() => undefined);
    const posts = await BlogPost.findAll({ where: { acentaId } });
    for (const post of posts) await post.destroy();
    await BlogCategory.destroy({ where: { acentaId } });
    await BlogTag.destroy({ where: { acentaId } });
    await Subscription.destroy({ where: { acentaId } });
    await Booking.destroy({ where: { acentaId } });
    await Tour.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await removeFullPlan();
  await sequelize.close();
});

describe("blog: agency ownership and CRUD", () => {
  it("requires authentication for every dashboard blog endpoint", async () => {
    const res = await request(app).get("/api/blog/posts");
    expect(res.status).toBe(401);
  });

  it("creates a draft post and can read it back", async () => {
    const agency = await registerAgency("owner-a");
    const created = await createDraftPost(agency.token);
    expect(created.status).toBe(201);
    expect(created.body.data.status).toBe("draft");
    expect(created.body.data.scope).toBe("agency");
    expect(created.body.data.slug).toBe("kapadokyada-bahar-turu");

    const fetched = await request(app)
      .get(`/api/blog/posts/${created.body.data.id}`)
      .set("Authorization", `Bearer ${agency.token}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.data.title).toBe("Kapadokya'da Bahar Turu");
  });

  it("agency A cannot read, update or delete agency B's post even knowing its id", async () => {
    const agencyA = await registerAgency("tenant-a");
    const agencyB = await registerAgency("tenant-b");

    const created = await createDraftPost(agencyA.token);
    const postId = created.body.data.id as string;

    const crossRead = await request(app)
      .get(`/api/blog/posts/${postId}`)
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(crossRead.status).toBe(404);

    const crossUpdate = await request(app)
      .patch(`/api/blog/posts/${postId}`)
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send({ title: "Ele geçirilmiş başlık" });
    expect(crossUpdate.status).toBe(404);

    const crossDelete = await request(app)
      .delete(`/api/blog/posts/${postId}`)
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(crossDelete.status).toBe(404);

    const crossPublish = await request(app)
      .post(`/api/blog/posts/${postId}/publish`)
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(crossPublish.status).toBe(404);

    // Agency A's own post is untouched.
    const stillThere = await request(app)
      .get(`/api/blog/posts/${postId}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(stillThere.body.data.title).toBe("Kapadokya'da Bahar Turu");
  });

  it("agency A's post list and category/tag list never include agency B's data", async () => {
    const agencyA = await registerAgency("list-a");
    const agencyB = await registerAgency("list-b");

    await createDraftPost(agencyA.token, { title: "A Yazısı" });
    await createDraftPost(agencyB.token, { title: "B Yazısı" });

    await request(app)
      .post("/api/blog/categories")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ name: "A Kategorisi" });
    await request(app)
      .post("/api/blog/categories")
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send({ name: "B Kategorisi" });

    const listA = await request(app).get("/api/blog/posts").set("Authorization", `Bearer ${agencyA.token}`);
    expect(listA.body.data.items.every((p: { title: string }) => p.title !== "B Yazısı")).toBe(true);

    const categoriesA = await request(app)
      .get("/api/blog/categories")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(categoriesA.body.data.every((c: { name: string }) => c.name !== "B Kategorisi")).toBe(true);
  });

  it("rejects an unauthenticated publish attempt", async () => {
    const agency = await registerAgency("no-auth-publish");
    const created = await createDraftPost(agency.token);
    const res = await request(app).post(`/api/blog/posts/${created.body.data.id}/publish`);
    expect(res.status).toBe(401);
  });

  it("walks the full status lifecycle and enforces invalid transitions", async () => {
    const agency = await registerAgency("lifecycle");
    const created = await createDraftPost(agency.token);
    const id = created.body.data.id as string;
    const auth = { Authorization: `Bearer ${agency.token}` };

    // draft -> archived is not allowed.
    const badTransition = await request(app).post(`/api/blog/posts/${id}/archive`).set(auth);
    expect(badTransition.status).toBe(409);

    const published = await request(app).post(`/api/blog/posts/${id}/publish`).set(auth);
    expect(published.status).toBe(200);
    expect(published.body.data.status).toBe("published");
    expect(published.body.data.publishedAt).not.toBeNull();

    const archived = await request(app).post(`/api/blog/posts/${id}/archive`).set(auth);
    expect(archived.status).toBe(200);
    expect(archived.body.data.status).toBe("archived");

    const restored = await request(app).post(`/api/blog/posts/${id}/restore`).set(auth);
    expect(restored.status).toBe(200);
    expect(restored.body.data.status).toBe("draft");
  });

  it("rejects scheduling in the past and accepts a future schedule", async () => {
    const agency = await registerAgency("schedule");
    const created = await createDraftPost(agency.token);
    const id = created.body.data.id as string;
    const auth = { Authorization: `Bearer ${agency.token}` };

    const past = await request(app)
      .post(`/api/blog/posts/${id}/schedule`)
      .set(auth)
      .send({ publishAt: new Date(Date.now() - 60_000).toISOString() });
    expect(past.status).toBe(422);

    const future = new Date(Date.now() + 60 * 60_000).toISOString();
    const scheduled = await request(app).post(`/api/blog/posts/${id}/schedule`).set(auth).send({ publishAt: future });
    expect(scheduled.status).toBe(200);
    expect(scheduled.body.data.status).toBe("scheduled");
  });

  it("resolves slug collisions within the same agency with a numeric suffix, and allows the same slug across different agencies", async () => {
    const agencyA = await registerAgency("slug-a");
    const agencyB = await registerAgency("slug-b");

    const first = await createDraftPost(agencyA.token, { title: "Aynı Başlık" });
    const second = await createDraftPost(agencyA.token, { title: "Aynı Başlık" });
    expect(first.body.data.slug).toBe("ayni-baslik");
    expect(second.body.data.slug).toBe("ayni-baslik-2");

    const otherAgencySame = await createDraftPost(agencyB.token, { title: "Aynı Başlık" });
    expect(otherAgencySame.body.data.slug).toBe("ayni-baslik");
  });

  it("records a previous slug and keeps it resolvable after a rename (redirect)", async () => {
    const agency = await registerAgency("redirect");
    const created = await createDraftPost(agency.token, { title: "Eski Başlık" });
    const id = created.body.data.id as string;
    const auth = { Authorization: `Bearer ${agency.token}` };

    await request(app)
      .patch(`/api/blog/posts/${id}`)
      .set(auth)
      .send({ title: "Yeni Başlık", body: "Bu bir test yazısıdır." });
    await request(app).post(`/api/blog/posts/${id}/publish`).set(auth);

    const byOldSlug = await request(app).get(`/api/public/agencies/${agency.slug}/blog/posts/eski-baslik`);
    expect(byOldSlug.status).toBe(200);
    expect(byOldSlug.body.data.redirect).toBe("yeni-baslik");

    const byNewSlug = await request(app).get(`/api/public/agencies/${agency.slug}/blog/posts/yeni-baslik`);
    expect(byNewSlug.status).toBe(200);
    expect(byNewSlug.body.data.post.title).toBe("Yeni Başlık");
  });

  it("strips HTML tags from the body server-side regardless of what the client sends", async () => {
    const agency = await registerAgency("xss");
    const created = await createDraftPost(agency.token, {
      title: "Güvenlik Testi",
      body: "Merhaba <script>alert(1)</script> **kalın** metin <img src=x onerror=alert(2)>",
    });
    expect(created.status).toBe(201);
    expect(created.body.data.body).not.toContain("<script");
    expect(created.body.data.body).not.toContain("<img");
    expect(created.body.data.body).toContain("**kalın**");
  });

  it("rejects a cover image that isn't an already-uploaded /uploads/ URL", async () => {
    const agency = await registerAgency("cover-url");
    const res = await createDraftPost(agency.token, { coverImageUrl: "javascript:alert(1)" });
    expect(res.status).toBe(422);

    const external = await createDraftPost(agency.token, { coverImageUrl: "https://evil.example.com/x.png" });
    expect(external.status).toBe(422);
  });

  it("blocks deleting a category or tag that's still in use by a post", async () => {
    const agency = await registerAgency("taxonomy-guard");
    const auth = { Authorization: `Bearer ${agency.token}` };

    const category = await request(app).post("/api/blog/categories").set(auth).send({ name: "Gezi Rehberi" });
    const tag = await request(app).post("/api/blog/tags").set(auth).send({ name: "kampanya" });

    await createDraftPost(agency.token, {
      categoryId: category.body.data.id,
      tagIds: [tag.body.data.id],
    });

    const deleteCategory = await request(app).delete(`/api/blog/categories/${category.body.data.id}`).set(auth);
    expect(deleteCategory.status).toBe(409);

    const deleteTag = await request(app).delete(`/api/blog/tags/${tag.body.data.id}`).set(auth);
    expect(deleteTag.status).toBe(409);
  });

  it("saves and returns SEO title/description", async () => {
    const agency = await registerAgency("seo");
    const created = await createDraftPost(agency.token, {
      seoTitle: "En iyi Kapadokya turu",
      seoDescription: "Bahar aylarında Kapadokya'yı keşfedin.",
    });
    expect(created.body.data.seoTitle).toBe("En iyi Kapadokya turu");
    expect(created.body.data.seoDescription).toBe("Bahar aylarında Kapadokya'yı keşfedin.");
  });
});
