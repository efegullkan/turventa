import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Package, Subscription, SuperAdmin, User } from "../models";

const TEST_RUN_ID = Date.now();

let superAdmin: { token: string };
let cheapPackage: Package;
let expensivePackage: Package;

const createdAgencyIds: string[] = [];
const createdPackageIds: string[] = [];
const createdAdminIds: string[] = [];

async function registerAgency(suffix: string, packageId?: string) {
  const email = `registration-plan-${suffix}-${TEST_RUN_ID}@turventa.local`;
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Registration Plan Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email,
      password: "testpass123",
      ...(packageId ? { packageId } : {}),
    });
  const id = res.body.data.agency.id as string;
  createdAgencyIds.push(id);
  return { status: res.status, id, token: res.body.data.token as string };
}

beforeAll(async () => {
  const passwordHash = await bcrypt.hash("adminpass123", 10);
  const admin = await SuperAdmin.create({
    name: `Registration Plan Admin ${TEST_RUN_ID}`,
    email: `registration-plan-admin-${TEST_RUN_ID}@turventa.local`,
    passwordHash,
  });
  createdAdminIds.push(admin.id);
  const loginRes = await request(app)
    .post("/api/admin/auth/login")
    .send({ email: admin.email, password: "adminpass123" });
  superAdmin = { token: loginRes.body.data.token };

  // Priced far outside any realistic seed/test data so sort order (and thus
  // "cheapest active package") is deterministic regardless of what else
  // exists in the shared test database.
  cheapPackage = await Package.create({
    name: `Registration Plan Cheap ${TEST_RUN_ID}`,
    monthlyPrice: 1,
    yearlyPrice: 10,
    maxTours: 3,
    maxUsers: 1,
    isActive: true,
  });
  expensivePackage = await Package.create({
    name: `Registration Plan Expensive ${TEST_RUN_ID}`,
    monthlyPrice: 999999,
    yearlyPrice: 9999990,
    maxTours: null,
    maxUsers: null,
    isActive: true,
  });
  createdPackageIds.push(cheapPackage.id, expensivePackage.id);
});

afterAll(async () => {
  for (const acentaId of createdAgencyIds) {
    await User.destroy({ where: { acentaId } });
    await Subscription.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await Package.destroy({ where: { id: createdPackageIds } });
  await SuperAdmin.destroy({ where: { id: createdAdminIds } });
  await sequelize.close();
});

async function fetchSubscription(agencyId: string) {
  const res = await request(app)
    .get(`/api/admin/agencies/${agencyId}`)
    .set("Authorization", `Bearer ${superAdmin.token}`);
  return res.body.data.subscription as {
    status: string;
    trialStartsAt: string | null;
    trialEndsAt: string | null;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    package: { id: string } | null;
  };
}

describe("plan selection at registration", () => {
  it("activates a chosen non-entry plan immediately instead of granting a trial", async () => {
    const agency = await registerAgency("chosen", expensivePackage.id);
    expect(agency.status).toBe(201);

    const subscription = await fetchSubscription(agency.id);
    expect(subscription.package?.id).toBe(expensivePackage.id);
    expect(subscription.status).toBe("active");
    expect(subscription.trialStartsAt).toBeNull();
    expect(subscription.trialEndsAt).toBeNull();
    expect(subscription.currentPeriodStart).not.toBeNull();
    expect(subscription.currentPeriodEnd).not.toBeNull();
  });

  it("falls back to the cheapest active package when no packageId is sent", async () => {
    const agency = await registerAgency("default");
    expect(agency.status).toBe(201);

    const subscription = await fetchSubscription(agency.id);
    expect(subscription.package?.id).toBe(cheapPackage.id);
    expect(subscription.status).toBe("trial");
  });

  it("falls back to the cheapest active package when an invalid packageId is sent", async () => {
    const agency = await registerAgency("invalid", "00000000-0000-0000-0000-000000000000");
    expect(agency.status).toBe(201);

    const subscription = await fetchSubscription(agency.id);
    expect(subscription.package?.id).toBe(cheapPackage.id);
    expect(subscription.status).toBe("trial");
  });

  it("starts a 14-day trial only for the cheapest (entry) package", async () => {
    const agency = await registerAgency("trial-length", cheapPackage.id);
    const subscription = await fetchSubscription(agency.id);

    expect(subscription.status).toBe("trial");
    const start = new Date(subscription.trialStartsAt!).getTime();
    const end = new Date(subscription.trialEndsAt!).getTime();
    const days = Math.round((end - start) / (24 * 60 * 60 * 1000));
    expect(days).toBe(14);
  });
});
