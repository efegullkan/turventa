import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Booking, Customer, Tour, TourDeparture, User } from "../models";
import * as bookingsService from "../services/bookings.service";

const TEST_RUN_ID = Date.now();
const AGENCY_A_EMAIL = `public-booking-test-a-${TEST_RUN_ID}@turventa.local`;
const AGENCY_B_EMAIL = `public-booking-test-b-${TEST_RUN_ID}@turventa.local`;

let agencyA: { id: string; slug: string; token: string };
let agencyB: { id: string; slug: string; token: string };
let publishedTourA: { id: string; slug: string };
let draftTourA: { id: string; slug: string };
let tourB: { id: string; slug: string };
let departureA: { id: string };
let departureB: { id: string };
let customerA: { id: string; token: string };
let customerB: { id: string; token: string };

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

async function registerCustomer(agencySlug: string, email: string) {
  const res = await request(app).post(`/api/public/agencies/${agencySlug}/auth/register`).send({
    firstName: "Ayse",
    lastName: "Yilmaz",
    email,
    password: "customerpass123",
    phone: "0532 111 22 33",
  });
  return res.body.data as { token: string; customer: { id: string } };
}

async function createTour(token: string, overrides: Record<string, unknown> = {}) {
  const categoriesRes = await request(app).get("/api/tour-categories").set("Authorization", `Bearer ${token}`);
  const categoryId = categoriesRes.body.data[0].id as string;

  const res = await request(app)
    .post("/api/tours")
    .set("Authorization", `Bearer ${token}`)
    .send({
      name: `Public Booking Test Tour ${TEST_RUN_ID}-${Math.random().toString(36).slice(2, 7)}`,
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
      ...overrides,
    });
  return res.body.data as { id: string; slug: string };
}

async function createDeparture(token: string, tourId: string, overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post(`/api/tours/${tourId}/departures`)
    .set("Authorization", `Bearer ${token}`)
    .send({
      startDate: "2026-12-01",
      endDate: "2026-12-03",
      capacity: 1000,
      adultPrice: 1000,
      childPrice: 1000,
      status: "active",
      ...overrides,
    });
  return res.body.data as { id: string };
}

beforeAll(async () => {
  const regA = await registerAgency(`Public Booking Test Agency A ${TEST_RUN_ID}`, AGENCY_A_EMAIL);
  const regB = await registerAgency(`Public Booking Test Agency B ${TEST_RUN_ID}`, AGENCY_B_EMAIL);
  agencyA = { id: regA.agency.id, slug: regA.agency.slug, token: regA.token };
  agencyB = { id: regB.agency.id, slug: regB.agency.slug, token: regB.token };

  publishedTourA = await createTour(agencyA.token, { capacity: 4 });
  draftTourA = await createTour(agencyA.token, { status: "draft" });
  tourB = await createTour(agencyB.token);

  departureA = await createDeparture(agencyA.token, publishedTourA.id);
  departureB = await createDeparture(agencyB.token, tourB.id);

  const custA = await registerCustomer(agencyA.slug, `customer-a-${TEST_RUN_ID}@turventa.local`);
  const custB = await registerCustomer(agencyB.slug, `customer-b-${TEST_RUN_ID}@turventa.local`);
  customerA = { id: custA.customer.id, token: custA.token };
  customerB = { id: custB.customer.id, token: custB.token };
});

