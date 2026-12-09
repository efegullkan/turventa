import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Booking, Customer, Tour, User } from "../models";

const TEST_RUN_ID = Date.now();

interface TestAgency {
  id: string;
  token: string;
  email: string;
  password: string;
}

const createdAgencyIds: string[] = [];

async function registerAgency(suffix: string): Promise<TestAgency> {
  const email = `onboarding-${suffix}-${TEST_RUN_ID}@turventa.local`;
  const password = "testpass123";
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Onboarding Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email,
      password,
    });
  const id = res.body.data.agency.id as string;
  createdAgencyIds.push(id);
  return { id, token: res.body.data.token as string, email, password };
}

afterAll(async () => {
  for (const acentaId of createdAgencyIds) {
    await Booking.destroy({ where: { acentaId } });
    await Tour.destroy({ where: { acentaId } });
    await Customer.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await sequelize.close();
});

describe("onboarding wizard", () => {
  it("routes a freshly registered agency into the wizard at step 1", async () => {
    const agency = await registerAgency("fresh");
    const res = await request(app).post("/api/auth/register").send({
      acceptedTerms: true,
      agencyName: `Onboarding Register Response ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email: `onboarding-register-${TEST_RUN_ID}@turventa.local`,
      password: "testpass123",
    });
    createdAgencyIds.push(res.body.data.agency.id);

    expect(res.body.data.onboarding).toEqual({ step: 1, completed: false });

    const statusRes = await request(app)
      .get("/api/onboarding/status")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data).toEqual({ step: 1, completed: false });
  });

  it("rejects an incomplete business-info submission and saves a valid one, advancing to step 2", async () => {
    const agency = await registerAgency("business-info");

    const invalid = await request(app)
      .patch("/api/onboarding/business-info")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ name: "", description: "", phone: "", email: "", city: "" });
    expect(invalid.status).toBe(422);

    const valid = await request(app)
      .patch("/api/onboarding/business-info")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({
        name: "Business Info Test Agency",
        description: "Kısa açıklama",
        phone: "05320000000",
        email: `contact-${TEST_RUN_ID}@turventa.local`,
        city: "İstanbul",
        address: null,
      });
    expect(valid.status).toBe(200);
    expect(valid.body.data).toEqual({ step: 2, completed: false });
  });

  it("rejects invalid hex colors in branding and saves valid ones, advancing to step 3", async () => {
    const agency = await registerAgency("branding");

    const invalid = await request(app)
      .patch("/api/onboarding/branding")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ logoUrl: null, primaryColor: "not-a-color", secondaryColor: "#172554" });
    expect(invalid.status).toBe(422);

    const valid = await request(app)
      .patch("/api/onboarding/branding")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ logoUrl: null, primaryColor: "#4F6BFF", secondaryColor: "#172554" });
    expect(valid.status).toBe(200);
    expect(valid.body.data).toEqual({ step: 3, completed: false });
  });

  it("rejects a reserved slug and a taken slug (with a suggestion), accepts a free one", async () => {
    const agencyA = await registerAgency("slug-a");
    const agencyB = await registerAgency("slug-b");

    const reserved = await request(app)
      .get("/api/onboarding/slug-availability?slug=admin")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(reserved.status).toBe(200);
    expect(reserved.body.data.available).toBe(false);
    expect(reserved.body.data.reason).toBe("reserved");

    const desiredSlug = `shared-slug-${TEST_RUN_ID}`;
    const takeIt = await request(app)
      .patch("/api/onboarding/slug")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ slug: desiredSlug });
    expect(takeIt.status).toBe(200);

    const collision = await request(app)
      .get(`/api/onboarding/slug-availability?slug=${desiredSlug}`)
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(collision.status).toBe(200);
    expect(collision.body.data.available).toBe(false);
    expect(collision.body.data.reason).toBe("taken");
    expect(collision.body.data.suggestion).toBeTruthy();

    const stolen = await request(app)
      .patch("/api/onboarding/slug")
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send({ slug: desiredSlug });
    expect(stolen.status).toBe(409);

    const stillOwnedByA = await Agency.findByPk(agencyA.id);
    expect(stillOwnedByA?.slug).toBe(desiredSlug);

    const ownSlug = await request(app)
      .patch("/api/onboarding/slug")
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send({ slug: `agency-b-own-slug-${TEST_RUN_ID}` });
    expect(ownSlug.status).toBe(200);
    expect(ownSlug.body.data).toEqual({ step: 4, completed: false });
  });

  it("does not let one agency's onboarding actions affect another agency's progress", async () => {
    const agencyA = await registerAgency("isolation-a");
    const agencyB = await registerAgency("isolation-b");

    await request(app)
      .patch("/api/onboarding/business-info")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({
        name: "Isolation A",
        description: "desc",
        phone: "0532",
        email: `a-${TEST_RUN_ID}@turventa.local`,
        city: "Ankara",
      });
    await request(app)
      .patch("/api/onboarding/branding")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ logoUrl: null, primaryColor: "#4F6BFF", secondaryColor: "#172554" });

    const statusB = await request(app)
      .get("/api/onboarding/status")
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(statusB.body.data).toEqual({ step: 1, completed: false });

    const agencyBRow = await Agency.findByPk(agencyB.id);
    expect(agencyBRow?.name).not.toBe("Isolation A");
  });

  it("completes the tour step via skip, then blocks publish until required fields are filled, then publishes", async () => {
    const agency = await registerAgency("complete-flow");

    await request(app)
      .patch("/api/onboarding/business-info")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({
        name: "Complete Flow Agency",
        description: "desc",
        phone: "0532",
        email: `complete-${TEST_RUN_ID}@turventa.local`,
        city: "İzmir",
      });
    await request(app)
      .patch("/api/onboarding/branding")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ logoUrl: null, primaryColor: "#4F6BFF", secondaryColor: "#172554" });
    await request(app)
      .patch("/api/onboarding/slug")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ slug: `complete-flow-${TEST_RUN_ID}` });

    const skip = await request(app)
      .post("/api/onboarding/complete-tour-step")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(skip.status).toBe(200);
    expect(skip.body.data).toEqual({ step: 5, completed: false });

    const publish = await request(app)
      .post("/api/onboarding/complete")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(publish.status).toBe(200);
    expect(publish.body.data.completed).toBe(true);

    const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${agency.token}`);
    expect(me.body.data.onboarding).toEqual({ step: 5, completed: true });

    const publicSite = await request(app).get(`/api/agencies/public/complete-flow-${TEST_RUN_ID}`);
    expect(publicSite.status).toBe(200);
    expect(publicSite.body.data.name).toBe("Complete Flow Agency");
  });

  it("blocks completion when required business fields are still missing", async () => {
    const agency = await registerAgency("incomplete");

    const res = await request(app)
      .post("/api/onboarding/complete")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(res.status).toBe(422);
  });

  it("creates a real tour during the first-tour step and still allows completion", async () => {
    const agency = await registerAgency("first-tour");

    await request(app)
      .patch("/api/onboarding/business-info")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({
        name: "First Tour Agency",
        description: "desc",
        phone: "0532",
        email: `first-tour-${TEST_RUN_ID}@turventa.local`,
        city: "Bursa",
      });
    await request(app)
      .patch("/api/onboarding/branding")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ logoUrl: null, primaryColor: "#4F6BFF", secondaryColor: "#172554" });
    await request(app)
      .patch("/api/onboarding/slug")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ slug: `first-tour-agency-${TEST_RUN_ID}` });

    const categoriesRes = await request(app)
      .get("/api/tour-categories")
      .set("Authorization", `Bearer ${agency.token}`);
    const categoryId = categoriesRes.body.data[0].id as string;

    const tourRes = await request(app)
      .post("/api/tours")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({
        name: `Onboarding First Tour ${TEST_RUN_ID}`,
        shortDescription: "t",
        description: "t",
        location: "X",
        categoryId,
        pricePerPerson: 500,
        durationDays: 2,
        durationNights: 1,
        capacity: 10,
        startDate: "2026-12-01",
        endDate: "2026-12-02",
        status: "draft",
      });
    expect(tourRes.status).toBe(201);

    const completeTourStep = await request(app)
      .post("/api/onboarding/complete-tour-step")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(completeTourStep.body.data).toEqual({ step: 5, completed: false });

    const publicTours = await request(app).get(
      `/api/tours/by-agency/first-tour-agency-${TEST_RUN_ID}`
    );
    expect(
      publicTours.body.data.some((t: { name: string }) => t.name === `Onboarding First Tour ${TEST_RUN_ID}`)
    ).toBe(false);
  });

  it("persists progress across a simulated re-login", async () => {
    const agency = await registerAgency("relogin");

    await request(app)
      .patch("/api/onboarding/business-info")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({
        name: "Relogin Agency",
        description: "desc",
        phone: "0532",
        email: `relogin-${TEST_RUN_ID}@turventa.local`,
        city: "Antalya",
      });

    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: agency.email, password: agency.password });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.onboarding).toEqual({ step: 2, completed: false });
  });

  it("never routes an already-completed agency back into the wizard on login", async () => {
    const agency = await registerAgency("already-done");

    await request(app)
      .patch("/api/onboarding/business-info")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({
        name: "Already Done Agency",
        description: "desc",
        phone: "0532",
        email: `already-done-${TEST_RUN_ID}@turventa.local`,
        city: "Konya",
      });
    await request(app)
      .patch("/api/onboarding/branding")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ logoUrl: null, primaryColor: "#4F6BFF", secondaryColor: "#172554" });
    await request(app)
      .patch("/api/onboarding/slug")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ slug: `already-done-${TEST_RUN_ID}` });
    await request(app)
      .post("/api/onboarding/complete-tour-step")
      .set("Authorization", `Bearer ${agency.token}`);
    await request(app)
      .post("/api/onboarding/complete")
      .set("Authorization", `Bearer ${agency.token}`);

    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: agency.email, password: agency.password });
    expect(loginRes.body.data.onboarding.completed).toBe(true);
  });

  it("rejects onboarding endpoints without a token", async () => {
    const res = await request(app).get("/api/onboarding/status");
    expect(res.status).toBe(401);
  });
});
