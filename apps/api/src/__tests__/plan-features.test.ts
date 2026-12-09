import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, AuditLog, Package, Subscription, SuperAdmin, User } from "../models";
import { purgeAgencyData } from "../services/billing.service";

const TEST_RUN_ID = Date.now();

const agencyIds: string[] = [];
const packageIds: string[] = [];
const adminIds: string[] = [];

let admin: { token: string };
let tightPackage: Package; // 1 campaign, 1 blog post, locked designs + advanced reports
let openPackage: Package; // everything included

function bearer(token: string) {
  return { Authorization: `Bearer ${token}` };
}

async function registerOwner(suffix: string, packageId?: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Plan Feature ${suffix} ${TEST_RUN_ID}`,
      firstName: "Ana",
      lastName: "Yönetici",
      email: `plan-feature-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "ownerpass123",
      packageId,
    });
  expect(res.status).toBe(201);
  const id = res.body.data.agency.id as string;
  agencyIds.push(id);
  return { id, slug: res.body.data.agency.slug as string, token: res.body.data.token as string, name: `Plan Feature ${suffix} ${TEST_RUN_ID}` };
}

function campaignBody() {
  const now = Date.now();
  return {
    name: `Kampanya ${Math.random().toString(36).slice(2, 8)}`,
    discountType: "percentage",
    discountValue: 10,
    startAt: new Date(now - 86_400_000).toISOString(),
    endAt: new Date(now + 30 * 86_400_000).toISOString(),
    appliesToAllTours: true,
    requiresCode: false,
  };
}

beforeAll(async () => {
  tightPackage = await Package.create({
    name: `Feature Tight ${TEST_RUN_ID}`,
    monthlyPrice: 666601,
    yearlyPrice: 6666010,
    maxTours: null,
    maxUsers: null,
    maxCampaigns: 1,
    maxBlogPosts: 1,
    features: { reporting: true, premiumDesigns: false, advancedReports: false },
    isActive: true,
  });
  openPackage = await Package.create({
    name: `Feature Open ${TEST_RUN_ID}`,
    monthlyPrice: 666602,
    yearlyPrice: 6666020,
    features: { reporting: true, premiumDesigns: true, advancedReports: true },
    isActive: true,
  });
  packageIds.push(tightPackage.id, openPackage.id);

  const adminRow = await SuperAdmin.create({
    name: `Feature Admin ${TEST_RUN_ID}`,
    email: `plan-feature-admin-${TEST_RUN_ID}@turventa.local`,
    passwordHash: await bcrypt.hash("adminpass123", 10),
  });
  adminIds.push(adminRow.id);
  const login = await request(app).post("/api/admin/auth/login").send({ email: adminRow.email, password: "adminpass123" });
  admin = { token: login.body.data.token as string };
});

afterAll(async () => {
  for (const id of agencyIds) {
    if (await Agency.findByPk(id)) await purgeAgencyData(id);
  }
  await Package.destroy({ where: { id: packageIds } });
  await AuditLog.destroy({ where: { adminName: `Feature Admin ${TEST_RUN_ID}` } });
  await SuperAdmin.destroy({ where: { id: adminIds } });
  await sequelize.close();
});

describe("plan limits beyond tours and users", () => {
  it("stops creating campaigns at the plan's limit, and lifts it on upgrade", async () => {
    const owner = await registerOwner("campaigns", tightPackage.id);
    const first = await request(app).post("/api/campaigns").set(bearer(owner.token)).send(campaignBody());
    expect(first.status).toBe(201);
    const second = await request(app).post("/api/campaigns").set(bearer(owner.token)).send(campaignBody());
    expect(second.status).toBe(403);
    expect(second.body.message).toContain("kampanya");

    const upgrade = await request(app).post("/api/billing/change-plan").set(bearer(owner.token)).send({ packageId: openPackage.id });
    expect(upgrade.status).toBe(200);
    expect((await request(app).post("/api/campaigns").set(bearer(owner.token)).send(campaignBody())).status).toBe(201);
  });

  it("stops creating blog posts at the plan's limit", async () => {
    const owner = await registerOwner("blog", tightPackage.id);
    const post = () => request(app).post("/api/blog/posts").set(bearer(owner.token)).send({ title: `Yazı ${Math.random()}`, body: "x" });
    expect((await post()).status).toBe(201);
    const blocked = await post();
    expect(blocked.status).toBe(403);
    expect(blocked.body.message).toContain("blog");
  });

  it("refuses a downgrade while campaigns or posts exceed the smaller plan", async () => {
    const owner = await registerOwner("downgrade", openPackage.id);
    for (let i = 0; i < 2; i++) {
      expect((await request(app).post("/api/campaigns").set(bearer(owner.token)).send(campaignBody())).status).toBe(201);
    }
    const res = await request(app).post("/api/billing/change-plan").set(bearer(owner.token)).send({ packageId: tightPackage.id });
    expect(res.status).toBe(409);
    expect(res.body.message).toContain("kampanya");
  });
});

