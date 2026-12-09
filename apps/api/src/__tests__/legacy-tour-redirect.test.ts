import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Tour, User } from "../models";

const TEST_RUN_ID = Date.now();

let agencyId: string;
let agencySlug: string;
let token: string;
let publishedSlug: string;
let draftSlug: string;

beforeAll(async () => {
  const reg = await request(app).post("/api/auth/register").send({
    acceptedTerms: true,
    agencyName: `Legacy Redirect Test ${TEST_RUN_ID}`,
    firstName: "Test",
    lastName: "User",
    email: `legacy-redirect-${TEST_RUN_ID}@turventa.local`,
    password: "testpass123",
  });
  agencyId = reg.body.data.agency.id;
  agencySlug = reg.body.data.agency.slug;
  token = reg.body.data.token;

  const categoriesRes = await request(app).get("/api/tour-categories").set("Authorization", `Bearer ${token}`);
  const categoryId = categoriesRes.body.data[0].id as string;

  async function createTour(status: "published" | "draft") {
    const res = await request(app)
      .post("/api/tours")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: `Legacy Redirect ${status} Tour ${TEST_RUN_ID}`,
        shortDescription: "t",
        description: "t",
        location: "X",
        categoryId,
        pricePerPerson: 100,
        durationDays: 1,
        durationNights: 1,
        capacity: 5,
        startDate: "2026-12-01",
        endDate: "2026-12-01",
        status,
      });
    return res.body.data.slug as string;
  }

  publishedSlug = await createTour("published");
  draftSlug = await createTour("draft");
});

afterAll(async () => {
  await Tour.destroy({ where: { acentaId: agencyId } });
  await User.destroy({ where: { acentaId: agencyId } });
  await Agency.destroy({ where: { id: agencyId } });
  await sequelize.close();
});

describe("GET /api/tours/resolve-agency/:slug (legacy /[tourSlug] redirect support)", () => {
  it("resolves a published tour's slug to its owning agency's slug", async () => {
    const res = await request(app).get(`/api/tours/resolve-agency/${publishedSlug}`);
    expect(res.status).toBe(200);
    expect(res.body.data.agencySlug).toBe(agencySlug);
  });

  it("returns 404 for a draft tour (not publicly resolvable)", async () => {
    const res = await request(app).get(`/api/tours/resolve-agency/${draftSlug}`);
    expect(res.status).toBe(404);
  });

  it("returns 404 for a nonexistent slug", async () => {
    const res = await request(app).get("/api/tours/resolve-agency/does-not-exist-xyz");
    expect(res.status).toBe(404);
  });

  it("never exposes full tour data from this endpoint", async () => {
    const res = await request(app).get(`/api/tours/resolve-agency/${publishedSlug}`);
    expect(Object.keys(res.body.data)).toEqual(["agencySlug"]);
  });
});
