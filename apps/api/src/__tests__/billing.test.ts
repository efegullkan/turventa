import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { QueryTypes } from "sequelize";
import { app } from "../app";
import { sequelize, Agency, Package, Subscription, User } from "../models";

const TEST_RUN_ID = Date.now();

const createdAgencyIds: string[] = [];
const createdPackageIds: string[] = [];

let smallPackage: Package; // 1 tour, 1 user
let bigPackage: Package; // unlimited

interface Owner {
  token: string;
  agencyId: string;
  email: string;
  name: string;
}

async function registerOwner(suffix: string, packageId?: string): Promise<Owner> {
  const email = `billing-${suffix}-${TEST_RUN_ID}@turventa.local`;
  const name = `Billing Test ${suffix} ${TEST_RUN_ID}`;
  const res = await request(app)
    .post("/api/auth/register")
    .send({ acceptedTerms: true, agencyName: name, firstName: "Ana", lastName: "Yönetici", email, password: "ownerpass123", packageId });
  expect(res.status).toBe(201);
  const agencyId = res.body.data.agency.id as string;
  createdAgencyIds.push(agencyId);
  return { token: res.body.data.token as string, agencyId, email, name };
}

function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

async function overview(token: string) {
  const res = await request(app).get("/api/billing").set(auth(token));
  expect(res.status).toBe(200);
  return res.body.data;
}

beforeAll(async () => {
  // Priced far above anything real so these never become the "cheapest" plan
  // other suites' trial-signup logic looks for.
  smallPackage = await Package.create({
    name: `Billing Small ${TEST_RUN_ID}`,
    monthlyPrice: 777701,
    yearlyPrice: 7777010,
    maxTours: 1,
    maxUsers: 1,
    isActive: true,
  });
  bigPackage = await Package.create({
    name: `Billing Big ${TEST_RUN_ID}`,
    monthlyPrice: 777702,
    yearlyPrice: 7777020,
    maxTours: null,
    maxUsers: null,
    isActive: true,
  });
  createdPackageIds.push(smallPackage.id, bigPackage.id);
});