afterAll(async () => {
  for (const acentaId of [agencyA?.id, agencyB?.id].filter(Boolean) as string[]) {
    await Booking.destroy({ where: { acentaId } });
    await TourDeparture.destroy({ where: { tourId: [publishedTourA?.id, draftTourA?.id, tourB?.id].filter(Boolean) } });
    await Tour.destroy({ where: { acentaId } });
    await Customer.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await sequelize.close();
});

function validBody(overrides: Record<string, unknown> = {}) {
  return {
    departureId: departureA.id,
    adultCount: 2,
    childCount: 1,
    notes: "Test notu",
    ...overrides,
  };
}

function bookingUrl(agencySlug: string, tourSlug: string) {
  return `/api/public/agencies/${agencySlug}/tours/${tourSlug}/bookings`;
}

function authHeader(token: string) {
  return `Bearer ${token}`;
}

describe("POST /api/public/agencies/:agencySlug/tours/:tourSlug/bookings", () => {
  it("1. rejects with 401 when no auth header is present — accounts are required to book", async () => {
    const res = await request(app).post(bookingUrl(agencyA.slug, publishedTourA.slug)).send(validBody());
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("2. succeeds for a signed-in customer and attaches the booking to their account", async () => {
    const res = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody());

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reference).toMatch(/^TRV-[A-Z0-9]{8}$/);
    expect(res.body.data.status).toBe("pending");
    expect(res.body.data.totalPrice).toBe(1000 * 3);

    const booking = await Booking.findOne({ where: { reference: res.body.data.reference } });
    expect(booking?.acentaId).toBe(agencyA.id);
    expect(booking?.customerId).toBe(customerA.id);
    expect(booking?.source).toBe("public_website");
    expect(booking?.status).toBe("pending");
    expect(booking?.departureId).toBe(departureA.id);
  });

  it("3. rejects a customer token minted for a different agency (tenant isolation)", async () => {
    const res = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerB.token))
      .send(validBody());
    expect(res.status).toBe(401);

    const leaked = await Booking.findOne({ where: { acentaId: agencyA.id, customerId: customerB.id } });
    expect(leaked).toBeNull();
  });

  it("4. rejects a nonexistent agency with 401 (auth runs before the agency/tour lookup)", async () => {
    const res = await request(app)
      .post(bookingUrl("no-such-agency-xyz", publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody());
    expect(res.status).toBe(401);
  });

  it("5. rejects a nonexistent tour with 404", async () => {
    const res = await request(app)
      .post(bookingUrl(agencyA.slug, "no-such-tour-xyz"))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody());
    expect(res.status).toBe(404);
  });

  it("6. rejects another agency's tour slug reached via this agency's URL (tenant isolation)", async () => {
    const res = await request(app)
      .post(bookingUrl(agencyA.slug, tourB.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody());
    expect(res.status).toBe(404);

    const leaked = await Booking.findOne({ where: { tourId: tourB.id, acentaId: agencyA.id } });
    expect(leaked).toBeNull();
  });

  it("6b. rejects another agency's departureId reached via this agency's tour (tenant isolation)", async () => {
    const res = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody({ departureId: departureB.id }));
    expect(res.status).toBe(404);
  });

  it("7. rejects a draft tour", async () => {
    const res = await request(app)
      .post(bookingUrl(agencyA.slug, draftTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody());
    expect(res.status).toBe(404);
  });

  it("8. rejects zero adult count", async () => {
    const res = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody({ adultCount: 0 }));
    expect(res.status).toBe(422);
  });

  it("8. rejects negative adult count", async () => {
    const res = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody({ adultCount: -3 }));
    expect(res.status).toBe(422);
  });

  it("8. rejects a participant count above the departure's remaining capacity", async () => {
    const res = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody({ adultCount: 5000, childCount: 0 }));
    expect(res.status).toBe(409);
  });

  it("9. ignores a forged price/status/acentaId/customerId in the request body", async () => {
    const res = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(
        validBody({
          totalPrice: 1,
          status: "confirmed",
          acentaId: agencyB.id,
          agencyId: agencyB.id,
          customerId: customerB.id,
        })
      );

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("pending");
    expect(res.body.data.totalPrice).toBe(1000 * 3);

    const booking = await Booking.findOne({ where: { reference: res.body.data.reference } });
    expect(booking?.acentaId).toBe(agencyA.id);
    expect(booking?.customerId).toBe(customerA.id);
    expect(booking?.status).toBe("pending");
  });

  it("10 & 11. the new booking appears in agency A's own dashboard list but not agency B's (tenant isolation)", async () => {
    const createRes = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody());
    expect(createRes.status).toBe(201);
    const reference = createRes.body.data.reference as string;

    const listA = await request(app)
      .get("/api/bookings?pageSize=500")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(listA.body.data.items.some((b: { reference: string }) => b.reference === reference)).toBe(true);

    const listB = await request(app)
      .get("/api/bookings?pageSize=500")
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(listB.body.data.items.some((b: { reference: string }) => b.reference === reference)).toBe(false);
  });

  it("12. a DB failure mid-transaction leaves no partial booking row behind", async () => {
    const createSpy = vi.spyOn(Booking, "create").mockImplementationOnce(() => {
      throw new Error("simulated DB failure");
    });

    const before = await Booking.count({ where: { acentaId: agencyA.id, customerId: customerA.id } });

    await expect(
      bookingsService.createPublicBooking({
        agencySlug: agencyA.slug,
        tourSlug: publishedTourA.slug,
        departureId: departureA.id,
        customerId: customerA.id,
        adultCount: 1,
        childCount: 0,
        notes: null,
      })
    ).rejects.toThrow();

    createSpy.mockRestore();

    const after = await Booking.count({ where: { acentaId: agencyA.id, customerId: customerA.id } });
    expect(after).toBe(before);
  });
});