describe("plan feature flags", () => {
  it("keeps Premium/Adventure designs for plans that include them", async () => {
    const locked = await registerOwner("design-locked", tightPackage.id);
    const blocked = await request(app).post("/api/website/theme/design-direction").set(bearer(locked.token)).send({ designDirection: "premium_travel" });
    expect(blocked.status).toBe(403);
    const modern = await request(app).post("/api/website/theme/design-direction").set(bearer(locked.token)).send({ designDirection: "modern_travel" });
    expect(modern.status).toBe(200);

    const open = await registerOwner("design-open", openPackage.id);
    const allowed = await request(app).post("/api/website/theme/design-direction").set(bearer(open.token)).send({ designDirection: "adventure_discovery" });
    expect(allowed.status).toBe(200);
  });

  it("gates advanced reports but not the basic summary", async () => {
    const locked = await registerOwner("reports-locked", tightPackage.id);
    const range = "period=last30";
    expect((await request(app).get(`/api/reports/summary?${range}`).set(bearer(locked.token))).status).toBe(200);
    for (const path of ["funnel", "campaign-performance", "tour-conversion", "utm-sources"]) {
      const res = await request(app).get(`/api/reports/${path}?${range}`).set(bearer(locked.token));
      expect(res.status, path).toBe(403);
    }
    const open = await registerOwner("reports-open", openPackage.id);
    expect((await request(app).get(`/api/reports/funnel?${range}`).set(bearer(open.token))).status).toBe(200);
  });

  it("treats a package without the new flags as fully included", async () => {
    const legacy = await Package.create({ name: `Legacy ${TEST_RUN_ID}`, monthlyPrice: 666603, yearlyPrice: 1, features: { reporting: true }, isActive: true });
    packageIds.push(legacy.id);
    const owner = await registerOwner("legacy", legacy.id);
    expect((await request(app).post("/api/website/theme/design-direction").set(bearer(owner.token)).send({ designDirection: "premium_travel" })).status).toBe(200);
    expect((await request(app).get("/api/reports/funnel?period=last30").set(bearer(owner.token))).status).toBe(200);
  });
});

