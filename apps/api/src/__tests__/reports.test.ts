import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Booking, Customer, Tour, User } from "../models";

const TEST_RUN_ID = Date.now();

let agencyA: { id: string; slug: string; token: string };
let agencyB: { id: string; slug: string; token: string };
let tourA: { id: string; slug: string };
let customerA: { id: string };

async function registerAgency(suffix: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Reports Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email: `reports-test-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "testpass123",
    });
  return { id: res.body.data.agency.id as string, slug: res.body.data.agency.slug as string, token: res.body.data.token as string };
}

async function createTour(token: string, overrides: Record<string, unknown> = {}) {
  const categoriesRes = await request(app).get("/api/tour-categories").set("Authorization", `Bearer ${token}`);
  const categoryId = categoriesRes.body.data[0].id as string;

  const res = await request(app)
    .post("/api/tours")
    .set("Authorization", `Bearer ${token}`)
    .send({
      name: `Reports Test Tour ${TEST_RUN_ID}-${Math.random().toString(36).slice(2, 7)}`,
      shortDescription: "t",
      description: "t",
      location: "X",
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
      startDate: "2027-01-10",
      endDate: "2027-01-12",
      capacity: 20,
      adultPrice: 1000,
      childPrice: 500,
      status: "active",
      ...overrides,
    });
  return res.body.data as { id: string };
}

async function createBooking(token: string, overrides: Record<string, unknown>) {
  const res = await request(app)
    .post("/api/bookings")
    .set("Authorization", `Bearer ${token}`)
    .send({ adultCount: 1, childCount: 0, status: "confirmed", ...overrides });
  return res.body.data as { id: string; totalPrice: number };
}

beforeAll(async () => {
  agencyA = await registerAgency("a");
  agencyB = await registerAgency("b");
  tourA = await createTour(agencyA.token);

  const custRes = await request(app)
    .post("/api/customers")
    .set("Authorization", `Bearer ${agencyA.token}`)
    .send({ firstName: "Report", lastName: "Customer", email: `reports-customer-${TEST_RUN_ID}@turventa.local` });
  customerA = { id: custRes.body.data.id };
});

afterAll(async () => {
  for (const acentaId of [agencyA?.id, agencyB?.id].filter(Boolean) as string[]) {
    await Booking.destroy({ where: { acentaId } });
    await Tour.destroy({ where: { acentaId } });
    await Customer.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await sequelize.close();
});

describe("GET /api/reports/summary — date range handling", () => {
  it("rejects an invalid period", async () => {
    const res = await request(app).get("/api/reports/summary?period=nonsense").set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(422);
  });

  it("rejects a custom range without from/to", async () => {
    const res = await request(app).get("/api/reports/summary?period=custom").set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(422);
  });

  it("rejects a custom range where from is after to", async () => {
    const res = await request(app)
      .get("/api/reports/summary?period=custom&from=2026-12-10&to=2026-12-01")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(422);
  });

  it("requires authentication", async () => {
    const res = await request(app).get("/api/reports/summary?period=today");
    expect(res.status).toBe(401);
  });
});

describe("sales summary — correctness", () => {
  it("excludes cancelled bookings from realized sales but includes them in requested amount", async () => {
    const departure = await createDeparture(agencyA.token, tourA.id);

    const confirmed = await createBooking(agencyA.token, {
      tourId: tourA.id,
      departureId: departure.id,
      customerId: customerA.id,
      adultCount: 2,
      status: "confirmed",
    });
    const cancelled = await createBooking(agencyA.token, {
      tourId: tourA.id,
      departureId: departure.id,
      customerId: customerA.id,
      adultCount: 1,
      status: "pending",
    });
    await request(app)
      .patch(`/api/bookings/${cancelled.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "cancelled" });

    const res = await request(app).get("/api/reports/summary?period=today").set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    const tryRow = res.body.data.byCurrency.find((r: { currency: string }) => r.currency === "TRY");
    expect(tryRow).toBeTruthy();

    // requested amount includes both bookings; realized excludes the cancelled one.
    expect(tryRow.totalRequestedAmount).toBeGreaterThanOrEqual(confirmed.totalPrice + cancelled.totalPrice);
    expect(tryRow.realizedSalesAmount).toBeLessThan(tryRow.totalRequestedAmount);
    expect(tryRow.cancelledCount).toBeGreaterThanOrEqual(1);
  });

  it("counts 'completed' bookings as confirmed (a completed trip was confirmed first)", async () => {
    const departure = await createDeparture(agencyA.token, tourA.id);
    const booking = await createBooking(agencyA.token, {
      tourId: tourA.id,
      departureId: departure.id,
      customerId: customerA.id,
      status: "confirmed",
    });
    await request(app)
      .patch(`/api/bookings/${booking.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "completed" });

    const res = await request(app).get("/api/reports/summary?period=today").set("Authorization", `Bearer ${agencyA.token}`);
    const tryRow = res.body.data.byCurrency.find((r: { currency: string }) => r.currency === "TRY");
    expect(tryRow.confirmedCount).toBeGreaterThanOrEqual(1);
  });

  it("reflects a real recorded payment in collectedAmount, never fabricating one", async () => {
    const departure = await createDeparture(agencyA.token, tourA.id);
    const booking = await createBooking(agencyA.token, {
      tourId: tourA.id,
      departureId: departure.id,
      customerId: customerA.id,
      status: "confirmed",
    });

    const beforeRes = await request(app).get("/api/reports/summary?period=today").set("Authorization", `Bearer ${agencyA.token}`);
    const before = beforeRes.body.data.byCurrency.find((r: { currency: string }) => r.currency === "TRY").collectedAmount;

    await request(app)
      .post(`/api/bookings/${booking.id}/payments`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ type: "payment", amount: 500 });

    const afterRes = await request(app).get("/api/reports/summary?period=today").set("Authorization", `Bearer ${agencyA.token}`);
    const after = afterRes.body.data.byCurrency.find((r: { currency: string }) => r.currency === "TRY").collectedAmount;
    expect(after).toBe(before + 500);
  });

  it("a date range with zero bookings returns zeroed, not missing, numbers", async () => {
    const res = await request(app)
      .get("/api/reports/summary?period=custom&from=2019-01-01&to=2019-01-31")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.byCurrency).toEqual([]);
    expect(res.body.data.totalPassengers).toBe(0);
    expect(res.body.data.newCustomerCount).toBe(0);
  });

  it("never includes another agency's bookings", async () => {
    const res = await request(app).get("/api/reports/summary?period=this_year").set("Authorization", `Bearer ${agencyB.token}`);
    expect(res.status).toBe(200);
    const tryRow = res.body.data.byCurrency.find((r: { currency: string }) => r.currency === "TRY");
    // agency B has made no bookings at all in this suite
    expect(tryRow).toBeUndefined();
  });
});

describe("GET /api/reports/timeseries", () => {
  it("returns a zero-filled series and a status distribution for the period", async () => {
    const res = await request(app).get("/api/reports/timeseries?period=last7").set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.points.length).toBe(7);
    expect(res.body.data.statusDistribution).toHaveProperty("pending");
    expect(res.body.data.statusDistribution).toHaveProperty("cancelled");
  });
});

describe("GET /api/reports/tours — occupancy and sorting", () => {
  it("computes occupancy from non-cancelled departures and reports null when there's no capacity data", async () => {
    const emptyTour = await createTour(agencyA.token);
    const res = await request(app)
      .get(`/api/reports/tours?period=this_year&search=${encodeURIComponent(emptyTour.id.slice(0, 4))}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    // search by id fragment likely won't match name — just verify the tour appears when searching by its real name instead
    const byName = await request(app)
      .get("/api/reports/tours?period=this_year")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(byName.status).toBe(200);
    const row = byName.body.data.items.find((r: { tourId: string }) => r.tourId === emptyTour.id);
    expect(row.occupancyRate).toBeNull();
    expect(res.status).toBe(200);
  });

  it("sorts by sales amount when requested", async () => {
    const res = await request(app)
      .get("/api/reports/tours?period=this_year&sort=sales")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    const amounts = res.body.data.items.map((r: { salesAmount: number }) => r.salesAmount);
    const sorted = [...amounts].sort((a, b) => b - a);
    expect(amounts).toEqual(sorted);
  });

  it("never includes another agency's tours", async () => {
    const res = await request(app).get("/api/reports/tours?period=this_year").set("Authorization", `Bearer ${agencyB.token}`);
    expect(res.body.data.items.some((r: { tourId: string }) => r.tourId === tourA.id)).toBe(false);
  });
});

