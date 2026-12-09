import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { putOnFullPlan, removeFullPlan } from "./helpers/full-plan";
import { app } from "../app";
import { sequelize, Agency, BlogPost, Subscription, Tour, User } from "../models";

const TEST_RUN_ID = Date.now();
const createdAgencyIds: string[] = [];

async function registerAgency(suffix: string) {
  const email = `public-blog-${suffix}-${TEST_RUN_ID}@turventa.local`;
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Public Blog Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email,
      password: "testpass123",
    });
  const id = res.body.data.agency.id as string;
  const slug = res.body.data.agency.slug as string;
  createdAgencyIds.push(id);
  await putOnFullPlan(id);
  return { id, slug, token: res.body.data.token as string };
}

async function createPost(token: string, title: string) {
  const res = await request(app)
    .post("/api/blog/posts")
    .set("Authorization", `Bearer ${token}`)
    .send({ title, body: "İçerik metni." });
  return res.body.data as { id: string; slug: string };
}

afterAll(async () => {
  for (const acentaId of createdAgencyIds) {
    const posts = await BlogPost.findAll({ where: { acentaId } });
    for (const post of posts) await post.destroy();
    await Subscription.destroy({ where: { acentaId } });
    await Tour.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await removeFullPlan();
  await sequelize.close();
});

describe("blog: public visibility rules", () => {
  it("a draft post is invisible on the public endpoint and in the public list", async () => {
    const agency = await registerAgency("draft-hidden");
    const draft = await createPost(agency.token, "Yayınlanmamış Taslak");

    const detail = await request(app).get(`/api/public/agencies/${agency.slug}/blog/posts/${draft.slug}`);
    expect(detail.status).toBe(404);

    const list = await request(app).get(`/api/public/agencies/${agency.slug}/blog/posts`);
    expect(list.body.data.items.every((p: { slug: string }) => p.slug !== draft.slug)).toBe(true);
  });

  it("a scheduled post in the future is invisible; once its time has passed it becomes visible without any extra action", async () => {
    const agency = await registerAgency("scheduled");
    const post = await createPost(agency.token, "Planlanmış Yazı");
    const auth = { Authorization: `Bearer ${agency.token}` };

    const future = new Date(Date.now() + 60 * 60_000).toISOString();
    await request(app).post(`/api/blog/posts/${post.id}/schedule`).set(auth).send({ publishAt: future });

    const beforeDue = await request(app).get(`/api/public/agencies/${agency.slug}/blog/posts/${post.slug}`);
    expect(beforeDue.status).toBe(404);

    // Simulate time passing: move published_at into the past directly
    // (the API itself refuses to schedule in the past, by design).
    const row = await BlogPost.findByPk(post.id);
    row!.publishedAt = new Date(Date.now() - 60_000);
    await row!.save();

    const afterDue = await request(app).get(`/api/public/agencies/${agency.slug}/blog/posts/${post.slug}`);
    expect(afterDue.status).toBe(200);
    expect(afterDue.body.data.post.title).toBe("Planlanmış Yazı");
  });

  it("an unpublished (archived) post disappears from public content again", async () => {
    const agency = await registerAgency("archived");
    const post = await createPost(agency.token, "Kaldırılacak Yazı");
    const auth = { Authorization: `Bearer ${agency.token}` };

    await request(app).post(`/api/blog/posts/${post.id}/publish`).set(auth);
    const whilePublished = await request(app).get(`/api/public/agencies/${agency.slug}/blog/posts/${post.slug}`);
    expect(whilePublished.status).toBe(200);

    await request(app).post(`/api/blog/posts/${post.id}/archive`).set(auth);
    const afterArchive = await request(app).get(`/api/public/agencies/${agency.slug}/blog/posts/${post.slug}`);
    expect(afterArchive.status).toBe(404);
  });

  it("returns a real 404 for an unknown post slug and an unknown agency slug", async () => {
    const agency = await registerAgency("real-404");
    const unknownPost = await request(app).get(`/api/public/agencies/${agency.slug}/blog/posts/olmayan-yazi`);
    expect(unknownPost.status).toBe(404);

    const unknownAgency = await request(app).get(`/api/public/agencies/does-not-exist-${TEST_RUN_ID}/blog/posts`);
    expect(unknownAgency.status).toBe(404);
  });

  it("the sitemap endpoint lists only published/due posts, never drafts or future-scheduled ones", async () => {
    const agency = await registerAgency("sitemap");
    const auth = { Authorization: `Bearer ${agency.token}` };

    const published = await createPost(agency.token, "Sitemap Yayında");
    await request(app).post(`/api/blog/posts/${published.id}/publish`).set(auth);

    const draft = await createPost(agency.token, "Sitemap Taslak");
    void draft;

    const future = await createPost(agency.token, "Sitemap Gelecek");
    await request(app)
      .post(`/api/blog/posts/${future.id}/schedule`)
      .set(auth)
      .send({ publishAt: new Date(Date.now() + 60 * 60_000).toISOString() });

    const sitemap = await request(app).get(`/api/public/agencies/${agency.slug}/blog/sitemap-entries`);
    const slugs = sitemap.body.data.map((e: { slug: string }) => e.slug);
    expect(slugs).toContain(published.slug);
    expect(slugs).not.toContain(draft.slug);
    expect(slugs).not.toContain(future.slug);
  });
});
