import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, AuditLog, Package, PlanOffer, Subscription, SuperAdmin, User } from "../models";
import { applyDiscount } from "../utils/offer-pricing";

const TEST_RUN_ID = Date.now();
const OFFER_NAME = `Test teklif ${TEST_RUN_ID}`;

const createdAgencyIds: string[] = [];
const createdPackageIds: string[] = [];
let adminId: string;
let adminToken: string;
let planA: Package; // cheaper
let planB: Package;

function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

async function register(suffix: string, extra: Record<string, unknown> = {}) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Offer Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Ana",
      lastName: "Yonetici",
      email: `offer-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "ownerpass123",
      packageId: planA.id,
      ...extra,
    });
  if (res.status === 201) createdAgencyIds.push(res.body.data.agency.id);
  return res;
}

async function createOffer(body: Record<string, unknown>) {
  return request(app)
    .post("/api/admin/offers")
    .set(auth(adminToken))
    .send({ name: OFFER_NAME, ...body });
}

function currentPlan(billing: { plans: { relation: string }[] }) {
  return billing.plans.find((p) => p.relation === "current") as unknown as { price: number; listPrice: number };
}

beforeAll(async () => {
  // Priced far above anything real so these never become the "cheapest" plan.
  planA = await Package.create({ name: `Offer A ${TEST_RUN_ID}`, monthlyPrice: 888801, yearlyPrice: 8888010, maxTours: null, maxUsers: null, isActive: true });
  planB = await Package.create({ name: `Offer B ${TEST_RUN_ID}`, monthlyPrice: 888802, yearlyPrice: 8888020, maxTours: null, maxUsers: null, isActive: true });
  createdPackageIds.push(planA.id, planB.id);
  const admin = await SuperAdmin.create({
    name: `Offer Admin ${TEST_RUN_ID}`,
    email: `offer-admin-${TEST_RUN_ID}@turventa.local`,
    passwordHash: await bcrypt.hash("adminpass123", 10),
  });
  adminId = admin.id;
  const login = await request(app).post("/api/admin/auth/login").send({ email: admin.email, password: "adminpass123" });
  adminToken = login.body.data.token;
});

afterAll(async () => {
  for (const acentaId of createdAgencyIds) {
    await User.destroy({ where: { acentaId } });
    await Subscription.destroy({ where: { acentaId } });
    await PlanOffer.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await PlanOffer.destroy({ where: { name: OFFER_NAME } });
  await AuditLog.destroy({ where: { adminId } });
  await SuperAdmin.destroy({ where: { id: adminId } });
  await Package.destroy({ where: { id: createdPackageIds } });
  await sequelize.close();
});

describe("discount math", () => {
  it("applies percent and fixed prices, rounded and never negative", () => {
    expect(applyDiscount(1499, "percent", 20)).toBe(1199);
    expect(applyDiscount(1499, "percent", 100)).toBe(0);
    expect(applyDiscount(1499, "fixed_price", 999)).toBe(999);
    expect(applyDiscount(1499, "fixed_price", 0)).toBe(0);
  });
});

describe("offer codes", () => {
  it("lets an admin create a code, rejects bad input and duplicates", async () => {
    const code = `YAZ${TEST_RUN_ID}`;
    const created = await createOffer({ code: code.toLowerCase(), discountType: "percent", discountValue: 25, durationMonths: 3, maxRedemptions: 2 });
    expect(created.status).toBe(201);
    expect(created.body.data.code).toBe(code);

    expect((await createOffer({ code, discountType: "percent", discountValue: 10 })).status).toBe(409);
    expect((await createOffer({ code: "AB", discountType: "percent", discountValue: 10 })).status).toBe(422);
    expect((await createOffer({ code: `X${TEST_RUN_ID}`, discountType: "percent", discountValue: 150 })).status).toBe(422);
    expect((await createOffer({ code: `Y${TEST_RUN_ID}`, discountType: "bogus", discountValue: 10 })).status).toBe(422);

    const anonymous = await request(app).post("/api/admin/offers").send({ code: `Z${TEST_RUN_ID}`, name: OFFER_NAME, discountType: "percent", discountValue: 10 });
    expect(anonymous.status).toBe(401);
  });

  it("previews a code publicly with per-plan prices, case and spacing insensitive", async () => {
    const code = `PRE${TEST_RUN_ID}`;
    await createOffer({ code, packageId: planA.id, discountType: "fixed_price", discountValue: 500 });
    const res = await request(app).get("/api/public/offers/preview").query({ code: ` ${code.toLowerCase()} ` });
    expect(res.status).toBe(200);
    expect(res.body.data.prices).toEqual([{ packageId: planA.id, packageName: planA.name, listPrice: 888801, price: 500 }]);
    expect((await request(app).get("/api/public/offers/preview").query({ code: "YOKBOYLEBIRKOD" })).status).toBe(404);
  });

  it("applies a code at signup, counts the redemption and shows the price on the plan page", async () => {
    const code = `KAYIT${TEST_RUN_ID}`;
    const created = await createOffer({ code, discountType: "percent", discountValue: 50, durationMonths: 2, maxRedemptions: 1 });
    const res = await register("signup", { offerCode: code });
    expect(res.status).toBe(201);

    const billing = await request(app).get("/api/billing").set(auth(res.body.data.token));
    const current = currentPlan(billing.body.data);
    expect(current.listPrice).toBe(888801);
    expect(current.price).toBe(444401); // 50% of 888801, rounded
    expect(billing.body.data.subscription.offer).toMatchObject({ name: OFFER_NAME, discountType: "percent", discountValue: 50 });
    expect(billing.body.data.subscription.offer.endsAt).not.toBeNull();

    expect((await PlanOffer.findByPk(created.body.data.id))!.redeemedCount).toBe(1);

    // Limit of 1: the next signup is refused before any account is made.
    const second = await register("signup2", { offerCode: code });
    expect(second.status).toBe(409);
    expect(await User.findOne({ where: { email: `offer-signup2-${TEST_RUN_ID}@turventa.local` } })).toBeNull();
  });

  it("refuses an unknown code at signup, and a plan-bound code on the wrong plan", async () => {
    expect((await register("badcode", { offerCode: "NOPE-NOPE" })).status).toBe(404);

    const code = `BAG${TEST_RUN_ID}`;
    await createOffer({ code, packageId: planB.id, discountType: "percent", discountValue: 10 });
    const wrongPlan = await register("wrongplan", { offerCode: code, packageId: planA.id });
    expect(wrongPlan.status).toBe(409);
    expect((await register("rightplan", { offerCode: code, packageId: planB.id })).status).toBe(201);
  });

  it("lets an existing agency apply a code on the plan page, once", async () => {
    const signup = await register("renew");
    const token = signup.body.data.token as string;
    const code = `YENI${TEST_RUN_ID}`;
    await createOffer({ code, discountType: "fixed_price", discountValue: 700 });

    const applied = await request(app).post("/api/billing/apply-offer").set(auth(token)).send({ code });
    expect(applied.status).toBe(200);
    expect(currentPlan(applied.body.data).price).toBe(700);
    // The other plan is discounted too (the code is for any plan).
    expect(applied.body.data.plans.find((p: { relation: string }) => p.relation === "upgrade").price).toBe(700);

    expect((await request(app).post("/api/billing/apply-offer").set(auth(token)).send({ code })).status).toBe(409);
    expect((await request(app).post("/api/billing/apply-offer").set(auth(token)).send({ code: "yok-yok" })).status).toBe(404);
  });

  it("stops honouring a code once it is switched off or expired", async () => {
    const code = `OFF${TEST_RUN_ID}`;
    const created = await createOffer({ code, discountType: "percent", discountValue: 10 });
    const off = await request(app).patch(`/api/admin/offers/${created.body.data.id}`).set(auth(adminToken)).send({ isActive: false });
    expect(off.status).toBe(200);
    expect((await register("off", { offerCode: code })).status).toBe(409);

    const code2 = `EXP${TEST_RUN_ID}`;
    await createOffer({ code: code2, discountType: "percent", discountValue: 10, expiresAt: new Date(Date.now() - 1000).toISOString() });
    expect((await register("expired", { offerCode: code2 })).status).toBe(409);
  });
});

describe("a private price for one agency", () => {
  it("lets an admin give and take back a special price", async () => {
    const signup = await register("private");
    const agencyId = signup.body.data.agency.id as string;
    const token = signup.body.data.token as string;

    const set = await request(app)
      .post(`/api/admin/agencies/${agencyId}/offer`)
      .set(auth(adminToken))
      .send({ name: "Anadolu Turizm ozel fiyati", discountType: "fixed_price", discountValue: 600 });
    expect(set.status).toBe(200);

    const billing = await request(app).get("/api/billing").set(auth(token));
    expect(billing.body.data.subscription.offer).toMatchObject({ name: "Anadolu Turizm ozel fiyati", discountValue: 600, endsAt: null });
    expect(currentPlan(billing.body.data).price).toBe(600);

    const subs = await request(app).get("/api/admin/subscriptions").set(auth(adminToken)).query({ pageSize: 100 });
    const row = subs.body.data.items.find((s: { acentaId: string }) => s.acentaId === agencyId);
    expect(row?.effectiveMonthlyPrice).toBe(600);

    const cleared = await request(app).delete(`/api/admin/agencies/${agencyId}/offer`).set(auth(adminToken));
    expect(cleared.status).toBe(200);
    const after = await request(app).get("/api/billing").set(auth(token));
    expect(after.body.data.subscription.offer).toBeNull();
    expect(currentPlan(after.body.data).price).toBe(888801);

    expect((await request(app).delete(`/api/admin/agencies/${agencyId}/offer`).set(auth(adminToken))).status).toBe(409);
  });

  it("is not reachable by an agency owner", async () => {
    const signup = await register("noaccess");
    const res = await request(app)
      .post(`/api/admin/agencies/${signup.body.data.agency.id}/offer`)
      .set(auth(signup.body.data.token))
      .send({ discountType: "percent", discountValue: 90 });
    expect(res.status).toBe(403);
  });
});