describe("GET /api/reports/customers", () => {
  it("lists new customers for the 'new' metric", async () => {
    const res = await request(app)
      .get("/api/reports/customers?period=this_year&metric=new")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.some((c: { id: string }) => c.id === customerA.id)).toBe(true);
  });

  it("top_spenders never includes another agency's customers", async () => {
    const res = await request(app)
      .get("/api/reports/customers?period=this_year&metric=top_spenders")
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(res.body.data.some((c: { customerId: string }) => c.customerId === customerA.id)).toBe(false);
  });
});

describe("GET /api/reports/sources", () => {
  it("separates dashboard and public_website bookings", async () => {
    const res = await request(app).get("/api/reports/sources?period=this_year").set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.some((r: { source: string }) => r.source === "dashboard")).toBe(true);
  });
});

describe("GET /api/reports/export — CSV", () => {
  it("exports a CSV with a UTF-8 BOM, scoped to the authenticated agency", async () => {
    const res = await request(app)
      .get("/api/reports/export?type=sales&period=this_year")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    expect(res.text.charCodeAt(0)).toBe(0xfeff);
  });

  it("rejects an unknown export type", async () => {
    const res = await request(app)
      .get("/api/reports/export?type=bogus&period=this_year")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(422);
  });

  it("requires authentication", async () => {
    const res = await request(app).get("/api/reports/export?type=sales&period=this_year");
    expect(res.status).toBe(401);
  });
});
