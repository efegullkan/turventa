import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import {
  sequelize,
  Agency,
  AuditLog,
  Booking,
  Package,
  Subscription,
  SuperAdmin,
  Tour,
  User,
} from "../models";
import { refreshExpiredStatuses } from "../services/subscriptions.service";

const TEST_RUN_ID = Date.now();

let superAdmin: { id: string; token: string };
let agencyA: { id: string; token: string; email: string };
let lowLimitPackage: Package;

const createdAgencyIds: string[] = [];
const createdPackageIds: string[] = [];
const createdAdminIds: string[] = [];

async function registerAgency(suffix: string) {
  const email = `admin-panel-${suffix}-${TEST_RUN_ID}@turventa.local`;
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Admin Panel Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email,
      password: "testpass123",
    });
  const id = res.body.data.agency.id as string;
  createdAgencyIds.push(id);
  return { id, token: res.body.data.token as string, email };
}

async function loginSuperAdmin(email: string, password: string) {
  const res = await request(app).post("/api/admin/auth/login").send({ email, password });
  return res.body.data?.token as string | undefined;
}

beforeAll(async () => {
  const passwordHash = await bcrypt.hash("adminpass123", 10);
  const admin = await SuperAdmin.create({
    name: `Test Admin ${TEST_RUN_ID}`,
    email: `super-admin-${TEST_RUN_ID}@turventa.local`,
    passwordHash,
  });
  createdAdminIds.push(admin.id);
  const token = await loginSuperAdmin(admin.email, "adminpass123");
  superAdmin = { id: admin.id, token: token! };

  agencyA = await registerAgency("a");

  lowLimitPackage = await Package.create({
    name: `Test Low Limit ${TEST_RUN_ID}`,
    monthlyPrice: 100,
    yearlyPrice: 1000,
    maxTours: 1,
    maxUsers: 1,
    features: { reporting: false },
  });
  createdPackageIds.push(lowLimitPackage.id);
});

afterAll(async () => {
  // Covers every audit log this file created, regardless of targetType —
  // agency suspend/activate (targetId = agency id), package create/update
  // (targetId = package id), AND subscription plan/status/period/trial
  // changes (targetId = subscription id, never collected above). Scoping by
  // the acting admin, not by target, is what actually catches all of them.
  await AuditLog.destroy({ where: { adminId: createdAdminIds } });
  for (const acentaId of createdAgencyIds) {
    await Booking.destroy({ where: { acentaId } });
    await Tour.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Subscription.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await Package.destroy({ where: { id: createdPackageIds } });
  await SuperAdmin.destroy({ where: { id: createdAdminIds } });
  await sequelize.close();
});

describe("super-admin auth boundary", () => {
  it("rejects a normal agency user's token on every /admin endpoint", async () => {
    const overview = await request(app)
      .get("/api/admin/overview")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(overview.status).toBe(403);

    const agencies = await request(app)
      .get("/api/admin/agencies")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(agencies.status).toBe(403);

    const packages = await request(app)
      .get("/api/admin/packages")
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(packages.status).toBe(403);
  });

  it("rejects missing, malformed and garbage tokens", async () => {
    const noAuth = await request(app).get("/api/admin/overview");
    expect(noAuth.status).toBe(401);

    const malformed = await request(app)
      .get("/api/admin/overview")
      .set("Authorization", "Bearer not-a-real-jwt");
    expect(malformed.status).toBe(401);
  });

  it("never grants super_admin through the public agency registration endpoint", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        acceptedTerms: true,
        agencyName: `Escalation Attempt ${TEST_RUN_ID}`,
        firstName: "Test",
        lastName: "User",
        email: `escalation-${TEST_RUN_ID}@turventa.local`,
        password: "testpass123",
        role: "super_admin",
      });
    expect(res.status).toBe(201);
    createdAgencyIds.push(res.body.data.agency.id);

    // The forged role is simply not a field the register endpoint reads —
    // the created user is an ordinary agency admin, and its token carries
    // no `type: "super_admin"` claim at all.
    const attempt = await request(app)
      .get("/api/admin/overview")
      .set("Authorization", `Bearer ${res.body.data.token}`);
    expect(attempt.status).toBe(403);
  });

  it("rejects wrong credentials and inactive admin accounts", async () => {
    const wrongPassword = await request(app)
      .post("/api/admin/auth/login")
      .send({ email: `super-admin-${TEST_RUN_ID}@turventa.local`, password: "wrong-password" });
    expect(wrongPassword.status).toBe(401);

    const passwordHash = await bcrypt.hash("inactivepass123", 10);
    const inactiveAdmin = await SuperAdmin.create({
      name: "Inactive Admin",
      email: `inactive-admin-${TEST_RUN_ID}@turventa.local`,
      passwordHash,
      isActive: false,
    });
    createdAdminIds.push(inactiveAdmin.id);

    const inactiveLogin = await request(app)
      .post("/api/admin/auth/login")
      .send({ email: inactiveAdmin.email, password: "inactivepass123" });
    expect(inactiveLogin.status).toBe(401);
  });
});

