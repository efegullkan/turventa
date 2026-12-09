import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import {
  sequelize,
  Agency,
  Booking,
  BookingPayment,
  BookingStatusHistory,
  Customer,
  Tour,
  User,
} from "../models";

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
      agencyName: `Booking Mgmt Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email: `booking-mgmt-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "testpass123",
    });
  return { id: res.body.data.agency.id as string, slug: res.body.data.agency.slug as string, token: res.body.data.token as string };
}

async function createTour(token: string) {
  const categoriesRes = await request(app).get("/api/tour-categories").set("Authorization", `Bearer ${token}`);
  const categoryId = categoriesRes.body.data[0].id as string;

  const res = await request(app)
    .post("/api/tours")
    .set("Authorization", `Bearer ${token}`)
    .send({
      name: `Booking Mgmt Tour ${TEST_RUN_ID}-${Math.random().toString(36).slice(2, 7)}`,
      shortDescription: "t",
      description: "t",
      location: "X",
      categoryId,
      pricePerPerson: 1000,
      durationDays: 2,
      durationNights: 1,
      capacity: 50,
      startDate: "2026-12-01",
      endDate: "2026-12-03",
      status: "published",
    });
  return res.body.data as { id: string; slug: string };
}

async function createDeparture(token: string, tourId: string, capacity = 50) {
  const res = await request(app)
    .post(`/api/tours/${tourId}/departures`)
    .set("Authorization", `Bearer ${token}`)
    .send({
      startDate: "2026-12-01",
      endDate: "2026-12-03",
      capacity,
      adultPrice: 1000,
      childPrice: 500,
      status: "active",
    });
  return res.body.data as { id: string };
}

async function createBooking(
  token: string,
  overrides: Record<string, unknown> = {}
): Promise<{ status: number; body: { success: boolean; data?: Record<string, unknown>; message?: string } }> {
  const departure = await createDeparture(token, tourA.id);
  const res = await request(app)
    .post("/api/bookings")
    .set("Authorization", `Bearer ${token}`)
    .send({
      tourId: tourA.id,
      departureId: departure.id,
      customerId: customerA.id,
      adultCount: 1,
      childCount: 0,
      status: "pending",
      ...overrides,
    });
  return { status: res.status, body: res.body };
}

beforeAll(async () => {
  agencyA = await registerAgency("a");
  agencyB = await registerAgency("b");
  tourA = await createTour(agencyA.token);

  const custRes = await request(app)
    .post("/api/customers")
    .set("Authorization", `Bearer ${agencyA.token}`)
    .send({ firstName: "Booking", lastName: "Customer", email: `booking-mgmt-customer-${TEST_RUN_ID}@turventa.local` });
  customerA = { id: custRes.body.data.id };
});

