import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, AuditLog, DemoSite, Subscription, SuperAdmin, User } from "../models";
import { generateUniqueAgencySlug, isReservedSlug } from "../services/agencies.service";

const TEST_RUN_ID = Date.now();
const NAME = `Demo Test Turizm ${TEST_RUN_ID}`;

let adminId: string;
let adminToken: string;
const createdAgencyIds: string[] = [];

function auth() {
  return { Authorization: `Bearer ${adminToken}` };
}

const VALID = {
  name: NAME,
  categoryId: "trekking-doga",
  tagline: "Doğanın kalbinde yürüyüş",
  phone: "0532 111 22 33",
  email: "info@demotest.example",
  instagram: "@demotest",
  facebook: "facebook.com/demotest",
  website: "www.demotest.example",
  primaryColor: "#2f7d4f",
  secondaryColor: "#10281D",
  accentColor: "#F2A93B",
  designDirection: "adventure_discovery",
  note: "Ahmet Bey ile görüşüldü",
};

beforeAll(async () => {
  const admin = await SuperAdmin.create({
    name: `Demo Admin ${TEST_RUN_ID}`,
    email: `demo-admin-${TEST_RUN_ID}@turventa.local`,
    passwordHash: await bcrypt.hash("adminpass123", 10),
  });
  adminId = admin.id;
  const login = await request(app).post("/api/admin/auth/login").send({ email: admin.email, password: "adminpass123" });
  adminToken = login.body.data.token;
});

afterAll(async () => {
  await DemoSite.destroy({ where: { name: NAME } });
  for (const acentaId of createdAgencyIds) {
    await User.destroy({ where: { acentaId } });
    await Subscription.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await AuditLog.destroy({ where: { adminId } });
  await SuperAdmin.destroy({ where: { id: adminId } });
  await sequelize.close();
});

describe("prospect demo sites", () => {
  it("creates a demo, normalising links, phone and colours, and serves it publicly without the private note", async () => {
    const created = await request(app).post("/api/admin/demos").set(auth()).send(VALID);
    expect(created.status).toBe(201);
    const demo = created.body.data;
    expect(demo.slug).toMatch(/^onizleme-demo-test-turizm-/);
    expect(demo.primaryColor).toBe("#2F7D4F");
    expect(demo.instagramUrl).toBe("https://www.instagram.com/demotest");
    expect(demo.facebookUrl).toBe("https://facebook.com/demotest");
    expect(demo.websiteUrl).toBe("https://www.demotest.example/");
    expect(demo.note).toBe("Ahmet Bey ile görüşüldü");

    const publicRes = await request(app).get(`/api/public/demos/${demo.slug}`);
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.name).toBe(NAME);
    expect(publicRes.body.data.categoryId).toBe("trekking-doga");
    expect(publicRes.body.data).not.toHaveProperty("note");
    expect(publicRes.body.data).not.toHaveProperty("id");
  });

  it("keeps the link stable when the demo is edited, and lists and fetches it for admins", async () => {
    const created = await request(app).post("/api/admin/demos").set(auth()).send({ ...VALID, name: NAME });
    const { id, slug } = created.body.data;
    expect(slug).toMatch(/-1$/); // a second demo with the same name gets its own link

    const updated = await request(app).patch(`/api/admin/demos/${id}`).set(auth()).send({ ...VALID, name: NAME, categoryId: "uzak-dogu", city: "İzmir" });
    expect(updated.status).toBe(200);
    expect(updated.body.data.categoryId).toBe("uzak-dogu");
    expect(updated.body.data.slug).toBe(slug);

    expect((await request(app).get(`/api/admin/demos/${id}`).set(auth())).body.data.city).toBe("İzmir");
    const list = await request(app).get("/api/admin/demos").set(auth());
    expect(list.body.data.filter((item: { name: string }) => item.name === NAME).length).toBeGreaterThanOrEqual(2);
  });

  it("rejects bad input", async () => {
    const post = (body: Record<string, unknown>) => request(app).post("/api/admin/demos").set(auth()).send({ ...VALID, ...body });
    expect((await post({ name: " " })).status).toBe(422);
    expect((await post({ categoryId: "bilinmeyen" })).status).toBe(422);
    expect((await post({ primaryColor: "mavi" })).status).toBe(422);
    expect((await post({ designDirection: "x" })).status).toBe(422);
    expect((await post({ email: "yanlis" })).status).toBe(422);
    expect((await post({ phone: "abc" })).status).toBe(422);
    expect((await post({ logoUrl: "javascript:alert(1)" })).status).toBe(422);
    expect((await post({ logoUrl: "data:text/html;base64,PHNjcmlwdD4=" })).status).toBe(422);
    expect((await post({ instagram: "bad handle!" })).status).toBe(422);
    expect((await post({ logoUrl: "data:image/png;base64,iVBORw0KGgo=" })).status).toBe(201);
  });

  it("deletes a demo so its public link stops working", async () => {
    const created = await request(app).post("/api/admin/demos").set(auth()).send({ ...VALID, name: NAME });
    const { id, slug } = created.body.data;
    expect((await request(app).delete(`/api/admin/demos/${id}`).set(auth())).status).toBe(200);
    expect((await request(app).get(`/api/public/demos/${slug}`)).status).toBe(404);
    expect((await request(app).delete(`/api/admin/demos/${id}`).set(auth())).status).toBe(404);
  });

  it("is admin-only, and the public endpoint only serves the demo namespace", async () => {
    expect((await request(app).get("/api/admin/demos")).status).toBe(401);
    expect((await request(app).post("/api/admin/demos").send(VALID)).status).toBe(401);

    const agency = await request(app)
      .post("/api/auth/register")
      .send({ acceptedTerms: true, agencyName: `Demo Guard ${TEST_RUN_ID}`, firstName: "A", lastName: "B", email: `demo-guard-${TEST_RUN_ID}@turventa.local`, password: "ownerpass123" });
    createdAgencyIds.push(agency.body.data.agency.id);
    expect((await request(app).get("/api/admin/demos").set({ Authorization: `Bearer ${agency.body.data.token}` })).status).toBe(403);

    // a real agency's slug is never readable through the demo endpoint
    expect((await request(app).get(`/api/public/demos/${agency.body.data.agency.slug}`)).status).toBe(404);
  });

  it("reserves the demo namespace so no real agency can take such a slug", async () => {
    expect(isReservedSlug("onizleme-anadolu")).toBe(true);
    expect(isReservedSlug("anadolu")).toBe(false);
    const slug = await generateUniqueAgencySlug("Onizleme Anadolu");
    expect(slug.startsWith("onizleme-")).toBe(false);
  });
});