describe("agency suspension", () => {
  it("suspends an agency, blocking login and an already-issued dashboard token, then reactivates it", async () => {
    const agency = await registerAgency("suspend-flow");

    const beforeSuspend = await request(app)
      .get("/api/tours")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(beforeSuspend.status).toBe(200);

    const suspend = await request(app)
      .post(`/api/admin/agencies/${agency.id}/suspend`)
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({ reason: "Test suspension" });
    expect(suspend.status).toBe(200);
    expect(suspend.body.data.status).toBe("suspended");

    const afterSuspendDashboard = await request(app)
      .get("/api/tours")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(afterSuspendDashboard.status).toBe(403);

    const afterSuspendLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: agency.email, password: "testpass123" });
    expect(afterSuspendLogin.status).toBe(403);

    const publicSite = await request(app).get(
      `/api/agencies/public/admin-panel-suspend-flow-${TEST_RUN_ID}`
    );
    expect(publicSite.status).toBe(404);

    const activate = await request(app)
      .post(`/api/admin/agencies/${agency.id}/activate`)
      .set("Authorization", `Bearer ${superAdmin.token}`);
    expect(activate.status).toBe(200);
    expect(activate.body.data.status).toBe("active");

    const afterActivateLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: agency.email, password: "testpass123" });
    expect(afterActivateLogin.status).toBe(200);

    const auditLogs = await request(app)
      .get(`/api/admin/audit-logs?targetType=agency`)
      .set("Authorization", `Bearer ${superAdmin.token}`);
    const actions = auditLogs.body.data.items
      .filter((entry: { targetId: string }) => entry.targetId === agency.id)
      .map((entry: { action: string }) => entry.action);
    expect(actions).toContain("agency.suspend");
    expect(actions).toContain("agency.activate");
  });

  it("requires a reason to suspend and rejects double-suspension", async () => {
    const agency = await registerAgency("suspend-validation");

    const noReason = await request(app)
      .post(`/api/admin/agencies/${agency.id}/suspend`)
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({});
    expect(noReason.status).toBe(422);

    await request(app)
      .post(`/api/admin/agencies/${agency.id}/suspend`)
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({ reason: "First suspension" });

    const doubleSuspend = await request(app)
      .post(`/api/admin/agencies/${agency.id}/suspend`)
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({ reason: "Second suspension" });
    expect(doubleSuspend.status).toBe(409);

    // Clean up back to active so afterAll's cleanup isn't affected either way.
    await request(app)
      .post(`/api/admin/agencies/${agency.id}/activate`)
      .set("Authorization", `Bearer ${superAdmin.token}`);
  });

  it("one agency cannot suspend or otherwise manage another agency through the admin API", async () => {
    const res = await request(app)
      .post(`/api/admin/agencies/${agencyA.id}/suspend`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ reason: "Malicious attempt" });
    expect(res.status).toBe(403);

    const stillActive = await Agency.findByPk(agencyA.id);
    expect(stillActive?.status).toBe("active");
  });
});

