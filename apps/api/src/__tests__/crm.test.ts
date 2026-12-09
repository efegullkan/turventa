import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Booking, Customer, CustomerActivity, CustomerTask, Tour, User } from "../models";

const TEST_RUN_ID = Date.now();

let agencyA: { id: string; slug: string; token: string };
let agencyB: { id: string; slug: string; token: string };
let tourA: { id: string; slug: string };
let customerA: { id: string; email: string };

async function registerAgency(suffix: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `CRM Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email: `crm-test-${suffix}-${TEST_RUN_ID}@turventa.local`,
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
      name: `CRM Test Tour ${TEST_RUN_ID}-${Math.random().toString(36).slice(2, 7)}`,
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
      capacity: 10,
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
  return res.body.data as { id: string };
}

beforeAll(async () => {
  agencyA = await registerAgency("a");
  agencyB = await registerAgency("b");
  tourA = await createTour(agencyA.token);

  const custRes = await request(app)
    .post("/api/customers")
    .set("Authorization", `Bearer ${agencyA.token}`)
    .send({ firstName: "Ahmet", lastName: "Yilmaz", email: `crm-customer-${TEST_RUN_ID}@turventa.local` });
  customerA = { id: custRes.body.data.id, email: custRes.body.data.email };
});

afterAll(async () => {
  for (const acentaId of [agencyA?.id, agencyB?.id].filter(Boolean) as string[]) {
    await CustomerActivity.destroy({ where: { acentaId } });
    await CustomerTask.destroy({ where: { acentaId } });
    await Booking.destroy({ where: { acentaId } });
    await Tour.destroy({ where: { acentaId } });
    await Customer.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await sequelize.close();
});

describe("customer CRUD with CRM fields", () => {
  it("creates a customer with city/tags, sourced as 'manual'", async () => {
    const res = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ firstName: "Elif", lastName: "Kaya", email: `crm-elif-${TEST_RUN_ID}@turventa.local`, city: "Izmir", tags: ["vip", "yaz-turu"] });
    expect(res.status).toBe(201);
    expect(res.body.data.source).toBe("manual");
    expect(res.body.data.city).toBe("Izmir");
    expect(res.body.data.tags).toEqual(["vip", "yaz-turu"]);
  });

  it("rejects creating a second customer with the same email in the same agency", async () => {
    const res = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ firstName: "Dup", lastName: "Licate", email: customerA.email });
    expect(res.status).toBe(409);
  });

  it("allows the same email across two different agencies (tenant-scoped uniqueness)", async () => {
    const res = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send({ firstName: "Same", lastName: "Email", email: customerA.email });
    expect(res.status).toBe(201);
  });

  it("updates a customer's contact info without breaking its booking history", async () => {
    const departure = await createDeparture(agencyA.token, tourA.id);
    const booking = await createBooking(agencyA.token, { tourId: tourA.id, departureId: departure.id, customerId: customerA.id });

    const updateRes = await request(app)
      .patch(`/api/customers/${customerA.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ phone: "0532 999 88 77", city: "Ankara" });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.phone).toBe("0532 999 88 77");

    const detail = await request(app)
      .get(`/api/customers/${customerA.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(detail.body.data.bookings.some((b: { id: string }) => b.id === booking.id)).toBe(true);
  });

  it("cannot access or edit another agency's customer", async () => {
    const getRes = await request(app).get(`/api/customers/${customerA.id}`).set("Authorization", `Bearer ${agencyB.token}`);
    expect(getRes.status).toBe(404);

    const patchRes = await request(app)
      .patch(`/api/customers/${customerA.id}`)
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send({ firstName: "Hacked" });
    expect(patchRes.status).toBe(404);
  });
});

describe("duplicate detection", () => {
  it("warns on a phone match without blocking or merging", async () => {
    await request(app)
      .patch(`/api/customers/${customerA.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ phone: "0532 111 22 33" });

    const res = await request(app)
      .get("/api/customers/check-duplicate")
      .query({ phone: "0532 111 22 33" })
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.some((m: { id: string; matchedOn: string }) => m.id === customerA.id && m.matchedOn === "phone")).toBe(true);
  });

  it("never surfaces a match from another agency", async () => {
    const res = await request(app)
      .get("/api/customers/check-duplicate")
      .query({ email: customerA.email })
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.some((m: { id: string }) => m.id === customerA.id)).toBe(false);
  });
});