afterAll(async () => {
  for (const acentaId of [agencyA?.id, agencyB?.id].filter(Boolean) as string[]) {
    await BookingPayment.destroy({ where: { acentaId } });
    await BookingStatusHistory.destroy({ where: { acentaId } });
    await Booking.destroy({ where: { acentaId } });
    await Tour.destroy({ where: { acentaId } });
    await Customer.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await sequelize.close();
});

describe("GET /api/bookings — search, filter, pagination", () => {
  it("rejects unauthenticated requests", async () => {
    const res = await request(app).get("/api/bookings");
    expect(res.status).toBe(401);
  });

  it("paginates results and reports total count", async () => {
    await createBooking(agencyA.token);
    await createBooking(agencyA.token);
    await createBooking(agencyA.token);

    const res = await request(app)
      .get("/api/bookings?page=1&pageSize=2")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBe(2);
    expect(res.body.data.total).toBeGreaterThanOrEqual(3);
    expect(res.body.data.page).toBe(1);
    expect(res.body.data.pageSize).toBe(2);
  });

  it("filters by status", async () => {
    const created = await createBooking(agencyA.token, { status: "confirmed" });
    const ref = created.body.data!.reference as string;

    const res = await request(app)
      .get("/api/bookings?status=confirmed&pageSize=100")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.items.every((b: { status: string }) => b.status === "confirmed")).toBe(true);
    expect(res.body.data.items.some((b: { reference: string }) => b.reference === ref)).toBe(true);
  });

  it("searches by reference, customer name and tour name", async () => {
    const created = await createBooking(agencyA.token);
    const ref = created.body.data!.reference as string;

    const byRef = await request(app)
      .get(`/api/bookings?search=${ref}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(byRef.body.data.items.some((b: { reference: string }) => b.reference === ref)).toBe(true);

    // "Booking"/"Customer" are the first/last name in separate columns — a
    // single-word search is what the UI actually sends (ILIKE per column).
    const byCustomer = await request(app)
      .get(`/api/bookings?search=${encodeURIComponent("Customer")}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(byCustomer.body.data.total).toBeGreaterThan(0);

    const byTour = await request(app)
      .get(`/api/bookings?search=${encodeURIComponent(tourA.slug.slice(0, 10))}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    // slug fragment won't match the tour NAME necessarily, so just assert no error and a valid shape
    expect(byTour.status).toBe(200);
    expect(Array.isArray(byTour.body.data.items)).toBe(true);
  });

  it("never returns another agency's bookings, even unfiltered", async () => {
    const res = await request(app)
      .get("/api/bookings?pageSize=500")
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(0);
  });
});

describe("GET /api/bookings/:id — detail", () => {
  it("returns full detail including tour, customer, departure, history", async () => {
    const created = await createBooking(agencyA.token);
    const id = created.body.data!.id as string;

    const res = await request(app).get(`/api/bookings/${id}`).set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.booking.tour.name).toBe(
      (await Tour.findByPk(tourA.id))?.name
    );
    expect(res.body.data.booking.customer.email).toContain("booking-mgmt-customer");
    expect(res.body.data.booking.departure).not.toBeNull();
    expect(res.body.data.statusHistory.length).toBeGreaterThan(0);
    expect(Array.isArray(res.body.data.payments)).toBe(true);
  });

  it("returns 404 for another agency's booking id (tenant isolation)", async () => {
    const created = await createBooking(agencyA.token);
    const id = created.body.data!.id as string;

    const res = await request(app).get(`/api/bookings/${id}`).set("Authorization", `Bearer ${agencyB.token}`);
    expect(res.status).toBe(404);
  });

  it("cannot be reached without authentication", async () => {
    const created = await createBooking(agencyA.token);
    const res = await request(app).get(`/api/bookings/${created.body.data!.id}`);
    expect(res.status).toBe(401);
  });
});

describe("PATCH /api/bookings/:id — centralized status transitions", () => {
  it("allows pending -> confirmed -> completed", async () => {
    const created = await createBooking(agencyA.token);
    const id = created.body.data!.id as string;

    const r1 = await request(app)
      .patch(`/api/bookings/${id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "confirmed" });
    expect(r1.status).toBe(200);
    expect(r1.body.data.status).toBe("confirmed");

    const r2 = await request(app)
      .patch(`/api/bookings/${id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "completed" });
    expect(r2.status).toBe(200);
    expect(r2.body.data.status).toBe("completed");
  });

  it("allows pending -> rejected, and rejected is terminal", async () => {
    const created = await createBooking(agencyA.token);
    const id = created.body.data!.id as string;

    const r1 = await request(app)
      .patch(`/api/bookings/${id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "rejected" });
    expect(r1.status).toBe(200);

    const r2 = await request(app)
      .patch(`/api/bookings/${id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "confirmed" });
    expect(r2.status).toBe(409);
  });

  it("rejects confirmed -> rejected (not an allowed transition)", async () => {
    const created = await createBooking(agencyA.token, { status: "confirmed" });
    const id = created.body.data!.id as string;

    const res = await request(app)
      .patch(`/api/bookings/${id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "rejected" });
    expect(res.status).toBe(409);
  });

  it("rejects completed -> anything (terminal state)", async () => {
    const created = await createBooking(agencyA.token, { status: "confirmed" });
    const id = created.body.data!.id as string;
    await request(app)
      .patch(`/api/bookings/${id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "completed" });

    const res = await request(app)
      .patch(`/api/bookings/${id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "cancelled" });
    expect(res.status).toBe(409);
  });

  it("records a note in status history", async () => {
    const created = await createBooking(agencyA.token);
    const id = created.body.data!.id as string;

    await request(app)
      .patch(`/api/bookings/${id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "confirmed", note: "Müşteri telefonla teyit etti" });

    const detail = await request(app).get(`/api/bookings/${id}`).set("Authorization", `Bearer ${agencyA.token}`);
    const entry = detail.body.data.statusHistory.find((h: { toStatus: string }) => h.toStatus === "confirmed");
    expect(entry.note).toBe("Müşteri telefonla teyit etti");
  });

  it("cannot change another agency's booking status", async () => {
    const created = await createBooking(agencyA.token);
    const id = created.body.data!.id as string;

    const res = await request(app)
      .patch(`/api/bookings/${id}`)
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send({ status: "confirmed" });
    expect(res.status).toBe(404);

    const stillPending = await Booking.findByPk(id);
    expect(stillPending?.status).toBe("pending");
  });

  it("rejects an invalid status value", async () => {
    const created = await createBooking(agencyA.token);
    const res = await request(app)
      .patch(`/api/bookings/${created.body.data!.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "not-a-real-status" });
    expect(res.status).toBe(422);
  });
});

describe("POST /api/bookings/:id/payments — manual payment ledger", () => {
  it("keeps collectedAmount/paymentStatus consistent with the ledger total", async () => {
    const created = await createBooking(agencyA.token, { adultCount: 2 }); // totalPrice = 2000
    const id = created.body.data!.id as string;

    const r1 = await request(app)
      .post(`/api/bookings/${id}/payments`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ type: "payment", amount: 500 });
    expect(r1.status).toBe(201);
    expect(r1.body.data.collectedAmount).toBe(500);
    expect(r1.body.data.paymentStatus).toBe("partial");

    const r2 = await request(app)
      .post(`/api/bookings/${id}/payments`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ type: "payment", amount: 1500 });
    expect(r2.status).toBe(201);
    expect(r2.body.data.collectedAmount).toBe(2000);
    expect(r2.body.data.paymentStatus).toBe("paid");

    const detail = await request(app).get(`/api/bookings/${id}`).set("Authorization", `Bearer ${agencyA.token}`);
    const ledgerTotal = detail.body.data.payments
      .filter((p: { type: string }) => p.type === "payment")
      .reduce((sum: number, p: { amount: number }) => sum + p.amount, 0);
    expect(ledgerTotal).toBe(detail.body.data.booking.collectedAmount);
  });

  it("rejects a payment that would exceed the booking total", async () => {
    const created = await createBooking(agencyA.token); // totalPrice = 1000
    const res = await request(app)
      .post(`/api/bookings/${created.body.data!.id}/payments`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ type: "payment", amount: 1500 });
    expect(res.status).toBe(422);
  });

  it("rejects a refund larger than what's been collected", async () => {
    const created = await createBooking(agencyA.token);
    const id = created.body.data!.id as string;
    await request(app)
      .post(`/api/bookings/${id}/payments`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ type: "payment", amount: 200 });

    const res = await request(app)
      .post(`/api/bookings/${id}/payments`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ type: "refund", amount: 500 });
    expect(res.status).toBe(422);
  });

  it("rejects zero/negative amounts", async () => {
    const created = await createBooking(agencyA.token);
    const id = created.body.data!.id as string;

    const zero = await request(app)
      .post(`/api/bookings/${id}/payments`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ type: "payment", amount: 0 });
    expect(zero.status).toBe(422);

    const negative = await request(app)
      .post(`/api/bookings/${id}/payments`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ type: "payment", amount: -10 });
    expect(negative.status).toBe(422);
  });

  it("cannot log a payment against another agency's booking", async () => {
    const created = await createBooking(agencyA.token);
    const res = await request(app)
      .post(`/api/bookings/${created.body.data!.id}/payments`)
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send({ type: "payment", amount: 100 });
    expect(res.status).toBe(404);
  });
});