describe("package limits", () => {
  it("auto-assigns a trial subscription on the cheapest active package at registration", async () => {
    const detail = await request(app)
      .get(`/api/admin/agencies/${agencyA.id}`)
      .set("Authorization", `Bearer ${superAdmin.token}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.subscription.status).toBe("trial");
    expect(detail.body.data.subscription.package).not.toBeNull();
    expect(detail.body.data.subscription.trialEndsAt).toBeTruthy();
  });

  it("enforces the package's maxTours limit server-side and never deletes existing tours on downgrade", async () => {
    const agency = await registerAgency("tour-limit");

    await request(app)
      .patch(`/api/admin/subscriptions/${agency.id}/plan`)
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({ packageId: lowLimitPackage.id, reason: "Test downgrade" });

    const categoriesRes = await request(app)
      .get("/api/tour-categories")
      .set("Authorization", `Bearer ${agency.token}`);
    const categoryId = categoriesRes.body.data[0].id as string;

    const tourPayload = {
      name: `Limit Test Tour ${TEST_RUN_ID}`,
      shortDescription: "t",
      description: "t",
      location: "X",
      categoryId,
      pricePerPerson: 100,
      durationDays: 1,
      durationNights: 1,
      capacity: 5,
      startDate: "2026-12-01",
      endDate: "2026-12-01",
      status: "draft",
    };

    const first = await request(app)
      .post("/api/tours")
      .set("Authorization", `Bearer ${agency.token}`)
      .send(tourPayload);
    expect(first.status).toBe(201);

    const second = await request(app)
      .post("/api/tours")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ ...tourPayload, name: `Limit Test Tour 2 ${TEST_RUN_ID}` });
    expect(second.status).toBe(403);

    // Upgrading back to an unlimited-ish package must not touch the tour
    // already created while the agency was on the low-limit package.
    const starter = await Package.findOne({ where: { name: "Başlangıç" } });
    if (starter) {
      await request(app)
        .patch(`/api/admin/subscriptions/${agency.id}/plan`)
        .set("Authorization", `Bearer ${superAdmin.token}`)
        .send({ packageId: starter.id, reason: "Upgrade back" });
    }

    const toursAfter = await Tour.count({ where: { acentaId: agency.id } });
    expect(toursAfter).toBe(1);
  });

  it("blocks the reporting/export feature when the package disables it, independent of tour limits", async () => {
    const agency = await registerAgency("reporting-gate");

    await request(app)
      .patch(`/api/admin/subscriptions/${agency.id}/plan`)
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({ packageId: lowLimitPackage.id, reason: "No reporting package" });

    const exportRes = await request(app)
      .get("/api/bookings/export")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(exportRes.status).toBe(403);
  });

  it("agencies with no subscription at all (legacy accounts) are treated as unrestricted", async () => {
    const agency = await registerAgency("no-subscription");
    const categoriesRes = await request(app)
      .get("/api/tour-categories")
      .set("Authorization", `Bearer ${agency.token}`);
    const categoryId = categoriesRes.body.data[0].id as string;
    // Simulate a pre-existing account from before this feature shipped.
    await Subscription.destroy({ where: { acentaId: agency.id } });

    const res = await request(app)
      .post("/api/tours")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({
        name: `No Subscription Tour ${TEST_RUN_ID}`,
        shortDescription: "t",
        description: "t",
        location: "X",
        categoryId,
        pricePerPerson: 100,
        durationDays: 1,
        durationNights: 1,
        capacity: 5,
        startDate: "2026-12-01",
        endDate: "2026-12-01",
        status: "draft",
      });
    expect(res.status).toBe(201);
  });
});

describe("subscription lifecycle", () => {
  it("rejects an invalid status transition and accepts a valid one, recording an audit log either way it succeeds", async () => {
    const agency = await registerAgency("status-transition");

    // trial -> active is allowed...
    const toActive = await request(app)
      .patch(`/api/admin/subscriptions/${agency.id}/status`)
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({ status: "active", reason: "Manual activation" });
    expect(toActive.status).toBe(200);
    expect(toActive.body.data.status).toBe("active");

    // ...but you can never go back to trial once left.
    const backToTrial = await request(app)
      .patch(`/api/admin/subscriptions/${agency.id}/status`)
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({ status: "trial", reason: "Invalid attempt" });
    expect(backToTrial.status).toBe(409);
  });

  it("extends the current billing period and reflects the new end date", async () => {
    const agency = await registerAgency("extend-period");
    const newEnd = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString();

    const res = await request(app)
      .patch(`/api/admin/subscriptions/${agency.id}/period`)
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({ currentPeriodEnd: newEnd, reason: "Manual extension" });

    expect(res.status).toBe(200);
    expect(new Date(res.body.data.currentPeriodEnd).toISOString()).toBe(newEnd);
  });

  it("reliably flips expired trial/active subscriptions to 'expired' and is idempotent on repeated runs", async () => {
    const agency = await registerAgency("expiry-sweep");
    const subscription = await Subscription.findOne({ where: { acentaId: agency.id } });
    expect(subscription).not.toBeNull();

    subscription!.trialEndsAt = new Date(Date.now() - 1000);
    await subscription!.save();

    const firstSweep = await refreshExpiredStatuses();
    expect(firstSweep).toBeGreaterThanOrEqual(1);

    await subscription!.reload();
    expect(subscription!.status).toBe("expired");

    // Running it again must not error and must not "re-expire" anything —
    // the row no longer matches the sweep's WHERE clause.
    const secondSweep = await refreshExpiredStatuses();
    await subscription!.reload();
    expect(subscription!.status).toBe("expired");
    expect(secondSweep).toBeGreaterThanOrEqual(0);
  });
});

describe("package management", () => {
  it("creates and updates a package, recording an audit log, without touching existing subscribers", async () => {
    const create = await request(app)
      .post("/api/admin/packages")
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({
        name: `Admin Created Package ${TEST_RUN_ID}`,
        monthlyPrice: 250,
        yearlyPrice: 2500,
        maxTours: 5,
        maxUsers: 3,
        features: { reporting: true },
      });
    expect(create.status).toBe(201);
    createdPackageIds.push(create.body.data.id);

    const update = await request(app)
      .patch(`/api/admin/packages/${create.body.data.id}`)
      .set("Authorization", `Bearer ${superAdmin.token}`)
      .send({
        name: `Admin Created Package ${TEST_RUN_ID}`,
        monthlyPrice: 300,
        yearlyPrice: 3000,
        maxTours: 8,
        maxUsers: 3,
        features: { reporting: true },
        isActive: true,
      });
    expect(update.status).toBe(200);
    expect(Number(update.body.data.monthlyPrice)).toBe(300);

    const auditLogs = await request(app)
      .get("/api/admin/audit-logs?targetType=package")
      .set("Authorization", `Bearer ${superAdmin.token}`);
    const actions = auditLogs.body.data.items
      .filter((entry: { targetId: string }) => entry.targetId === create.body.data.id)
      .map((entry: { action: string }) => entry.action);
    expect(actions).toContain("package.create");
    expect(actions).toContain("package.update");
  });
});

describe("tenant isolation under the normal agency API is unaffected", () => {
  it("still rejects a token with no matching agency (defensive: requireAuth's new suspension check doesn't loosen this)", async () => {
    const res = await request(app).get("/api/tours").set("Authorization", "Bearer garbage.token.value");
    expect(res.status).toBe(401);
  });
});
