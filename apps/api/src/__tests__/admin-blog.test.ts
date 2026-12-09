import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { putOnFullPlan, removeFullPlan } from "./helpers/full-plan";
import { app } from "../app";
import { sequelize, Agency, BlogCategory, BlogPost, Subscription, SuperAdmin, Tour, User } from "../models";

const TEST_RUN_ID = Date.now();
const createdAgencyIds: string[] = [];
const createdAdminIds: string[] = [];
const createdPlatformPostIds: string[] = [];
const createdPlatformCategoryIds: string[] = [];

let superAdminToken: string;
let agency: { id: string; token: string };

async function registerAgency(suffix: string) {
  const email = `admin-blog-${suffix}-${TEST_RUN_ID}@turventa.local`;
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Admin Blog Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email,
      password: "testpass123",
    });
  const id = res.body.data.agency.id as string;
  createdAgencyIds.push(id);
  await putOnFullPlan(id);
  return { id, token: res.body.data.token as string };
}

beforeAll(async () => {
  const passwordHash = await bcrypt.hash("adminpass123", 10);
  const admin = await SuperAdmin.create({
    name: `Blog Test Admin ${TEST_RUN_ID}`,
    email: `blog-super-admin-${TEST_RUN_ID}@turventa.local`,
    passwordHash,
  });
  createdAdminIds.push(admin.id);
  const login = await request(app)
    .post("/api/admin/auth/login")
    .send({ email: admin.email, password: "adminpass123" });
  superAdminToken = login.body.data.token;

  agency = await registerAgency("isolation");
});

afterAll(async () => {
  // Scoped to exactly the rows this file created — a blanket
  // scope:"platform" delete would also wipe out any real corporate blog
  // content a human has created in the meantime (there's only one
  // corporate blog, so "platform" isn't a test-run-unique boundary the way
  // an agency id is).
  await BlogPost.destroy({ where: { id: createdPlatformPostIds } });
  await BlogCategory.destroy({ where: { id: createdPlatformCategoryIds } });
  for (const acentaId of createdAgencyIds) {
    await Subscription.destroy({ where: { acentaId } });
    await Tour.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await SuperAdmin.destroy({ where: { id: createdAdminIds } });
  await removeFullPlan();
  await sequelize.close();
});

describe("blog: corporate/platform blog separation", () => {
  it("requires super-admin auth for every admin blog endpoint — an agency token never works", async () => {
    const noAuth = await request(app).get("/api/admin/blog/posts");
    expect(noAuth.status).toBe(401);

    // A validly-signed agency token still isn't a super-admin token (no
    // type:"super_admin") — rejected with 403, same as any other
    // insufficiently-privileged token against this middleware.
    const agencyToken = await request(app)
      .get("/api/admin/blog/posts")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(agencyToken.status).toBe(403);
  });

  it("an agency user cannot create, read, or write TURVENTA's corporate blog even with a crafted scope field", async () => {
    // Even if a malicious client tries to pass scope:"platform" on the
    // agency-scoped endpoint, the owner context is built from req.auth
    // server-side and never from the body — so this must still land in the
    // agency's own blog, not the corporate one.
    const created = await request(app)
      .post("/api/blog/posts")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ title: "Sahte Kurumsal Yazı", body: "deneme", scope: "platform", acentaId: null });
    expect(created.status).toBe(201);
    expect(created.body.data.scope).toBe("agency");

    // And the agency token is flatly rejected by the admin-only surface.
    const directAttempt = await request(app)
      .post("/api/admin/blog/posts")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ title: "Doğrudan Kurumsal Yazı", body: "deneme" });
    expect(directAttempt.status).toBe(403);
  });

  it("super admin can manage the corporate blog, and it never appears in any agency's own blog list", async () => {
    const auth = { Authorization: `Bearer ${superAdminToken}` };
    const created = await request(app)
      .post("/api/admin/blog/posts")
      .set(auth)
      .send({ title: "TURVENTA Ürün Güncellemesi", body: "Yeni özellik duyurusu." });
    expect(created.status).toBe(201);
    expect(created.body.data.scope).toBe("platform");
    createdPlatformPostIds.push(created.body.data.id);

    const corporateList = await request(app).get("/api/admin/blog/posts").set(auth);
    expect(corporateList.body.data.items.some((p: { title: string }) => p.title === "TURVENTA Ürün Güncellemesi")).toBe(
      true
    );

    const agencyList = await request(app)
      .get("/api/blog/posts")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(agencyList.body.data.items.every((p: { title: string }) => p.title !== "TURVENTA Ürün Güncellemesi")).toBe(
      true
    );
  });

  it("corporate categories are managed only by super admins and stay separate from every agency's categories", async () => {
    const auth = { Authorization: `Bearer ${superAdminToken}` };
    const created = await request(app).post("/api/admin/blog/categories").set(auth).send({ name: "Ürün Haberleri" });
    expect(created.status).toBe(201);
    expect(created.body.data.scope).toBe("platform");
    createdPlatformCategoryIds.push(created.body.data.id);

    const agencyCategories = await request(app)
      .get("/api/blog/categories")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(agencyCategories.body.data.every((c: { name: string }) => c.name !== "Ürün Haberleri")).toBe(true);
  });
});