afterAll(async () => {
  for (const acentaId of createdAgencyIds) {
    await User.destroy({ where: { acentaId } });
    await Subscription.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await Package.destroy({ where: { id: createdPackageIds } });
  await sequelize.close();
});

describe("billing overview", () => {
  it("reports plan, days left, usage and the next tier up", async () => {
    const owner = await registerOwner("overview", smallPackage.id);
    const data = await overview(owner.token);

    expect(data.currentPackage.id).toBe(smallPackage.id);
    expect(data.subscription.status).toBe("active");
    expect(data.subscription.daysRemaining).toBeGreaterThanOrEqual(29);
    expect(data.subscription.daysRemaining).toBeLessThanOrEqual(31);
    expect(data.usage).toEqual({ tourCount: 0, userCount: 1, campaignCount: 0, blogPostCount: 0, storageBytes: 0 });
    expect(data.nextPackage.id).toBe(bigPackage.id);
    expect(data.isTopPlan).toBe(false);

    const relations = Object.fromEntries(data.plans.map((p: { package: { id: string }; relation: string }) => [p.package.id, p.relation]));
    expect(relations[smallPackage.id]).toBe("current");
    expect(relations[bigPackage.id]).toBe("upgrade");
  });

  it("counts down a trial and flags the highest plan", async () => {
    const trialOwner = await registerOwner("trial"); // cheapest plan → trial
    const trial = await overview(trialOwner.token);
    expect(trial.subscription.status).toBe("trial");
    expect(trial.subscription.daysRemaining).toBeGreaterThanOrEqual(13);
    expect(trial.subscription.daysRemaining).toBeLessThanOrEqual(14);

    const topOwner = await registerOwner("top", bigPackage.id);
    const top = await overview(topOwner.token);
    expect(top.nextPackage === null || top.nextPackage.monthlyPrice > 777702).toBe(true);
  });

  it("is reserved for the main manager", async () => {
    const owner = await registerOwner("guard", bigPackage.id);
    const member = await request(app)
      .post("/api/team")
      .set(auth(owner.token))
      .send({ firstName: "E", lastName: "K", email: `billing-staff-${TEST_RUN_ID}@turventa.local`, password: "memberpass123", permissions: ["tours.view"] });
    expect(member.status).toBe(201);
    const login = await request(app).post("/api/auth/login").send({ email: `billing-staff-${TEST_RUN_ID}@turventa.local`, password: "memberpass123" });

    expect((await request(app).get("/api/billing").set(auth(login.body.data.token))).status).toBe(403);
    expect((await request(app).post("/api/billing/change-plan").set(auth(login.body.data.token)).send({ packageId: smallPackage.id })).status).toBe(403);
    expect((await request(app).get("/api/billing")).status).toBe(401);
  });
});

describe("changing plan", () => {
  it("upgrades an active plan in place and keeps the paid period", async () => {
    const owner = await registerOwner("upgrade", smallPackage.id);
    const before = await overview(owner.token);

    const res = await request(app).post("/api/billing/change-plan").set(auth(owner.token)).send({ packageId: bigPackage.id });
    expect(res.status).toBe(200);
    expect(res.body.data.currentPackage.id).toBe(bigPackage.id);
    expect(res.body.data.subscription.currentPeriodEnd).toBe(before.subscription.currentPeriodEnd);

    const same = await request(app).post("/api/billing/change-plan").set(auth(owner.token)).send({ packageId: bigPackage.id });
    expect(same.status).toBe(409);
  });

  it("starts the paid period when a trial moves to a bigger plan", async () => {
    const owner = await registerOwner("trial-up");
    const res = await request(app).post("/api/billing/change-plan").set(auth(owner.token)).send({ packageId: bigPackage.id });
    expect(res.status).toBe(200);
    expect(res.body.data.subscription.status).toBe("active");
    expect(res.body.data.subscription.currentPeriodEnd).not.toBeNull();
  });

  it("refuses a downgrade the current usage doesn't fit, then allows it once it does", async () => {
    const owner = await registerOwner("downgrade", bigPackage.id);
    const added = await request(app)
      .post("/api/team")
      .set(auth(owner.token))
      .send({ firstName: "E", lastName: "D", email: `billing-dg-${TEST_RUN_ID}@turventa.local`, password: "memberpass123", permissions: ["tours.view"] });
    expect(added.status).toBe(201);

    const blocked = await request(app).post("/api/billing/change-plan").set(auth(owner.token)).send({ packageId: smallPackage.id });
    expect(blocked.status).toBe(409);
    expect(blocked.body.message).toContain("kullanıcı");

    const data = await overview(owner.token);
    const small = data.plans.find((p: { package: { id: string } }) => p.package.id === smallPackage.id);
    expect(small.relation).toBe("downgrade");
    expect(small.blockedReason).toContain("kullanıcı");

    const off = await request(app).patch(`/api/team/${added.body.data.id}`).set(auth(owner.token)).send({ isActive: false });
    expect(off.status).toBe(200);

    const ok = await request(app).post("/api/billing/change-plan").set(auth(owner.token)).send({ packageId: smallPackage.id });
    expect(ok.status).toBe(200);
    expect(ok.body.data.currentPackage.id).toBe(smallPackage.id);
  });

  it("won't revive a lapsed subscription or accept an unknown plan", async () => {
    const owner = await registerOwner("expired", smallPackage.id);
    const unknown = await request(app).post("/api/billing/change-plan").set(auth(owner.token)).send({ packageId: "00000000-0000-4000-8000-000000000000" });
    expect(unknown.status).toBe(404);

    await Subscription.update({ status: "expired" }, { where: { acentaId: owner.agencyId } });
    const res = await request(app).post("/api/billing/change-plan").set(auth(owner.token)).send({ packageId: bigPackage.id });
    expect(res.status).toBe(409);
  });
});

describe("deleting the account", () => {
  it("demands the password and the exact agency name", async () => {
    const owner = await registerOwner("del-guard", bigPackage.id);

    const wrongName = await request(app).delete("/api/billing/account").set(auth(owner.token)).send({ password: "ownerpass123", confirmName: "Başka" });
    expect(wrongName.status).toBe(422);
    const wrongPassword = await request(app).delete("/api/billing/account").set(auth(owner.token)).send({ password: "nope-nope", confirmName: owner.name });
    expect(wrongPassword.status).toBe(403);
    const missing = await request(app).delete("/api/billing/account").set(auth(owner.token)).send({});
    expect(missing.status).toBe(422);

    expect(await Agency.findByPk(owner.agencyId)).not.toBeNull();
  });

  it("removes the agency and everything it owned", async () => {
    const owner = await registerOwner("del-all", bigPackage.id);
    const h = auth(owner.token);

    const categoryId = (await request(app).get("/api/tour-categories").set(h)).body.data[0].id;
    const tour = await request(app).post("/api/tours").set(h).send({
      name: `Billing Tour ${TEST_RUN_ID}`, shortDescription: "t", description: "t", location: "X", categoryId,
      pricePerPerson: 1000, durationDays: 2, durationNights: 1, capacity: 20,
      startDate: "2026-12-01", endDate: "2026-12-03", status: "published",
    });
    expect(tour.status).toBe(201);
    const departure = await request(app).post(`/api/tours/${tour.body.data.id}/departures`).set(h).send({
      startDate: "2026-12-01", endDate: "2026-12-03", capacity: 20, adultPrice: 1000, childPrice: 500, status: "active",
    });
    expect(departure.status).toBe(201);
    const customer = await request(app).post("/api/customers").set(h).send({ firstName: "Mü", lastName: "Şteri", email: `billing-cust-${TEST_RUN_ID}@turventa.local` });
    expect(customer.status).toBe(201);
    const booking = await request(app).post("/api/bookings").set(h).send({
      tourId: tour.body.data.id, departureId: departure.body.data.id, customerId: customer.body.data.id, adultCount: 1, childCount: 0, status: "pending",
    });
    expect(booking.status).toBe(201);
    const cat = await request(app).post("/api/blog/categories").set(h).send({ name: "Silinecek" });
    const tag = await request(app).post("/api/blog/tags").set(h).send({ name: "silinecek-etiket" });
    const post = await request(app).post("/api/blog/posts").set(h).send({ title: "Silinecek Yazı", body: "x", categoryId: cat.body.data.id, tagIds: [tag.body.data.id] });
    expect(post.status).toBe(201);

    const res = await request(app).delete("/api/billing/account").set(h).send({ password: "ownerpass123", confirmName: owner.name.toUpperCase() });
    expect(res.status).toBe(200);

    expect(await Agency.findByPk(owner.agencyId)).toBeNull();
    for (const table of ["users", "tours", "customers", "bookings", "blog_posts", "blog_tags", "blog_categories", "subscriptions", "tour_categories", "website_settings"]) {
      const [row] = await sequelize.query<{ n: string }>(`SELECT count(*) AS n FROM ${table} WHERE acenta_id = :id`, {
        replacements: { id: owner.agencyId },
        type: QueryTypes.SELECT,
      });
      expect(Number(row.n), table).toBe(0);
    }

    const login = await request(app).post("/api/auth/login").send({ email: owner.email, password: "ownerpass123" });
    expect(login.status).toBeGreaterThanOrEqual(400);
    expect((await request(app).get("/api/auth/me").set(h)).status).toBe(401);
  });
});
