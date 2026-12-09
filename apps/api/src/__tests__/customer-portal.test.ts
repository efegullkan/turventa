import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Booking, Customer, FavoriteTour, Tour, TourDeparture, User } from "../models";

const TEST_RUN_ID = Date.now();
const AGENCY_A_EMAIL = `customer-portal-test-a-${TEST_RUN_ID}@turventa.local`;
const AGENCY_B_EMAIL = `customer-portal-test-b-${TEST_RUN_ID}@turventa.local`;
const SHARED_EMAIL = `shared-customer-${TEST_RUN_ID}@turventa.local`;
const MANUAL_EMAIL = `manually-added-${TEST_RUN_ID}@turventa.local`;

let agencyA: { id: string; slug: string; token: string };
let agencyB: { id: string; slug: string; token: string };
let tourA: { id: string; slug: string };

async function registerAgency(name: string, email: string) {
  const res = await request(app).post("/api/auth/register").send({
    acceptedTerms: true,
    agencyName: name,
    firstName: "Test",
    lastName: "User",
    email,
    password: "testpass123",
  });
  return res.body.data as { token: string; agency: { id: string; slug: string } };
}

async function createTour(token: string) {
  const categoriesRes = await request(app).get("/api/tour-categories").set("Authorization", `Bearer ${token}`);
  const categoryId = categoriesRes.body.data[0].id as string;

  const res = await request(app)
    .post("/api/tours")
    .set("Authorization", `Bearer ${token}`)
    .send({
      name: `Customer Portal Test Tour ${TEST_RUN_ID}`,
      shortDescription: "test",
      description: "test",
      location: "Test Sehir",
      categoryId,
      pricePerPerson: 1000,
      durationDays: 2,
      durationNights: 1,
      capacity: 10,
      startDate: "2026-12-01",
      endDate: "2026-12-03",
      status: "published",
    });
  return res.body.data as { id: string; slug: string };
}

function authUrl(agencySlug: string, path: string) {
  return `/api/public/agencies/${agencySlug}/auth${path}`;
}

beforeAll(async () => {
  const regA = await registerAgency(`Customer Portal Test Agency A ${TEST_RUN_ID}`, AGENCY_A_EMAIL);
  const regB = await registerAgency(`Customer Portal Test Agency B ${TEST_RUN_ID}`, AGENCY_B_EMAIL);
  agencyA = { id: regA.agency.id, slug: regA.agency.slug, token: regA.token };
  agencyB = { id: regB.agency.id, slug: regB.agency.slug, token: regB.token };
  tourA = await createTour(agencyA.token);
});

afterAll(async () => {
  for (const acentaId of [agencyA?.id, agencyB?.id].filter(Boolean) as string[]) {
    await FavoriteTour.destroy({ where: { acentaId } });
    await Booking.destroy({ where: { acentaId } });
    await TourDeparture.destroy({ where: { tourId: [tourA?.id].filter(Boolean) } });
    await Tour.destroy({ where: { acentaId } });
    await Customer.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await sequelize.close();
});

describe("POST /auth/register", () => {
  it("creates a new customer account scoped to the agency", async () => {
    const res = await request(app).post(authUrl(agencyA.slug, "/register")).send({
      firstName: "Deniz",
      lastName: "Kaya",
      email: `new-${TEST_RUN_ID}@turventa.local`,
      password: "securepass123",
      phone: "0532 000 00 00",
    });

    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.customer.acentaId).toBe(agencyA.id);
    expect(res.body.data.customer).not.toHaveProperty("passwordHash");
  });

  it("rejects a password shorter than 8 characters", async () => {
    const res = await request(app).post(authUrl(agencyA.slug, "/register")).send({
      firstName: "A",
      lastName: "B",
      email: `short-${TEST_RUN_ID}@turventa.local`,
      password: "short",
    });
    expect(res.status).toBe(422);
  });

  it("rejects an invalid email", async () => {
    const res = await request(app).post(authUrl(agencyA.slug, "/register")).send({
      firstName: "A",
      lastName: "B",
      email: "not-an-email",
      password: "securepass123",
    });
    expect(res.status).toBe(422);
  });

  it("rejects a duplicate registration under the same agency once a password exists", async () => {
    const email = `dup-${TEST_RUN_ID}@turventa.local`;
    const first = await request(app).post(authUrl(agencyA.slug, "/register")).send({
      firstName: "First",
      lastName: "Try",
      email,
      password: "securepass123",
    });
    expect(first.status).toBe(201);

    const second = await request(app).post(authUrl(agencyA.slug, "/register")).send({
      firstName: "Second",
      lastName: "Try",
      email,
      password: "anotherpass123",
    });
    expect(second.status).toBe(409);
  });

  it("the same email can independently register under two different agencies (tenant isolation)", async () => {
    const resA = await request(app).post(authUrl(agencyA.slug, "/register")).send({
      firstName: "Shared",
      lastName: "Person",
      email: SHARED_EMAIL,
      password: "passwordA123",
    });
    const resB = await request(app).post(authUrl(agencyB.slug, "/register")).send({
      firstName: "Shared",
      lastName: "Person",
      email: SHARED_EMAIL,
      password: "passwordB123",
    });

    expect(resA.status).toBe(201);
    expect(resB.status).toBe(201);
    expect(resA.body.data.customer.id).not.toBe(resB.body.data.customer.id);
    expect(resA.body.data.customer.acentaId).toBe(agencyA.id);
    expect(resB.body.data.customer.acentaId).toBe(agencyB.id);
  });

  it("claims an existing passwordless row (e.g. added manually from the dashboard) instead of creating a duplicate", async () => {
    const manual = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ firstName: "Manual", lastName: "Entry", email: MANUAL_EMAIL, phone: "0532 999 88 77" });
    expect(manual.status).toBe(201);
    const manualId = manual.body.data.id as string;

    const claim = await request(app).post(authUrl(agencyA.slug, "/register")).send({
      firstName: "Claimed",
      lastName: "Now",
      email: MANUAL_EMAIL,
      password: "claimedpass123",
    });

    expect(claim.status).toBe(201);
    expect(claim.body.data.customer.id).toBe(manualId);

    const rowCount = await Customer.count({ where: { acentaId: agencyA.id, email: MANUAL_EMAIL.toLowerCase() } });
    expect(rowCount).toBe(1);
  });
});