describe("platform admin: simpler subscription and agency controls", () => {
  it("gives an agency without a subscription one by choosing a plan", async () => {
    const owner = await registerOwner("assign", openPackage.id);
    await Subscription.destroy({ where: { acentaId: owner.id } });

    const res = await request(app)
      .patch(`/api/admin/subscriptions/${owner.id}/plan`)
      .set(bearer(admin.token))
      .send({ packageId: tightPackage.id });
    expect(res.status).toBe(200);
    expect(res.body.data.package.id).toBe(tightPackage.id);
    expect((await Subscription.findOne({ where: { acentaId: owner.id } }))?.packageId).toBe(tightPackage.id);
  });

  it("renews with one action: reinstates a lapsed subscription and adds days from today", async () => {
    const owner = await registerOwner("renew", openPackage.id);
    await Subscription.update({ status: "expired", currentPeriodEnd: new Date(Date.now() - 5 * 86_400_000) }, { where: { acentaId: owner.id } });

    const res = await request(app).post(`/api/admin/subscriptions/${owner.id}/renew`).set(bearer(admin.token)).send({ days: 30 });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("active");
    const days = (new Date(res.body.data.currentPeriodEnd).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(29);
    expect(days).toBeLessThanOrEqual(30.01);

    // an already-running subscription is extended from its current end, not from today
    const before = new Date(res.body.data.currentPeriodEnd).getTime();
    const again = await request(app).post(`/api/admin/subscriptions/${owner.id}/renew`).set(bearer(admin.token)).send({ days: 10 });
    expect(new Date(again.body.data.currentPeriodEnd).getTime()).toBe(before + 10 * 86_400_000);

    expect((await request(app).post(`/api/admin/subscriptions/${owner.id}/renew`).set(bearer(admin.token)).send({ days: 0 })).status).toBe(422);
  });

  it("extends only trials, from the current end", async () => {
    const trial = await registerOwner("trial"); // cheapest plan → trial
    const sub = await Subscription.findOne({ where: { acentaId: trial.id } });
    expect(sub?.status).toBe("trial");
    const res = await request(app).post(`/api/admin/subscriptions/${trial.id}/extend-trial`).set(bearer(admin.token)).send({ days: 7 });
    expect(res.status).toBe(200);
    expect(new Date(res.body.data.trialEndsAt).getTime()).toBe(sub!.trialEndsAt!.getTime() + 7 * 86_400_000);

    const paid = await registerOwner("not-trial", openPackage.id);
    expect((await request(app).post(`/api/admin/subscriptions/${paid.id}/extend-trial`).set(bearer(admin.token)).send({ days: 7 })).status).toBe(409);
  });

  it("filters the agency list by plan and subscription status, with the time left", async () => {
    const owner = await registerOwner("filter", tightPackage.id);
    const byPlan = await request(app).get(`/api/admin/agencies?packageId=${tightPackage.id}&pageSize=100`).set(bearer(admin.token));
    const ids = byPlan.body.data.items.map((a: { id: string }) => a.id);
    expect(ids).toContain(owner.id);
    expect(byPlan.body.data.items.every((a: { packageId: string }) => a.packageId === tightPackage.id)).toBe(true);
    const row = byPlan.body.data.items.find((a: { id: string }) => a.id === owner.id);
    expect(row.subscriptionEndsAt).not.toBeNull();

    const expired = await request(app).get("/api/admin/agencies?subscriptionStatus=expired&pageSize=100").set(bearer(admin.token));
    expect(expired.body.data.items.every((a: { subscriptionStatus: string }) => a.subscriptionStatus === "expired")).toBe(true);
  });

  it("deletes an agency only with its exact name, and records it", async () => {
    const owner = await registerOwner("admin-delete", openPackage.id);
    const wrong = await request(app).delete(`/api/admin/agencies/${owner.id}`).set(bearer(admin.token)).send({ confirmName: "yanlış" });
    expect(wrong.status).toBe(422);
    expect(await Agency.findByPk(owner.id)).not.toBeNull();

    const ok = await request(app).delete(`/api/admin/agencies/${owner.id}`).set(bearer(admin.token)).send({ confirmName: owner.name });
    expect(ok.status).toBe(200);
    expect(await Agency.findByPk(owner.id)).toBeNull();
    expect(await User.count({ where: { acentaId: owner.id } })).toBe(0);

    const logs = await request(app).get("/api/admin/audit-logs?pageSize=20").set(bearer(admin.token));
    expect(JSON.stringify(logs.body.data)).toContain("agency.delete");
  });
});

describe("platform admin: choosing the end date directly", () => {
  const endDate = (id: string, date: Date) =>
    request(app).patch(`/api/admin/subscriptions/${id}/end-date`).set(bearer(admin.token)).send({ endsAt: date.toISOString() });
  const daysFromNow = (days: number) => new Date(Date.now() + days * 86_400_000);

  it("moves an active subscription to any date, and a past date ends it at once", async () => {
    const owner = await registerOwner("end-active", openPackage.id);

    const future = await endDate(owner.id, daysFromNow(90));
    expect(future.status).toBe(200);
    expect(future.body.data.status).toBe("active");
    expect(new Date(future.body.data.currentPeriodEnd).getDate()).toBe(daysFromNow(90).getDate());

    const past = await endDate(owner.id, daysFromNow(-10));
    expect(past.status).toBe(200);
    expect(past.body.data.status).toBe("expired");
    expect((await Subscription.findOne({ where: { acentaId: owner.id } }))?.status).toBe("expired");
  });

  it("reinstates an expired subscription for a future date but not for a past one", async () => {
    const owner = await registerOwner("end-expired", openPackage.id);
    await Subscription.update({ status: "expired" }, { where: { acentaId: owner.id } });

    const backInTime = await endDate(owner.id, daysFromNow(-3));
    expect(backInTime.body.data.status).toBe("expired");

    const reopened = await endDate(owner.id, daysFromNow(20));
    expect(reopened.body.data.status).toBe("active");
  });

  it("keeps a trial a trial, and expires it for a past date", async () => {
    const owner = await registerOwner("end-trial"); // cheapest plan → trial
    const later = await endDate(owner.id, daysFromNow(45));
    expect(later.body.data.status).toBe("trial");
    expect(Math.round((new Date(later.body.data.trialEndsAt).getTime() - Date.now()) / 86_400_000)).toBe(45);

    expect((await endDate(owner.id, daysFromNow(-1))).body.data.status).toBe("expired");
  });

  it("rejects a missing or invalid date", async () => {
    const owner = await registerOwner("end-invalid", openPackage.id);
    const res = await request(app).patch(`/api/admin/subscriptions/${owner.id}/end-date`).set(bearer(admin.token)).send({ endsAt: "not-a-date" });
    expect(res.status).toBe(422);
  });
});

describe("blog, calendar, review replies and branding are plan features", () => {
  let lockedPackage: Package;
  let brandFreePackage: Package;

  beforeAll(async () => {
    lockedPackage = await Package.create({
      name: `Gated Locked ${TEST_RUN_ID}`,
      monthlyPrice: 666610,
      yearlyPrice: 1,
      maxBlogPosts: 0,
      features: { reporting: true, blog: false, calendar: false, reviewReplies: false, removeBranding: false },
      isActive: true,
    });
    brandFreePackage = await Package.create({
      name: `Gated Open ${TEST_RUN_ID}`,
      monthlyPrice: 666611,
      yearlyPrice: 1,
      features: { reporting: true, blog: true, calendar: true, reviewReplies: true, removeBranding: true },
      isActive: true,
    });
    packageIds.push(lockedPackage.id, brandFreePackage.id);
  });

  it("locks blog writing but not reading, and unlocks with the plan", async () => {
    const locked = await registerOwner("blog-locked", lockedPackage.id);
    const h = bearer(locked.token);
    const blocked = await request(app).post("/api/blog/posts").set(h).send({ title: "Yeni yazı", body: "Merhaba" });
    expect(blocked.status).toBe(403);
    expect(blocked.body.message).toContain("Blog");
    expect((await request(app).get("/api/blog/posts").set(h)).status).toBe(200);
    expect((await request(app).post("/api/blog/categories").set(h).send({ name: "Gezi" })).status).toBe(403);

    const open = await registerOwner("blog-open", brandFreePackage.id);
    expect((await request(app).post("/api/blog/posts").set(bearer(open.token)).send({ title: "Yeni yazı", body: "Merhaba" })).status).toBe(201);
  });

  it("locks the departure calendar feed", async () => {
    const locked = await registerOwner("cal-locked", lockedPackage.id);
    const blocked = await request(app).get("/api/tours/departures").set(bearer(locked.token));
    expect(blocked.status).toBe(403);
    expect(blocked.body.message).toContain("takvim");

    const open = await registerOwner("cal-open", brandFreePackage.id);
    expect((await request(app).get("/api/tours/departures").set(bearer(open.token))).status).toBe(200);
  });

  it("shows the Turventa credit unless the plan buys it off", async () => {
    const withCredit = await registerOwner("brand-on", lockedPackage.id);
    const without = await registerOwner("brand-off", brandFreePackage.id);
    const config = async (slug: string) => (await request(app).get(`/api/public/agencies/${slug}/website`)).body.data.branding;
    expect(await config(withCredit.slug)).toEqual({ showTurventaCredit: true });
    expect(await config(without.slug)).toEqual({ showTurventaCredit: false });
  });

  it("tells every user what the plan includes, via /auth/me", async () => {
    const locked = await registerOwner("me-features", lockedPackage.id);
    const me = await request(app).get("/api/auth/me").set(bearer(locked.token));
    expect(me.body.data.planFeatures).toMatchObject({ blog: false, calendar: false, reviewReplies: false });
  });

  it("does not refuse a downgrade because of blog posts the smaller plan would keep online", async () => {
    const owner = await registerOwner("downgrade-blog", brandFreePackage.id);
    expect((await request(app).post("/api/blog/posts").set(bearer(owner.token)).send({ title: "Yazı", body: "x" })).status).toBe(201);
    const res = await request(app).post("/api/billing/change-plan").set(bearer(owner.token)).send({ packageId: lockedPackage.id });
    expect(res.status).toBe(200);
    // the post is still readable, writing a new one is not
    expect((await request(app).get("/api/blog/posts").set(bearer(owner.token))).body.data.total).toBe(1);
    expect((await request(app).post("/api/blog/posts").set(bearer(owner.token)).send({ title: "İkinci", body: "x" })).status).toBe(403);
  });
});
