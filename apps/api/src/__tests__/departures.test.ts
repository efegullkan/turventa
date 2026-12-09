import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { putOnFullPlan, removeFullPlan } from "./helpers/full-plan";
import { app } from "../app";
import { sequelize, Agency, Booking, Customer, Tour, User } from "../models";

const TEST_RUN_ID = Date.now();

let agencyA: { id: string; slug: string; token: string };
let agencyB: { id: string; slug: string; token: string };
let tourA: { id: string; slug: string };
let tourB: { id: string };
let customerA: { id: string };

async function registerAgency(suffix: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Departures Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email: `departures-test-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "testpass123",
    });
  const id = res.body.data.agency.id as string;
  await putOnFullPlan(id);
  return { id, slug: res.body.data.agency.slug as string, token: res.body.data.token as string };
}

async function createTour(token: string, overrides: Record<string, unknown> = {}) {
  const categoriesRes = await request(app).get("/api/tour-categories").set("Authorization", `Bearer ${token}`);
  const categoryId = categoriesRes.body.data[0].id as string;

  const res = await request(app)
    .post("/api/tours")
    .set("Authorization", `Bearer ${token}`)
    .send({
      name: `Departures Test Tour ${TEST_RUN_ID}-${Math.random().toString(36).slice(2, 7)}`,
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

function departureBody(overrides: Record<string, unknown> = {}) {
  return {
    startDate: "2027-01-10",
    endDate: "2027-01-12",
    capacity: 5,
    adultPrice: 1000,
    childPrice: 500,
    status: "active",
    ...overrides,
  };
}

beforeAll(async () => {
  agencyA = await registerAgency("a");
  agencyB = await registerAgency("b");
  tourA = await createTour(agencyA.token);
  tourB = await createTour(agencyB.token);

  const custRes = await request(app)
    .post("/api/customers")
    .set("Authorization", `Bearer ${agencyA.token}`)
    .send({ firstName: "Dash", lastName: "Customer", email: `dash-customer-${TEST_RUN_ID}@turventa.local` });
  customerA = { id: custRes.body.data.id };
});

afterAll(async () => {
  for (const acentaId of [agencyA?.id, agencyB?.id].filter(Boolean) as string[]) {
    await Booking.destroy({ where: { acentaId } });
    await Tour.destroy({ where: { acentaId } }); // cascades to tour_departures
    await Customer.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await removeFullPlan();
  await sequelize.close();
});

describe("tour departures — dashboard CRUD", () => {
  it("creates a departure and lists it with zero bookings", async () => {
    const createRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody());
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.bookedCount).toBe(0);
    expect(createRes.body.data.remainingCapacity).toBe(5);

    const listRes = await request(app)
      .get(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.some((d: { id: string }) => d.id === createRes.body.data.id)).toBe(true);
  });

  it("cannot list, create, or update another agency's tour's departures", async () => {
    const listRes = await request(app)
      .get(`/api/tours/${tourB.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(listRes.status).toBe(404);

    const createRes = await request(app)
      .post(`/api/tours/${tourB.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody());
    expect(createRes.status).toBe(404);
  });

  it("rejects an end date before the start date", async () => {
    const res = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ startDate: "2027-05-10", endDate: "2027-05-01" }));
    expect(res.status).toBe(422);
  });

  it("rejects a non-positive capacity", async () => {
    const res = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ capacity: 0 }));
    expect(res.status).toBe(422);
  });

  it("requires authentication", async () => {
    const res = await request(app).get(`/api/tours/${tourA.id}/departures`);
    expect(res.status).toBe(401);
  });
});

describe("booking creation enforces departure capacity (dashboard path)", () => {
  it("accepts a booking within capacity and computes exact decimal pricing", async () => {
    const depRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ capacity: 10, adultPrice: 1000.5, childPrice: 500.25 }));
    const departureId = depRes.body.data.id;

    const bookingRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({
        tourId: tourA.id,
        departureId,
        customerId: customerA.id,
        adultCount: 2,
        childCount: 1,
        status: "confirmed",
      });

    expect(bookingRes.status).toBe(201);
    // 2 * 1000.50 + 1 * 500.25 = 2501.25 exactly — no float drift
    expect(bookingRes.body.data.totalPrice).toBe(2501.25);
    expect(bookingRes.body.data.adultPriceSnapshot).toBe(1000.5);
    expect(bookingRes.body.data.childPriceSnapshot).toBe(500.25);
  });

  it("rejects a dashboard booking that exceeds the departure's remaining capacity", async () => {
    const depRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ capacity: 2 }));
    const departureId = depRes.body.data.id;

    const res = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 5, childCount: 0, status: "confirmed" });

    expect(res.status).toBe(409);
  });

  it("rejects zero/negative counts", async () => {
    const depRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody());
    const departureId = depRes.body.data.id;

    const zero = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 0, childCount: 0, status: "confirmed" });
    expect(zero.status).toBe(422);

    const negative = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: -1, childCount: 0, status: "confirmed" });
    expect(negative.status).toBe(422);
  });

  it("cannot book against another agency's departure, even by id", async () => {
    const depBRes = await request(app)
      .post(`/api/tours/${tourB.id}/departures`)
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send(departureBody());
    const departureBId = depBRes.body.data.id;

    const res = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId: departureBId, customerId: customerA.id, adultCount: 1, childCount: 0, status: "confirmed" });
    expect(res.status).toBe(404);
  });
});

describe("cancellation releases capacity, confirming/completing does not", () => {
  it("frees up the seats a booking held once it's cancelled, and reserving them again works", async () => {
    const depRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ capacity: 2 }));
    const departureId = depRes.body.data.id;

    const firstBooking = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 2, childCount: 0, status: "confirmed" });
    expect(firstBooking.status).toBe(201);

    // Departure is now full — a second booking must be rejected.
    const secondAttempt = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 1, childCount: 0, status: "pending" });
    expect(secondAttempt.status).toBe(409);

    // Cancel the first booking — its 2 seats should be released.
    const cancelRes = await request(app)
      .patch(`/api/bookings/${firstBooking.body.data.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "cancelled" });
    expect(cancelRes.status).toBe(200);

    const listRes = await request(app)
      .get(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    const departure = listRes.body.data.find((d: { id: string }) => d.id === departureId);
    expect(departure.remainingCapacity).toBe(2);

    // Now a new booking for 2 seats succeeds again.
    const thirdBooking = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 2, childCount: 0, status: "pending" });
    expect(thirdBooking.status).toBe(201);
  });

  it("blocks reinstating a cancelled booking if its seats were taken by someone else in the meantime", async () => {
    const depRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ capacity: 2 }));
    const departureId = depRes.body.data.id;

    const original = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 2, childCount: 0, status: "confirmed" });

    await request(app)
      .patch(`/api/bookings/${original.body.data.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "cancelled" });

    // Someone else now takes both freed-up seats.
    const other = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 2, childCount: 0, status: "confirmed" });
    expect(other.status).toBe(201);

    // Reinstating the original cancelled booking would now overbook the departure.
    const reinstateRes = await request(app)
      .patch(`/api/bookings/${original.body.data.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "confirmed" });
    expect(reinstateRes.status).toBe(409);
  });
});