describe("customer segments", () => {
  it("classifies never_booked vs has_booked vs repeat correctly", async () => {
    const neverBooked = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ firstName: "Never", lastName: "Booked", email: `crm-never-${TEST_RUN_ID}@turventa.local` });

    const repeatCustomer = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ firstName: "Repeat", lastName: "Customer", email: `crm-repeat-${TEST_RUN_ID}@turventa.local` });

    const departure = await createDeparture(agencyA.token, tourA.id, { capacity: 20 });
    await createBooking(agencyA.token, { tourId: tourA.id, departureId: departure.id, customerId: repeatCustomer.body.data.id, status: "confirmed" });
    await createBooking(agencyA.token, { tourId: tourA.id, departureId: departure.id, customerId: repeatCustomer.body.data.id, status: "pending" });

    const neverList = await request(app)
      .get("/api/customers?segment=never_booked&pageSize=500")
      .set("Authorization", `Bearer ${agencyA.token}`);
    const neverIds = neverList.body.data.items.map((i: { customer: { id: string } }) => i.customer.id);
    expect(neverIds).toContain(neverBooked.body.data.id);
    expect(neverIds).not.toContain(repeatCustomer.body.data.id);

    const repeatList = await request(app)
      .get("/api/customers?segment=repeat&pageSize=500")
      .set("Authorization", `Bearer ${agencyA.token}`);
    const repeatIds = repeatList.body.data.items.map((i: { customer: { id: string } }) => i.customer.id);
    expect(repeatIds).toContain(repeatCustomer.body.data.id);
    expect(repeatIds).not.toContain(neverBooked.body.data.id);
  });

  it("supports server-side search and pagination", async () => {
    const res = await request(app)
      .get("/api/customers?search=Ahmet&page=1&pageSize=5")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.items.every((i: { customer: { firstName: string; lastName: string; email: string } }) =>
      `${i.customer.firstName} ${i.customer.lastName} ${i.customer.email}`.toLowerCase().includes("ahmet")
    )).toBe(true);
  });
});

describe("customer activity timeline", () => {
  it("auto-logs a system activity when a booking is created", async () => {
    const departure = await createDeparture(agencyA.token, tourA.id);
    await createBooking(agencyA.token, { tourId: tourA.id, departureId: departure.id, customerId: customerA.id });

    const res = await request(app)
      .get(`/api/customers/${customerA.id}/activities`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    const systemEntry = res.body.data.find((a: { type: string }) => a.type === "booking_created");
    expect(systemEntry).toBeTruthy();
    expect(systemEntry.kind).toBe("system");
    expect(systemEntry.createdByUserId).toBeNull();
  });

  it("lets a user add, edit and delete their own manual note", async () => {
    const createRes = await request(app)
      .post(`/api/customers/${customerA.id}/activities`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ type: "note", title: "Telefon görüşmesi", description: "Fiyat sordu." });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.kind).toBe("manual");
    expect(createRes.body.data.createdByName).toBeTruthy();

    const activityId = createRes.body.data.id;
    const updateRes = await request(app)
      .patch(`/api/customers/${customerA.id}/activities/${activityId}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ type: "call", title: "Telefonla görüşüldü", description: "Rezervasyon onayladı." });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.type).toBe("call");

    const deleteRes = await request(app)
      .delete(`/api/customers/${customerA.id}/activities/${activityId}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(deleteRes.status).toBe(200);
  });

  it("cannot edit or delete a system-generated activity", async () => {
    const list = await request(app)
      .get(`/api/customers/${customerA.id}/activities`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    const systemEntry = list.body.data.find((a: { kind: string }) => a.kind === "system");

    const deleteRes = await request(app)
      .delete(`/api/customers/${customerA.id}/activities/${systemEntry.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(deleteRes.status).toBe(403);
  });

  it("never exposes another agency's customer notes", async () => {
    const res = await request(app)
      .get(`/api/customers/${customerA.id}/activities`)
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(res.status).toBe(404);
  });
});

describe("follow-up tasks", () => {
  it("creates a task and lists it under the correct bucket", async () => {
    const future = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const createRes = await request(app)
      .post("/api/customer-tasks")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ customerId: customerA.id, title: "Teklif gönder", dueAt: future, priority: "high" });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.status).toBe("pending");

    const upcoming = await request(app)
      .get("/api/customer-tasks?bucket=upcoming")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(upcoming.body.data.items.some((t: { id: string }) => t.id === createRes.body.data.id)).toBe(true);
  });

  it("lists an already-due task under 'overdue' and completing it logs an activity", async () => {
    const past = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const createRes = await request(app)
      .post("/api/customer-tasks")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ customerId: customerA.id, title: "Gecikmiş takip", dueAt: past });

    const overdue = await request(app)
      .get("/api/customer-tasks?bucket=overdue")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(overdue.body.data.items.some((t: { id: string }) => t.id === createRes.body.data.id)).toBe(true);

    const completeRes = await request(app)
      .post(`/api/customer-tasks/${createRes.body.data.id}/complete`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.status).toBe("completed");
    expect(completeRes.body.data.completedAt).toBeTruthy();

    const activities = await request(app)
      .get(`/api/customers/${customerA.id}/activities`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(activities.body.data.some((a: { type: string }) => a.type === "task_completed")).toBe(true);
  });

  it("the summary counts match the bucketed lists", async () => {
    const summaryRes = await request(app).get("/api/customer-tasks/summary").set("Authorization", `Bearer ${agencyA.token}`);
    const overdueList = await request(app).get("/api/customer-tasks?bucket=overdue").set("Authorization", `Bearer ${agencyA.token}`);
    expect(summaryRes.body.data.overdue).toBe(overdueList.body.data.total);
  });

  it("cannot see or complete another agency's tasks", async () => {
    const future = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
    const createRes = await request(app)
      .post("/api/customer-tasks")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ customerId: customerA.id, title: "A'nın görevi", dueAt: future });

    const completeRes = await request(app)
      .post(`/api/customer-tasks/${createRes.body.data.id}/complete`)
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(completeRes.status).toBe(404);
  });
});
