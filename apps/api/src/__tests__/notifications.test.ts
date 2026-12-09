import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Booking, Customer, Notification, Tour, User } from "../models";

const TEST_RUN_ID = Date.now();

let agencyA: { id: string; slug: string; token: string };
let agencyB: { id: string; slug: string; token: string };
let tourA: { id: string; slug: string };

async function registerAgency(suffix: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Notifications Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email: `notifications-test-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "testpass123",
    });
  return { id: res.body.data.agency.id as string, slug: res.body.data.agency.slug as string, token: res.body.data.token as string };
}

async function registerCustomer(agencySlug: string, suffix: string) {
  const res = await request(app).post(`/api/public/agencies/${agencySlug}/auth/register`).send({
    firstName: "Ayse",
    lastName: "Yilmaz",
    email: `notifications-customer-${suffix}-${TEST_RUN_ID}@turventa.local`,
    password: "customerpass123",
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
      name: `Notifications Test Tour ${TEST_RUN_ID}-${Math.random().toString(36).slice(2, 7)}`,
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
      capacity: 5,
      adultPrice: 1000,
      childPrice: 500,
      status: "active",
      ...overrides,
    });
  return res.body.data as { id: string };
}

beforeAll(async () => {
  agencyA = await registerAgency("a");
  agencyB = await registerAgency("b");
  tourA = await createTour(agencyA.token);
});

afterAll(async () => {
  for (const acentaId of [agencyA?.id, agencyB?.id].filter(Boolean) as string[]) {
    await Notification.destroy({ where: { acentaId } });
    await Booking.destroy({ where: { acentaId } });
    await Tour.destroy({ where: { acentaId } });
    await Customer.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await sequelize.close();
});

describe("GET /api/notifications", () => {
  it("requires authentication", async () => {
    const res = await request(app).get("/api/notifications");
    expect(res.status).toBe(401);
  });

  it("starts empty for a fresh agency", async () => {
    const res = await request(app).get("/api/notifications").set("Authorization", `Bearer ${agencyB.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.unreadCount).toBe(0);
  });
});

describe("a new public booking request notifies the agency", () => {
  it("creates a 'booking_request' notification visible only to the owning agency", async () => {
    const departure = await createDeparture(agencyA.token, tourA.id, { capacity: 5 });
    const customer = await registerCustomer(agencyA.slug, "req");

    const bookingRes = await request(app)
      .post(`/api/public/agencies/${agencyA.slug}/tours/${tourA.slug}/bookings`)
      .set("Authorization", `Bearer ${customer.token}`)
      .send({ departureId: departure.id, adultCount: 1, childCount: 0 });
    expect(bookingRes.status).toBe(201);

    const listA = await request(app).get("/api/notifications").set("Authorization", `Bearer ${agencyA.token}`);
    const match = listA.body.data.items.find((n: { type: string }) => n.type === "booking_request");
    expect(match).toBeTruthy();
    expect(match.isRead).toBe(false);
    expect(match.link).toMatch(/^\/dashboard\/bookings\/[0-9a-f-]{36}$/);
    expect(match.message).toContain(bookingRes.body.data.reference);
    expect(listA.body.data.unreadCount).toBeGreaterThanOrEqual(1);

    const listB = await request(app).get("/api/notifications").set("Authorization", `Bearer ${agencyB.token}`);
    expect(listB.body.data.items.some((n: { type: string }) => n.type === "booking_request")).toBe(false);
  });
});

describe("a departure that just reached full capacity notifies the agency", () => {
  it("creates a 'departure_full' notification when a booking fills the last seat", async () => {
    const departure = await createDeparture(agencyA.token, tourA.id, { capacity: 1 });
    const customer = await Customer.create({
      acentaId: agencyA.id,
      firstName: "Dolu",
      lastName: "Musteri",
      email: `notifications-full-${TEST_RUN_ID}@turventa.local`,
    });

    const bookingRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({
        tourId: tourA.id,
        departureId: departure.id,
        customerId: customer.id,
        adultCount: 1,
        childCount: 0,
        status: "confirmed",
      });
    expect(bookingRes.status).toBe(201);

    const list = await request(app).get("/api/notifications").set("Authorization", `Bearer ${agencyA.token}`);
    const match = list.body.data.items.find((n: { type: string }) => n.type === "departure_full");
    expect(match).toBeTruthy();
  });
});

describe("marking notifications as read", () => {
  it("marks a single notification read and it no longer counts as unread", async () => {
    const list = await request(app).get("/api/notifications").set("Authorization", `Bearer ${agencyA.token}`);
    const unreadBefore = list.body.data.unreadCount;
    const target = list.body.data.items.find((n: { isRead: boolean }) => !n.isRead);
    expect(target).toBeTruthy();

    const readRes = await request(app)
      .patch(`/api/notifications/${target.id}/read`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(readRes.status).toBe(200);
    expect(readRes.body.data.isRead).toBe(true);

    const after = await request(app).get("/api/notifications").set("Authorization", `Bearer ${agencyA.token}`);
    expect(after.body.data.unreadCount).toBe(unreadBefore - 1);
  });

  it("cannot mark another agency's notification as read", async () => {
    const list = await request(app).get("/api/notifications").set("Authorization", `Bearer ${agencyA.token}`);
    const target = list.body.data.items[0];

    const res = await request(app)
      .patch(`/api/notifications/${target.id}/read`)
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(res.status).toBe(404);
  });

  it("marks everything read in one call", async () => {
    const res = await request(app).post("/api/notifications/read-all").set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);

    const after = await request(app).get("/api/notifications").set("Authorization", `Bearer ${agencyA.token}`);
    expect(after.body.data.unreadCount).toBe(0);
  });
});