describe("booking idempotency — retried submissions never duplicate", () => {
  it("replays the original booking when the same idempotencyKey is sent twice", async () => {
    const idempotencyKey = `idem-test-${TEST_RUN_ID}`;

    const first = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody({ idempotencyKey }));
    expect(first.status).toBe(201);

    const second = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody({ idempotencyKey }));
    expect(second.status).toBe(201);
    expect(second.body.data.reference).toBe(first.body.data.reference);

    const count = await Booking.count({ where: { customerId: customerA.id, acentaId: agencyA.id } });
    const matching = await Booking.count({
      where: { customerId: customerA.id, acentaId: agencyA.id, totalPrice: first.body.data.totalPrice },
    });
    // Only one row was created for this key — the second request was a replay.
    expect(matching).toBeGreaterThanOrEqual(1);
    expect(count).toBeGreaterThanOrEqual(1);

    const rows = await Booking.findAll({ where: { customerId: customerA.id, acentaId: agencyA.id } });
    const withThisKey = rows.filter((r) => (r as unknown as { idempotencyKey: string | null }).idempotencyKey === idempotencyKey);
    expect(withThisKey.length).toBe(1);
  });
});

describe("a departure that has already started rejects new bookings", () => {
  it("rejects a booking against a past departure with 409", async () => {
    const pastDeparture = await createDeparture(agencyA.token, publishedTourA.id, {
      startDate: "2020-01-10",
      endDate: "2020-01-12",
    });

    const res = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody({ departureId: pastDeparture.id }));
    expect(res.status).toBe(409);
  });
});

describe("GET /api/public/agencies/:agencySlug/bookings/:reference", () => {
  it("returns booking details for a valid reference under the right agency", async () => {
    const createRes = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody());
    const reference = createRes.body.data.reference as string;

    const res = await request(app).get(`/api/public/agencies/${agencyA.slug}/bookings/${reference}`);

    expect(res.status).toBe(200);
    expect(res.body.data.reference).toBe(reference);
    expect(res.body.data.tourName).toBeTruthy();
    expect(res.body.data.status).toBe("pending");
    expect(res.body.data).not.toHaveProperty("customerName");
    expect(res.body.data).not.toHaveProperty("acentaId");
  });

  it("returns 404 for a reference that exists but under a different agency", async () => {
    const createRes = await request(app)
      .post(bookingUrl(agencyA.slug, publishedTourA.slug))
      .set("Authorization", authHeader(customerA.token))
      .send(validBody());
    const reference = createRes.body.data.reference as string;

    const res = await request(app).get(`/api/public/agencies/${agencyB.slug}/bookings/${reference}`);
    expect(res.status).toBe(404);
  });

  it("returns 404 for a nonexistent reference", async () => {
    const res = await request(app).get(`/api/public/agencies/${agencyA.slug}/bookings/TRV-NOPE0000`);
    expect(res.status).toBe(404);
  });

  it("returns 404 rather than erroring on a malformed reference", async () => {
    const res = await request(app).get(
      `/api/public/agencies/${agencyA.slug}/bookings/${encodeURIComponent("'; DROP TABLE bookings; --")}`
    );
    expect(res.status).toBe(404);
  });
});