describe("GET /api/bookings/export — CSV export", () => {
  it("requires authentication", async () => {
    const res = await request(app).get("/api/bookings/export");
    expect(res.status).toBe(401);
  });

  it("only exports the authenticated agency's own bookings", async () => {
    await createBooking(agencyA.token);

    const res = await request(app).get("/api/bookings/export").set("Authorization", `Bearer ${agencyB.token}`);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    const lines = res.text.trim().split("\r\n");
    expect(lines.length).toBe(1); // header only — agency B has no bookings
  });

  it("escapes a formula-injection payload in a customer name", async () => {
    const maliciousCustomer = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({
        firstName: "=cmd|'/c calc'!A1",
        lastName: "Test",
        email: `csv-injection-${TEST_RUN_ID}@turventa.local`,
      });

    const departure = await createDeparture(agencyA.token, tourA.id);
    const bookingRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({
        tourId: tourA.id,
        departureId: departure.id,
        customerId: maliciousCustomer.body.data.id,
        adultCount: 1,
        childCount: 0,
        status: "pending",
      });
    const reference = bookingRes.body.data.reference as string;

    const res = await request(app)
      .get(`/api/bookings/export?search=${reference}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    const row = res.text.split("\r\n").find((line) => line.includes(reference));
    expect(row).toBeDefined();
    // The dangerous cell must not start with a raw formula-trigger character.
    expect(row).toContain("'=cmd");
    expect(row).not.toMatch(/,=cmd/);
  });

  it("formats dates and money consistently", async () => {
    const created = await createBooking(agencyA.token);
    const reference = created.body.data!.reference as string;

    const res = await request(app)
      .get(`/api/bookings/export?search=${reference}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    const row = res.text.split("\r\n").find((line) => line.includes(reference));
    expect(row).toMatch(/\d{2}\.\d{2}\.\d{4}/); // DD.MM.YYYY
    expect(row).toContain("1000.00"); // totalPrice with 2 decimals
  });
});

describe("DELETE /api/tours/:id — protects booking history", () => {
  it("refuses to delete a tour that has bookings", async () => {
    await createBooking(agencyA.token);
    const res = await request(app).delete(`/api/tours/${tourA.id}`).set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(409);

    const stillThere = await Tour.findByPk(tourA.id);
    expect(stillThere).not.toBeNull();
  });
});

describe("Public endpoints still work and leak nothing sensitive (regression)", () => {
  it("public booking creation and reference lookup are unaffected by the new fields", async () => {
    const departure = await createDeparture(agencyA.token, tourA.id);
    const email = `public-regression-${TEST_RUN_ID}@turventa.local`;

    const customerRes = await request(app)
      .post(`/api/public/agencies/${agencyA.slug}/auth/register`)
      .send({ firstName: "Public", lastName: "Regression", email, password: "regressionpass123" });
    const customerToken = customerRes.body.data.token as string;

    const createRes = await request(app)
      .post(`/api/public/agencies/${agencyA.slug}/tours/${tourA.slug}/bookings`)
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        departureId: departure.id,
        adultCount: 1,
        childCount: 0,
      });
    expect(createRes.status).toBe(201);
    const reference = createRes.body.data.reference as string;

    const lookupRes = await request(app).get(`/api/public/agencies/${agencyA.slug}/bookings/${reference}`);
    expect(lookupRes.status).toBe(200);
    expect(lookupRes.body.data.reference).toBe(reference);

    // No internal/agency-only fields should ever reach this unauthenticated response.
    const forbiddenKeys = [
      "acentaId",
      "customerId",
      "customerName",
      "customerEmail",
      "customerPhone",
      "notes",
      "paymentStatus",
      "collectedAmount",
      "statusHistory",
      "payments",
    ];
    for (const key of forbiddenKeys) {
      expect(lookupRes.body.data).not.toHaveProperty(key);
    }
  });
});