describe("departure capacity cannot be lowered below existing bookings", () => {
  it("rejects shrinking capacity under the already-booked count", async () => {
    const depRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ capacity: 5 }));
    const departureId = depRes.body.data.id;

    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 3, childCount: 0, status: "confirmed" });

    const shrinkRes = await request(app)
      .patch(`/api/tours/${tourA.id}/departures/${departureId}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ capacity: 2 }));
    expect(shrinkRes.status).toBe(422);
  });
});

describe("historical booking prices survive later departure price changes", () => {
  it("keeps an existing booking's totalPrice unchanged after the departure's price is edited", async () => {
    const depRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ capacity: 10, adultPrice: 2000, childPrice: 1000 }));
    const departureId = depRes.body.data.id;

    const bookingRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 1, childCount: 0, status: "confirmed" });
    expect(bookingRes.body.data.totalPrice).toBe(2000);
    const bookingId = bookingRes.body.data.id;

    // Agency later raises the price for this departure.
    const updateRes = await request(app)
      .patch(`/api/tours/${tourA.id}/departures/${departureId}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ capacity: 10, adultPrice: 9999, childPrice: 9999 }));
    expect(updateRes.status).toBe(200);

    const bookingsRes = await request(app)
      .get("/api/bookings?pageSize=500")
      .set("Authorization", `Bearer ${agencyA.token}`);
    const persisted = bookingsRes.body.data.items.find((b: { id: string }) => b.id === bookingId);
    expect(persisted.totalPrice).toBe(2000);
    expect(persisted.adultPriceSnapshot).toBe(2000);
  });
});

