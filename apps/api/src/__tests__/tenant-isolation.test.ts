import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Booking, Customer, Tour, User } from "../models";

const TEST_RUN_ID = Date.now();

let agencyA: { id: string; token: string };
let agencyB: { id: string; token: string };
let tourB: { id: string };
let categoryIdA: string;
let categoryIdB: string;

async function registerAgency(suffix: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Tenant Isolation Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email: `tenant-isolation-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "testpass123",
    });
  return { id: res.body.data.agency.id as string, token: res.body.data.token as string };
}

beforeAll(async () => {
  agencyA = await registerAgency("a");
  agencyB = await registerAgency("b");

  categoryIdA = (
    await request(app).get("/api/tour-categories").set("Authorization", `Bearer ${agencyA.token}`)
  ).body.data[0].id;
  categoryIdB = (
    await request(app).get("/api/tour-categories").set("Authorization", `Bearer ${agencyB.token}`)
  ).body.data[0].id;

  const tourRes = await request(app)
    .post("/api/tours")
    .set("Authorization", `Bearer ${agencyB.token}`)
    .send({
      name: `Agency B Private Tour ${TEST_RUN_ID}`,
      shortDescription: "t",
      description: "t",
      location: "X",
      categoryId: categoryIdB,
      pricePerPerson: 500,
      durationDays: 1,
      durationNights: 1,
      capacity: 5,
      startDate: "2026-12-01",
      endDate: "2026-12-01",
      status: "draft",
    });
  tourB = { id: tourRes.body.data.id };

  await request(app)
    .post("/api/customers")
    .set("Authorization", `Bearer ${agencyB.token}`)
    .send({ firstName: "Gizli", lastName: "Musteri", email: `secret-${TEST_RUN_ID}@turventa.local` });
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

describe("tenant isolation across agencies", () => {
  it("cannot GET another agency's tour by id", async () => {
    const res = await request(app)
      .get(`/api/tours/${tourB.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(404);
  });

  it("cannot PATCH (take over) another agency's tour by id", async () => {
    const res = await request(app)
      .patch(`/api/tours/${tourB.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({
        name: "HACKED",
        shortDescription: "t",
        description: "t",
        location: "X",
        categoryId: categoryIdA,
        pricePerPerson: 1,
        durationDays: 1,
        durationNights: 1,
        capacity: 1,
        startDate: "2026-12-01",
        endDate: "2026-12-01",
        status: "published",
      });
    expect(res.status).toBe(404);

    const stillOwned = await Tour.findOne({ where: { id: tourB.id } });
    expect(stillOwned?.name).not.toBe("HACKED");
    expect(stillOwned?.acentaId).toBe(agencyB.id);
  });

  it("cannot DELETE another agency's tour by id", async () => {
    const res = await request(app)
      .delete(`/api/tours/${tourB.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(404);

    const stillExists = await Tour.findOne({ where: { id: tourB.id } });
    expect(stillExists).not.toBeNull();
  });

  it("does not leak another agency's customers in the list endpoint", async () => {
    const res = await request(app)
      .get("/api/customers?pageSize=500")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(res.status).toBe(200);
    expect(
      res.body.data.items.some((item: { customer: { email: string } }) => item.customer.email.startsWith("secret-"))
    ).toBe(false);
  });

  it("ignores a forged acentaId in a tour-creation body", async () => {
    const res = await request(app)
      .post("/api/tours")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({
        name: `Forged Agency Tour ${TEST_RUN_ID}`,
        shortDescription: "t",
        description: "t",
        location: "X",
        categoryId: categoryIdA,
        pricePerPerson: 1,
        durationDays: 1,
        durationNights: 1,
        capacity: 1,
        startDate: "2026-12-01",
        endDate: "2026-12-01",
        status: "draft",
        acentaId: agencyB.id,
      });
    expect(res.status).toBe(201);
    expect(res.body.data.acentaId).toBe(agencyA.id);
  });

  it("rejects requests with no token and with a malformed token", async () => {
    const noAuth = await request(app).get("/api/tours");
    expect(noAuth.status).toBe(401);

    const badAuth = await request(app).get("/api/tours").set("Authorization", "Bearer garbage.token.value");
    expect(badAuth.status).toBe(401);
  });
});