describe("POST /auth/login", () => {
  const email = `login-${TEST_RUN_ID}@turventa.local`;

  beforeAll(async () => {
    await request(app).post(authUrl(agencyA.slug, "/register")).send({
      firstName: "Login",
      lastName: "Test",
      email,
      password: "correctpass123",
    });
  });

  it("logs in with correct credentials", async () => {
    const res = await request(app).post(authUrl(agencyA.slug, "/login")).send({ email, password: "correctpass123" });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
  });

  it("rejects an incorrect password", async () => {
    const res = await request(app).post(authUrl(agencyA.slug, "/login")).send({ email, password: "wrongpass" });
    expect(res.status).toBe(401);
  });

  it("rejects a login attempt under a different agency's slug, even for a real email (tenant isolation)", async () => {
    const res = await request(app)
      .post(authUrl(agencyB.slug, "/login"))
      .send({ email, password: "correctpass123" });
    expect(res.status).toBe(401);
  });

  it("rejects an email with no account", async () => {
    const res = await request(app)
      .post(authUrl(agencyA.slug, "/login"))
      .send({ email: `nobody-${TEST_RUN_ID}@turventa.local`, password: "whatever123" });
    expect(res.status).toBe(401);
  });
});

describe("GET/PATCH /auth/me", () => {
  let token: string;
  let customerId: string;

  beforeAll(async () => {
    const res = await request(app).post(authUrl(agencyA.slug, "/register")).send({
      firstName: "Me",
      lastName: "Test",
      email: `me-${TEST_RUN_ID}@turventa.local`,
      password: "securepass123",
    });
    token = res.body.data.token;
    customerId = res.body.data.customer.id;
  });

  it("returns the signed-in customer's own profile", async () => {
    const res = await request(app).get(authUrl(agencyA.slug, "/me")).set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.customer.id).toBe(customerId);
  });

  it("rejects with no token", async () => {
    const res = await request(app).get(authUrl(agencyA.slug, "/me"));
    expect(res.status).toBe(401);
  });

  it("rejects the same token when replayed against a different agency's slug (tenant isolation)", async () => {
    const res = await request(app).get(authUrl(agencyB.slug, "/me")).set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it("updates the profile", async () => {
    const res = await request(app)
      .patch(authUrl(agencyA.slug, "/me"))
      .set("Authorization", `Bearer ${token}`)
      .send({ firstName: "Updated", lastName: "Name", phone: "0532 111 11 11" });
    expect(res.status).toBe(200);
    expect(res.body.data.customer.firstName).toBe("Updated");
  });
});

describe("Favorites", () => {
  let token: string;

  beforeAll(async () => {
    const res = await request(app).post(authUrl(agencyA.slug, "/register")).send({
      firstName: "Fav",
      lastName: "Tester",
      email: `fav-${TEST_RUN_ID}@turventa.local`,
      password: "securepass123",
    });
    token = res.body.data.token;
  });

  it("starts empty", async () => {
    const res = await request(app)
      .get(`/api/public/agencies/${agencyA.slug}/favorites`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it("adds and lists a favorite tour", async () => {
    const add = await request(app)
      .post(`/api/public/agencies/${agencyA.slug}/favorites/${tourA.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(add.status).toBe(201);

    const list = await request(app)
      .get(`/api/public/agencies/${agencyA.slug}/favorites`)
      .set("Authorization", `Bearer ${token}`);
    expect(list.body.data.some((t: { id: string }) => t.id === tourA.id)).toBe(true);
  });

  it("is idempotent — favoriting twice doesn't duplicate", async () => {
    await request(app)
      .post(`/api/public/agencies/${agencyA.slug}/favorites/${tourA.id}`)
      .set("Authorization", `Bearer ${token}`);
    const list = await request(app)
      .get(`/api/public/agencies/${agencyA.slug}/favorites`)
      .set("Authorization", `Bearer ${token}`);
    expect(list.body.data.filter((t: { id: string }) => t.id === tourA.id)).toHaveLength(1);
  });

  it("removes a favorite", async () => {
    await request(app)
      .delete(`/api/public/agencies/${agencyA.slug}/favorites/${tourA.id}`)
      .set("Authorization", `Bearer ${token}`);
    const list = await request(app)
      .get(`/api/public/agencies/${agencyA.slug}/favorites`)
      .set("Authorization", `Bearer ${token}`);
    expect(list.body.data.some((t: { id: string }) => t.id === tourA.id)).toBe(false);
  });

  it("rejects a token from a different agency (tenant isolation)", async () => {
    const res = await request(app)
      .get(`/api/public/agencies/${agencyB.slug}/favorites`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});