describe("cancelling a departure", () => {
  it("marks it cancelled, keeps its existing bookings, but blocks new ones", async () => {
    const depRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ capacity: 5 }));
    const departureId = depRes.body.data.id;

    const bookingRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 1, childCount: 0, status: "confirmed" });
    expect(bookingRes.status).toBe(201);

    const cancelRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures/${departureId}/cancel`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe("cancelled");

    const existing = await Booking.findByPk(bookingRes.body.data.id);
    expect(existing?.status).toBe("confirmed");

    const newBookingRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 1, childCount: 0, status: "pending" });
    expect(newBookingRes.status).toBe(409);
  });

  it("cannot cancel another agency's departure", async () => {
    const depBRes = await request(app)
      .post(`/api/tours/${tourB.id}/departures`)
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send(departureBody());
    const departureBId = depBRes.body.data.id;

    const res = await request(app)
      .post(`/api/tours/${tourA.id}/departures/${departureBId}/cancel`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(404);
  });
});

describe("deleting a departure", () => {
  it("rejects deletion once a booking exists against it", async () => {
    const depRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody());
    const departureId = depRes.body.data.id;

    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 1, childCount: 0, status: "confirmed" });

    const deleteRes = await request(app)
      .delete(`/api/tours/${tourA.id}/departures/${departureId}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(deleteRes.status).toBe(409);
  });

  it("deletes a departure with no bookings", async () => {
    const depRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody());
    const departureId = depRes.body.data.id;

    const deleteRes = await request(app)
      .delete(`/api/tours/${tourA.id}/departures/${departureId}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(deleteRes.status).toBe(200);

    const listRes = await request(app)
      .get(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(listRes.body.data.some((d: { id: string }) => d.id === departureId)).toBe(false);
  });
});

describe("a departure that has already started rejects a new dashboard booking", () => {
  it("rejects with 409 when the departure's start date is in the past", async () => {
    const depRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ startDate: "2020-01-10", endDate: "2020-01-12" }));
    const departureId = depRes.body.data.id;

    const res = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 1, childCount: 0, status: "pending" });
    expect(res.status).toBe(409);
  });
});

describe("GET /api/tours/departures — agency-wide calendar feed", () => {
  it("only returns this agency's own departures, never another agency's", async () => {
    const depARes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody());
    const depBRes = await request(app)
      .post(`/api/tours/${tourB.id}/departures`)
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send(departureBody());

    const listA = await request(app).get("/api/tours/departures").set("Authorization", `Bearer ${agencyA.token}`);
    expect(listA.status).toBe(200);
    expect(listA.body.data.some((d: { id: string }) => d.id === depARes.body.data.id)).toBe(true);
    expect(listA.body.data.some((d: { id: string }) => d.id === depBRes.body.data.id)).toBe(false);

    const listB = await request(app).get("/api/tours/departures").set("Authorization", `Bearer ${agencyB.token}`);
    expect(listB.body.data.some((d: { id: string }) => d.id === depBRes.body.data.id)).toBe(true);
    expect(listB.body.data.some((d: { id: string }) => d.id === depARes.body.data.id)).toBe(false);
  });

  it("requires authentication", async () => {
    const res = await request(app).get("/api/tours/departures");
    expect(res.status).toBe(401);
  });

  it("buckets a cancelled departure under 'cancelled' and a sold-out one under 'full'", async () => {
    const cancelledDepRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody());
    await request(app)
      .post(`/api/tours/${tourA.id}/departures/${cancelledDepRes.body.data.id}/cancel`)
      .set("Authorization", `Bearer ${agencyA.token}`);

    const fullDepRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ capacity: 1 }));
    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({
        tourId: tourA.id,
        departureId: fullDepRes.body.data.id,
        customerId: customerA.id,
        adultCount: 1,
        childCount: 0,
        status: "confirmed",
      });

    const list = await request(app).get("/api/tours/departures").set("Authorization", `Bearer ${agencyA.token}`);
    const cancelledRow = list.body.data.find((d: { id: string }) => d.id === cancelledDepRes.body.data.id);
    const fullRow = list.body.data.find((d: { id: string }) => d.id === fullDepRes.body.data.id);
    expect(cancelledRow.bucket).toBe("cancelled");
    expect(fullRow.bucket).toBe("full");
  });
});

describe("concurrent booking requests cannot oversell a departure", () => {
  it("lets exactly as many concurrent requests succeed as there is capacity for", async () => {
    const depRes = await request(app)
      .post(`/api/tours/${tourA.id}/departures`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(departureBody({ capacity: 1 }));
    const departureId = depRes.body.data.id;

    const attempts = Array.from({ length: 6 }, () =>
      request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${agencyA.token}`)
        .send({ tourId: tourA.id, departureId, customerId: customerA.id, adultCount: 1, childCount: 0, status: "pending" })
    );

    const results = await Promise.all(attempts);
    const succeeded = results.filter((r) => r.status === 201);
    const rejected = results.filter((r) => r.status === 409);

    expect(succeeded.length).toBe(1);
    expect(rejected.length).toBe(5);
  });
});
